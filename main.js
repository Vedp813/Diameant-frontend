(function () {
  const cursor = document.getElementById("cursor");
  const ring = document.getElementById("cursorRing");
  if (cursor) {
    cursor.style.display = "none";
  }
  if (ring) {
    ring.style.display = "none";
  }
})();

function getApiClient() {
  if (!window.DiameantApi) {
    throw new Error("API client is not available");
  }
  return window.DiameantApi;
}

function isScreensPage() {
  return window.location.pathname.includes("/Screens/");
}

function getScreenPath(fileName) {
  if (fileName === "my-orders.html") {
    return "/myorders";
  }
  if (fileName === "store.html") {
    return "/store";
  }
  if (fileName === "cart.html") {
    return "/cart";
  }
  if (fileName === "login.html") {
    return "/login";
  }
  return "/";
}

function getHomePath() {
  return "/";
}

function formatCartTotalPrice(totalUsd, totalEur) {
  if (typeof window.formatDualPrice === "function") {
    return window.formatDualPrice(totalUsd, totalEur);
  }
  return "$" + String(totalUsd) + " / €" + String(totalEur);
}

function mapOrderFromApi(order, lookupEmail) {
  const product = getProductById(order.product_id) || getProductByName(order.order_name || "");
  const orderName = order.order_name || (product ? product.name : "Diameant Order Item");
  const quantity = order.quantity && Number(order.quantity) > 0 ? Number(order.quantity) : 1;
  const image =
    product && Array.isArray(product.images) && product.images.length
      ? resolveAssetPath(product.images[0])
      : getFallbackProductImage(orderName);

  return {
    id: order.order_id || order.id || "Order",
    status: order.status || "Placed",
    createdAt: order.created_at || order.createdAt || new Date().toISOString(),
    userName: order.user_name || order.userName || "Customer",
    userEmail: order.email || order.userEmail || lookupEmail || "",
    userPhone: order.phone_number || order.userPhone || "",
    items: [
      {
        name: orderName,
        quantity: quantity,
        status: order.status || "Placed",
        image: image
      }
    ]
  };
}

function getCurrentUser() {
  const raw = localStorage.getItem("diameant-user");
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.email) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveCurrentUser(user) {
  localStorage.setItem("diameant-user", JSON.stringify(user));
}

function logoutUser() {
  localStorage.removeItem("diameant-user");
  showToast("Logged out");
  setTimeout(() => {
    window.location.href = getHomePath();
  }, 250);
}

function renderNavProfile() {
  const mount = document.getElementById("navProfileMount");
  if (!mount) {
    return;
  }
  mount.style.display = "list-item";
  mount.innerHTML = '<a href="' + getScreenPath("my-orders.html") + '">My Orders</a>';
}

function loginWithGoogleDemo() {
  const name = window.prompt("Enter your name", "Diameant Customer");
  if (!name) {
    return;
  }

  const email = window.prompt("Enter your Google email", "you@gmail.com");
  if (!email || !email.includes("@")) {
    showToast("Please enter a valid email");
    return;
  }

  saveCurrentUser({
    name: name.trim(),
    email: email.trim(),
    provider: "google"
  });

  showToast("Logged in successfully");
  renderAuthStatus();

  const params = new URLSearchParams(window.location.search);
  const returnTo = params.get("returnTo");
  if (returnTo) {
    window.location.href = returnTo;
  }
}

async function loginFromCheckoutPopup() {
  const nameInput = document.getElementById("checkoutLoginName");
  const emailInput = document.getElementById("checkoutLoginEmail");
  const phoneInput = document.getElementById("checkoutLoginPhone");
  const name = nameInput ? nameInput.value.trim() : "";
  const email = emailInput ? emailInput.value.trim() : "";
  const phone = phoneInput ? phoneInput.value.trim() : "";

  if (!name) {
    showToast("Please enter your name");
    return;
  }

  if (!email || !email.includes("@")) {
    showToast("Please enter a valid email");
    return;
  }

  closeCheckoutLoginPopup();
  showToast("Finalizing order...");
  await placeOrder({
    name: name,
    email: email,
    phone: phone
  });
}

