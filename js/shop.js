(function (w) {
  function money(n, currency) {
    const cur = currency || "৳";
    return cur + Number(n || 0);
  }

  function stockTotal(variants, productId) {
    return variants
      .filter(function (v) {
        return v.product_id === productId;
      })
      .reduce(function (s, v) {
        return s + (parseInt(v.stock, 10) || 0);
      }, 0);
  }

  function stockLabel(qty, threshold) {
    const t = Number(threshold) || 5;
    if (qty <= 0) return { key: "out", text: "স্টক শেষ · Out of Stock" };
    if (qty <= t) return { key: "low", text: "Low Stock · কমে গেছে" };
    return { key: "in", text: "In Stock · স্টক আছে" };
  }

  function unique(arr) {
    const seen = {};
    return arr.filter(function (x) {
      if (seen[x]) return false;
      seen[x] = true;
      return true;
    });
  }

  function waLink(number, text) {
    const n = String(number || "").replace(/[^\d]/g, "");
    if (!n || /X/i.test(String(number))) {
      return "https://wa.me/?text=" + encodeURIComponent(text || "");
    }
    return "https://wa.me/" + n + "?text=" + encodeURIComponent(text || "");
  }

  function renderChrome(config, page) {
    const shop = config.shop_name || "Simple Shop";
    document.title = shop + (page === "home" ? "" : " · " + document.title);
    const brand = document.querySelector("[data-brand]");
    if (brand) {
      brand.textContent = shop;
      brand.setAttribute("href", "index.html");
    }
    document.querySelectorAll(".nav a").forEach(function (a) {
      if (a.getAttribute("data-nav") === page) a.classList.add("active");
    });
    const wa = document.getElementById("sticky-wa");
    const ms = document.getElementById("sticky-ms");
    if (wa) wa.href = waLink(config.whatsapp, "হ্যালো, অর্ডার করতে চাই / I want to order");
    if (ms) ms.href = config.messenger_url || "https://m.me/";
    if (!ShopAPI.usingLiveApi()) {
      const bar = document.createElement("div");
      bar.className = "demo-banner";
      bar.textContent =
        "Demo mode: local sample products. Set GAS_WEB_APP_URL in js/config.js to go live.";
      document.body.insertBefore(bar, document.body.firstChild);
    }
  }

  function boot(page, after) {
    return ShopAPI.get("config")
      .then(function (res) {
        const config = (res && res.config) || {};
        renderChrome(config, page);
        ShopPixel.init(config.pixel_id);
        ShopPixel.pageView();
        return config;
      })
      .then(after)
      .catch(function (err) {
        const el = document.getElementById("content");
        if (el) {
          el.innerHTML =
            '<p class="msg err">লোড হয়নি / Could not load. ' +
            (err && err.message ? err.message : "") +
            "</p>";
        }
      });
  }

  w.Shop = {
    money: money,
    stockTotal: stockTotal,
    stockLabel: stockLabel,
    unique: unique,
    waLink: waLink,
    boot: boot,
  };
})(window);
