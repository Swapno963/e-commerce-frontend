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

  function jsonp(action) {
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
      script.src =
        gasUrl() +
        (gasUrl().indexOf("?") >= 0 ? "&" : "?") +
        "action=" +
        encodeURIComponent(action) +
        "&callback=" +
        encodeURIComponent(cb);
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
    return new Promise(function (resolve, reject) {
      const iframe = document.createElement("iframe");
      iframe.name = "order_iframe_" + Date.now();
      iframe.style.display = "none";
      const form = document.createElement("form");
      form.method = "POST";
      form.action = gasUrl();
      form.target = iframe.name;
      Object.keys(fields).forEach(function (k) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = k;
        input.value = fields[k] == null ? "" : String(fields[k]);
        form.appendChild(input);
      });
      let done = false;
      const timer = setTimeout(function () {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMsg);
        iframe.remove();
        form.remove();
        reject(new Error("Order timed out — আবার চেষ্টা করুন"));
      }, 25000);
      function onMsg(ev) {
        if (!ev.data || typeof ev.data !== "object" || done) return;
        if (!("ok" in ev.data)) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener("message", onMsg);
        iframe.remove();
        form.remove();
        if (ev.data.ok) resolve(ev.data);
        else reject(new Error(ev.data.error || "Order failed"));
      }
      window.addEventListener("message", onMsg);
      document.body.appendChild(iframe);
      document.body.appendChild(form);
      form.submit();
    });
  }

  w.ShopAPI = { get: get, submitOrder: submitOrder, usingLiveApi: usingLiveApi };
})(window);
