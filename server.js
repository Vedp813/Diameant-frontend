const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 8080);
const ROOT = __dirname;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const STATIC_ROUTES = {
  "/": "Index.html",
  "/home": "Index.html",
  "/store": "Screens/store.html",
  "/store/": "Screens/store.html",
  "/cart": "Screens/cart.html",
  "/cart/": "Screens/cart.html",
  "/myorders": "Screens/my-orders.html",
  "/myorders/": "Screens/my-orders.html",
  "/my-orders": "Screens/my-orders.html",
  "/my-orders/": "Screens/my-orders.html",
  "/login": "Screens/login.html"
};

function safeResolve(urlPath) {
  const cleaned = decodeURIComponent((urlPath || "/").split("?")[0]);
  const normalized = path.normalize(cleaned).replace(/^([.][.][/\\])+/, "");
  return path.join(ROOT, normalized);
}

function sendFile(filePath, res) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const requested = req.url || "/";
  const pathname = decodeURIComponent(requested.split("?")[0] || "/");

  if (STATIC_ROUTES[pathname]) {
    sendFile(path.join(ROOT, STATIC_ROUTES[pathname]), res);
    return;
  }

  if (pathname.startsWith("/store/") && pathname !== "/store/") {
    sendFile(path.join(ROOT, "Screens/product-details.html"), res);
    return;
  }

  if (pathname === "/product-details" || pathname === "/Screens/product-details.html") {
    sendFile(path.join(ROOT, "Screens/product-details.html"), res);
    return;
  }

  const filePath = safeResolve(requested);

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (!err && stats.isDirectory()) {
      const directIndex = path.join(filePath, "Index.html");
      const lowercaseIndex = path.join(filePath, "index.html");

      fs.access(directIndex, fs.constants.F_OK, (directErr) => {
        if (!directErr) {
          sendFile(directIndex, res);
          return;
        }

        fs.access(lowercaseIndex, fs.constants.F_OK, (lowerErr) => {
          if (!lowerErr) {
            sendFile(lowercaseIndex, res);
            return;
          }

          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Not found");
        });
      });
      return;
    }

    sendFile(filePath, res);
  });
});

server.listen(PORT, () => {
  console.log("Diameant frontend running on port " + PORT);
});
