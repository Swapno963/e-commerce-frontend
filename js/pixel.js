(function (w) {
  let inited = false;
  let pixelId = "";

  function log(event, payload) {
    if (w.console && console.info) {
      console.info("[Pixel]", event, payload || {});
    }
  }

  function init(id) {
    pixelId = String(id || "").trim();
    if (!pixelId || inited) {
      if (!pixelId) log("disabled (no pixel_id)");
      return;
    }
    inited = true;
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    w.fbq("init", pixelId);
  }

  function track(event, payload) {
    log(event, payload);
    if (pixelId && w.fbq) {
      if (payload) w.fbq("track", event, payload);
      else w.fbq("track", event);
    }
  }

  function trackCustom(event, payload) {
    log(event, payload);
    if (pixelId && w.fbq) {
      w.fbq("trackCustom", event, payload || {});
    }
  }

  function pageView() {
    track("PageView");
  }

  function productView(product) {
    track("ViewContent", {
      content_ids: [product.id],
      content_name: product.name,
      content_type: "product",
      value: product.price,
      currency: "BDT",
    });
  }

  function orderSubmitted(data) {
    const payload = {
      value: data.total,
      currency: "BDT",
      content_ids: data.product_id ? [data.product_id] : undefined,
    };
    track("Lead", payload);
    trackCustom("OrderSubmitted", payload);
  }

  w.ShopPixel = {
    init: init,
    pageView: pageView,
    productView: productView,
    orderSubmitted: orderSubmitted,
  };
})(window);
