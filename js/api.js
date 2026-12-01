(function (w) {
  const fixturePromise = fetch("data/fixture.json").then(function (r) {
    if (!r.ok) throw new Error("fixture missing");
    return r.json();
  });

  function gasUrl() {
    return (w.SHOP_CONFIG && w.SHOP_CONFIG.GAS_WEB_APP_URL || "").trim();
  }

  function usingLiveApi() {
    return /^https:\/\//i.test(gasUrl());
  }

  function jsonp(action, extraParams) {
    return new Promise(function (resolve, reject) {
      const cb = "cb_" + Date.now() + "_" + Math.random().toString(36).slice(2);
      const script = document.createElement("script");
      const timer = setTimeout(function () {
        cleanup();
        reject(new Error("Request timed out"));
      }, 20000);
      function cleanup() {
        clearTimeout(timer);
        delete w[cb];
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      w[cb] = function (data) {
        cleanup();
        resolve(data);
      };
      script.onerror = function () {
        cleanup();
        reject(new Error("Network error"));
      };
      const params = Object.assign({ action: action, callback: cb }, extraParams || {});
      const query = Object.keys(params)
        .map(function (k) {
          return encodeURIComponent(k) + "=" + encodeURIComponent(params[k] == null ? "" : String(params[k]));
        })
        .join("&");
      const base = gasUrl();
      script.src = base + (base.indexOf("?") >= 0 ? "&" : "?") + query;
      document.head.appendChild(script);
    });
  }

  function get(action) {
    if (!usingLiveApi()) {
      return fixturePromise.then(function (fx) {
        if (action === "config") return { ok: true, config: fx.config };
        if (action === "catalog") return { ok: true, products: fx.products, variants: fx.variants };
        if (action === "reviews") return { ok: true, reviews: fx.reviews };
        return { ok: false, error: "Unknown action" };
      });
    }
    return jsonp(action);
  }

  function submitOrder(fields) {
    if (!usingLiveApi()) {
      const qty = parseInt(fields.qty, 10) || 1;
      const unit = Number(fields.unit_price) || 0;
      const delivery = fields.area === "Dhaka" ? 60 : 120;
      return Promise.resolve({
        ok: true,
        order_id: "DEMO-" + Date.now().toString().slice(-6),
        total: unit * qty + delivery,
        delivery_charge: delivery,
        demo: true,
      });
    }
    return fetch(gasUrl(), {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(fields),
    })
      .then(function (res) {
        return res.text();
      })
      .then(function (text) {
        var data;
        try {
          data = JSON.parse(text);
        } catch (e) {
          throw new Error(
            "Order API did not return JSON. In Apps Script: Deploy → New version (Execute as Me, Anyone), then authorize Sheets."
          );
        }
        if (data && data.ok) return data;
        throw new Error((data && data.error) || "Order failed");
      });
  }

  w.ShopAPI = { get: get, submitOrder: submitOrder, usingLiveApi: usingLiveApi };
})(window);
