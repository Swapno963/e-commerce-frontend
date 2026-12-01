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
      const params = Object.assign({}, extraParams || {});
      delete params.action;
      params.op = action;
      params.callback = cb;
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

  function asOrder(data) {
    if (data && data.order_id) return data;
    if (data && data.products) {
      throw new Error(
        "Order was not saved (the API returned the product list). Paste latest Code.js and Deploy → New version."
      );
    }
    if (data && String(data.error).indexOf("Unknown action") === 0 && data.v == null) {
      throw new Error(
        "Apps Script is still the old Web App. Paste latest gas/Code.js, then Deploy → New version."
      );
    }
    throw new Error((data && data.error) || "Order failed");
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
    const payload = Object.assign({ op: "order" }, fields);
    return fetch(gasUrl(), {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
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
            "Order API did not return JSON. Run doGet once in Apps Script (Allow Sheets), then Deploy → New version (Me / Anyone)."
          );
        }
        return asOrder(data);
      });
  }

  w.ShopAPI = { get: get, submitOrder: submitOrder, usingLiveApi: usingLiveApi };
})(window);