function openCheckoutLoginPopup() {
  const existing = document.getElementById("checkoutLoginModal");
  if (existing) {
    existing.classList.add("open");
    return;
  }

  const modal = document.createElement("div");
  modal.id = "checkoutLoginModal";
  modal.className = "modal-shell open";
  modal.innerHTML =
    '<div class="modal-backdrop" onclick="closeCheckoutLoginPopup()"></div>' +
    '<div class="modal-card">' +
    '<p class="section-label">Finalize Order</p>' +
    '<h2 class="page-title" style="font-size:34px">Enter Name and Email</h2>' +
    '<p class="auth-subtitle" style="font-size:18px">Your cart is saved on this device. Add your details to place the order.</p>' +
    '<div class="modal-fields">' +
    '<input id="checkoutLoginName" class="modal-input" type="text" placeholder="Full name" />' +
    '<input id="checkoutLoginEmail" class="modal-input" type="email" placeholder="Email address" />' +
    '<input id="checkoutLoginPhone" class="modal-input" type="tel" placeholder="Phone number (optional)" />' +
    "</div>" +
    '<div class="auth-actions" style="margin-top:18px">' +
    '<button class="secondary-btn" type="button" onclick="loginFromCheckoutPopup()">Finalize and Place Order</button>' +
    '<button class="secondary-btn" type="button" onclick="closeCheckoutLoginPopup()">Cancel</button>' +
    "</div>" +
    "</div>";

  document.body.appendChild(modal);
}

function closeCheckoutLoginPopup() {
  const modal = document.getElementById("checkoutLoginModal");
  if (!modal) {
    return;
  }
  modal.classList.remove("open");
}

function renderAuthStatus() {
  const status = document.getElementById("authStatus");
  if (!status) {
    return;
  }

  const user = getCurrentUser();
  if (!user) {
    status.textContent = "No active login. Continue with Google to start checkout.";
    return;
  }

  status.textContent = "Logged in as " + user.name + " (" + user.email + ")";
}

function setupMobileNav() {
  const nav = document.getElementById("mainNav");
  const toggle = document.getElementById("navToggle");
  const menu = document.getElementById("navMenu");
  if (!nav || !toggle || !menu) {
    return;
  }

  const closeMenu = () => {
    nav.classList.remove("menu-open");
    toggle.setAttribute("aria-expanded", "false");
  };

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("menu-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  menu.querySelectorAll("a, button").forEach((item) => {
    item.addEventListener("click", () => {
      if (window.matchMedia("(max-width: 980px)").matches) {
        closeMenu();
      }
    });
  });

  document.addEventListener("click", (event) => {
    if (!nav.contains(event.target)) {
      closeMenu();
    }
  });

  window.addEventListener("resize", () => {
    if (!window.matchMedia("(max-width: 980px)").matches) {
      closeMenu();
    }
  });
}

(function () {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
})();

(function () {
  const nav = document.getElementById("mainNav");
  if (!nav) {
    return;
  }

  const applyBackground = () => {
    nav.style.background =
      window.scrollY > 60
        ? "rgba(14, 12, 10, 0.97)"
        : "linear-gradient(to bottom, rgba(14, 12, 10, 0.95) 0%, transparent 100%)";
  };

  applyBackground();
  window.addEventListener("scroll", applyBackground);
})();

(function () {
  const maslowLevels = document.getElementById("maslowLevels");
  if (maslowLevels) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            maslowLevels.querySelectorAll(".level-bar-fill").forEach((bar) => {
              bar.style.width = bar.dataset.w || "0";
            });
            observer.unobserve(maslowLevels);
          }
        });
      },
      { threshold: 0.25 }
    );

    observer.observe(maslowLevels);
  }
})();

