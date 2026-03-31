(function () {
  const API_BASE_URL =
    (window.APP_CONFIG && window.APP_CONFIG.baseURL) ||
    window.baseURL ||
    "http://127.0.0.1:8000";

  async function request(path, options) {
    const response = await fetch(API_BASE_URL + path, options || {});

    if (!response.ok) {
      let errorMessage = "Request failed";
      try {
        const errorJson = await response.json();
        errorMessage = errorJson.detail || errorJson.message || errorMessage;
      } catch {
        errorMessage = response.statusText || errorMessage;
      }
      throw new Error(errorMessage);
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  }

  async function checkoutOrder(payload) {
    return request("/orders/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
  }

  async function getOrdersByEmail(email) {
    return request("/orders/by-email?email=" + encodeURIComponent(email));
  }

  window.DiameantApi = {
    request: request,
    checkoutOrder: checkoutOrder,
    getOrdersByEmail: getOrdersByEmail
  };
})();