(function () {
  const canvas = document.getElementById("tetraCanvas");
  if (!canvas) {
    return;
  }

  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const cx = width / 2;
  const cy = height / 2;

  const levels = [
    { label: "Physiological", rgb: [74, 69, 64] },
    { label: "Safety", rgb: [105, 92, 74] },
    { label: "Love & Belonging", rgb: [148, 120, 85] },
    { label: "Esteem", rgb: [190, 155, 98] },
    { label: "Self-Actualisation", rgb: [232, 213, 163] },
  ];

  const side = 155;
  const ht = side * Math.sqrt(2 / 3);
  const base = [
    [-side / 2, ht * 0.3, -side / (2 * Math.sqrt(3))],
    [side / 2, ht * 0.3, -side / (2 * Math.sqrt(3))],
    [0, ht * 0.3, side / Math.sqrt(3)],
  ];
  const apex = [0, -ht * 0.7, 0];

  let angleY = 0.35;
  let angleX = 0.2;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let spin = true;

  canvas.addEventListener("mousedown", (event) => {
    dragging = true;
    spin = false;
    lastX = event.clientX;
    lastY = event.clientY;
  });

  canvas.addEventListener(
    "touchstart",
    (event) => {
      dragging = true;
      spin = false;
      lastX = event.touches[0].clientX;
      lastY = event.touches[0].clientY;
    },
    { passive: true }
  );

  window.addEventListener("mouseup", () => {
    dragging = false;
  });

  window.addEventListener("touchend", () => {
    dragging = false;
  });

  canvas.addEventListener("mousemove", (event) => {
    if (!dragging) {
      return;
    }

    angleY += (event.clientX - lastX) * 0.013;
    angleX += (event.clientY - lastY) * 0.009;
    lastX = event.clientX;
    lastY = event.clientY;
  });

  canvas.addEventListener(
    "touchmove",
    (event) => {
      if (!dragging) {
        return;
      }

      angleY += (event.touches[0].clientX - lastX) * 0.013;
      angleX += (event.touches[0].clientY - lastY) * 0.009;
      lastX = event.touches[0].clientX;
      lastY = event.touches[0].clientY;
    },
    { passive: true }
  );

  const rotateY = (v, angle) => [
    v[0] * Math.cos(angle) + v[2] * Math.sin(angle),
    v[1],
    -v[0] * Math.sin(angle) + v[2] * Math.cos(angle),
  ];

  const rotateX = (v, angle) => [
    v[0],
    v[1] * Math.cos(angle) - v[2] * Math.sin(angle),
    v[1] * Math.sin(angle) + v[2] * Math.cos(angle),
  ];

  const project = (v) => {
    const scale = 550 / (550 + v[2]);
    return [cx + v[0] * scale, cy + v[1] * scale];
  };

  const cross = (a, b, c) => {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    return [
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0],
    ];
  };

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const length = (v) => Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2);

  const light = [0.4, -0.85, 0.7];

  const draw = () => {
    ctx.clearRect(0, 0, width, height);

    const vertices = [...base, apex].map((v) => rotateX(rotateY(v, angleY), angleX));
    const [v0, v1, v2, va] = vertices;
    const [p0, p1, p2, pa] = vertices.map(project);

    const faces = [
      { vi: [v0, v1, va], pi: [p0, p1, pa], level: 3 },
      { vi: [v1, v2, va], pi: [p1, p2, pa], level: 4 },
      { vi: [v2, v0, va], pi: [p2, p0, pa], level: 2 },
      { vi: [v1, v0, v2], pi: [p1, p0, p2], level: 0 },
    ];

    faces.sort(
      (a, b) =>
        b.vi[0][2] + b.vi[1][2] + b.vi[2][2] - (a.vi[0][2] + a.vi[1][2] + a.vi[2][2])
    );

    faces.forEach((face) => {
      const n = cross(face.vi[0], face.vi[1], face.vi[2]);
      const bright = Math.max(0.12, (dot(n, light) / (length(n) * length(light)) + 1) / 2);
      const rgb = levels[Math.min(face.level, 4)].rgb;
      const visible = n[2] < 0;

      ctx.beginPath();
      ctx.moveTo(face.pi[0][0], face.pi[0][1]);
      face.pi.slice(1).forEach((point) => ctx.lineTo(point[0], point[1]));
      ctx.closePath();
      ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(bright * 0.65).toFixed(2)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(201, 169, 110, ${(bright * 0.75).toFixed(2)})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      if (visible && face.level > 0) {
        const tx = (face.pi[0][0] + face.pi[1][0] + face.pi[2][0]) / 3;
        const ty = (face.pi[0][1] + face.pi[1][1] + face.pi[2][1]) / 3;
        ctx.save();
        ctx.font = "200 8.5px Jost, sans-serif";
        ctx.fillStyle = `rgba(232, 213, 163, ${Math.min(1, bright * 1.1).toFixed(2)})`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(levels[face.level].label.toUpperCase(), tx, ty);
        ctx.restore();
      }
    });

    const glow = ctx.createRadialGradient(pa[0], pa[1], 0, pa[0], pa[1], 14);
    glow.addColorStop(0, "rgba(232, 213, 163, 0.9)");
    glow.addColorStop(1, "rgba(232, 213, 163, 0)");
    ctx.beginPath();
    ctx.arc(pa[0], pa[1], 14, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pa[0], pa[1], 2.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 248, 220, 1)";
    ctx.fill();
  };

  const loop = () => {
    if (spin) {
      angleY += 0.004;
    }

    draw();
    requestAnimationFrame(loop);
  };

  loop();
})();

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) {
    return;
  }

  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2400);
}

function getCartItems() {
  const raw = localStorage.getItem("diameant-cart");
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCartItems(items) {
  localStorage.setItem("diameant-cart", JSON.stringify(items));
}

function addToCart(name) {
  const items = getCartItems();
  const existing = items.find((item) => item.name === name);
  if (existing) {
    existing.quantity += 1;
  } else {
    items.push({ name: name, quantity: 1, addedAt: Date.now() });
  }
  saveCartItems(items);
  showToast("Added to cart: " + name);
}

function clearCart() {
  saveCartItems([]);
  renderCartBoard();
}

function removeCartItem(index) {
  const items = getCartItems();
  if (index < 0 || index >= items.length) {
    return;
  }
  items.splice(index, 1);
  saveCartItems(items);
  renderCartBoard();
  showToast("Product removed from cart");
}

function renderCartBoard() {
  const root = document.getElementById("cartItems");
  const count = document.getElementById("cartCount");
  const total = document.getElementById("cartTotalPrice");
  if (!root) {
    return;
  }

  const items = getCartItems();
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const totals = items.reduce(
    (sum, item) => {
      const product = getProductByName(item.name);
      const quantity = Number(item.quantity) || 0;
      const unitPrices =
        product && typeof window.getProductUnitPrices === "function"
          ? window.getProductUnitPrices(product)
          : { usd: 0, eur: 0 };
      return {
        usd: sum.usd + unitPrices.usd * quantity,
        eur: sum.eur + unitPrices.eur * quantity,
      };
    },
    { usd: 0, eur: 0 }
  );
  if (count) {
    count.textContent = String(totalQuantity);
  }
  if (total) {
    total.textContent = formatCartTotalPrice(totals.usd, totals.eur);
  }

  if (!items.length) {
    root.innerHTML = '<div class="cart-empty">Your cart is empty. Start with a piece from the Collection.</div>';
    if (total) {
      total.textContent = formatCartTotalPrice(0, 0);
    }
    return;
  }

  root.innerHTML = items
    .map((item, index) => {
      const product = getProductByName(item.name);
      const image =
        product && Array.isArray(product.images) && product.images.length
          ? resolveAssetPath(product.images[0])
          : getFallbackProductImage(item.name);

      return (
        '<div class="cart-item">' +
        '<div class="cart-item-main">' +
        '<img class="cart-item-image" src="' + image + '" alt="' + item.name + '" onerror="this.onerror=null;this.src=\'' + getFallbackProductImage(item.name) + '\'" />' +
        '<div>' +
        '<div class="cart-item-title">' + item.name + "</div>" +
        '<div class="cart-item-meta">Item ' + (index + 1) + "</div>" +
        "</div>" +
        "</div>" +
        '<div class="cart-item-actions">' +
        '<div class="cart-text">Qty: ' + item.quantity + "</div>" +
        '<button class="cart-remove-btn" type="button" onclick="removeCartItem(' + index + ')">Remove</button>' +
        "</div>" +
        "</div>"
      );
    })
    .join("");
}

async function placeOrder(userDetails) {
  const items = getCartItems();
  if (!items.length) {
    showToast("Your cart is empty");
    return;
  }

  if (!userDetails) {
    openCheckoutLoginPopup();
    return;
  }

  const user = userDetails;

  try {
    const createdOrders = [];

    for (const item of items) {
      const product = getProductByName(item.name);
      if (!product) {
        throw new Error("One of the cart products is not recognized. Please refresh and try again.");
      }

      const payload = {
        order_name: item.quantity > 1 ? item.name + " x " + item.quantity : item.name,
        email: user.email,
        product_id: product.id
      };

      if (user.phone) {
        payload.phone_number = user.phone;
      }

      const createdOrder = await getApiClient().checkoutOrder(payload);

      createdOrders.push(createdOrder);
    }

    if (!createdOrders.length) {
      throw new Error("No order was created");
    }

    const primaryOrderId =
      createdOrders[0].order_id ||
      createdOrders[0].id ||
      ("DIA-" + String(Date.now()).slice(-8));

    saveCartItems([]);
    showToast("Order placed successfully");

    setTimeout(() => {
      window.location.href =
        getScreenPath("my-orders.html") + "?placed=1&orderId=" + encodeURIComponent(primaryOrderId);
    }, 350);
  } catch (error) {
    showToast(error.message || "Unable to place order");
  }
}

async function renderMyOrders() {
  const root = document.getElementById("ordersRoot");
  if (!root) {
    return;
  }

  const emailInput = document.getElementById("ordersEmailInput");
  const user = getCurrentUser();
  if (emailInput && !emailInput.value.trim() && user && user.email) {
    emailInput.value = user.email;
  }

  const lookupEmail = (emailInput ? emailInput.value : "").trim().toLowerCase();

  const params = new URLSearchParams(window.location.search);
  const placed = params.get("placed");
  const orderId = params.get("orderId");

  let successHtml = "";
  if (placed === "1" && orderId) {
    successHtml = '<div class="order-success">Order placed successfully. Order ID: ' + orderId + "</div>";
  }

  if (!lookupEmail) {
    root.innerHTML = successHtml + '<div class="cart-empty">Enter your email above to view your orders.</div>';
    return;
  }

  let apiOrders = [];
  try {
    const result = await getApiClient().getOrdersByEmail(lookupEmail);
    if (Array.isArray(result)) {
      apiOrders = result;
    } else if (result && Array.isArray(result.orders)) {
      apiOrders = result.orders;
    } else {
      apiOrders = [];
    }
  } catch (error) {
    root.innerHTML = successHtml + '<div class="cart-empty">' + (error.message || "Unable to fetch orders") + "</div>";
    return;
  }

  const filteredOrders = apiOrders.map((order) => mapOrderFromApi(order, lookupEmail));

  if (!filteredOrders.length) {
    root.innerHTML = successHtml + '<div class="cart-empty">No orders found for this email.</div>';
    return;
  }

  root.innerHTML =
    successHtml +
    filteredOrders
      .map((order) => {
        const lines = order.items
          .map(
            (item) =>
              '<li class="order-item-row">' +
              '<img class="order-item-image" src="' + (item.image || getFallbackProductImage(item.name)) + '" alt="' + item.name + '" onerror="this.onerror=null;this.src=\'' + getFallbackProductImage(item.name) + '\'" />' +
              '<span class="order-item-name">' + item.name + " x " + item.quantity + '</span>' +
              '<span class="order-item-status">' + (item.status || order.status) + "</span>" +
              "</li>"
          )
          .join("");

        return (
          '<article class="order-card">' +
          '<div class="order-head">' +
          '<h3 class="order-id">' + order.id + "</h3>" +
          '<span class="order-status">' + order.status + "</span>" +
          "</div>" +
          '<p class="order-meta">' + order.userName + " - " + order.userEmail + "</p>" +
          (order.userPhone ? '<p class="order-meta">Phone: ' + order.userPhone + "</p>" : "") +
          '<p class="order-meta">Placed: ' + new Date(order.createdAt).toLocaleString() + "</p>" +
          '<ul class="order-items">' + lines + "</ul>" +
          "</article>"
        );
      })
      .join("");
}

function preloadVisiblePageImages() {
  const imagePaths = Array.from(document.querySelectorAll("img[src]"))
    .map((image) => image.getAttribute("src"))
    .filter(Boolean)
    .map((src) => {
      if (/^https?:\/\//.test(src) || src.startsWith("data:")) {
        return src;
      }
      return new URL(src, window.location.href).href;
    });

  if (typeof window.preloadProductImages === "function") {
    window.preloadProductImages(imagePaths);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  setupMobileNav();
  renderNavProfile();
  renderCartBoard();
  renderProductDetails();
  renderMyOrders();
  renderAuthStatus();
  preloadVisiblePageImages();
});
