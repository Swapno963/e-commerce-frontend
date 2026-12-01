function qs(name) {
  return new URLSearchParams(location.search).get(name) || "";
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

Shop.boot("home", function (config) {
  const id = qs("id");
  const cur = config.currency || "৳";
  const dhaka = Number(config.delivery_dhaka) || 60;
  const outside = Number(config.delivery_outside) || 120;
  const threshold = config.low_stock_threshold;

  return ShopAPI.get("catalog").then(function (data) {
    const product = ((data && data.products) || []).filter(function (p) {
      return p.id === id;
    })[0];
    const variants = ((data && data.variants) || []).filter(function (v) {
      return v.product_id === id;
    });
    const root = document.getElementById("content");
    if (!product) {
      root.innerHTML = '<p class="msg err">প্রোডাক্ট পাওয়া যায়নি / Product not found.</p>';
      return;
    }

    ShopPixel.productView(product);
    document.title = product.name;

    const colors = Shop.unique(
      variants.map(function (v) {
        return v.color;
      })
    );
    const sizes = Shop.unique(
      variants.map(function (v) {
        return v.size;
      })
    );
    const state = {
      color: colors[0] || "",
      size: sizes[0] || "",
      qty: 1,
      area: "Dhaka",
      img: 0,
    };

    function variantOf(color, size) {
      return variants.filter(function (v) {
        return v.color === color && v.size === size;
      })[0];
    }

    function render() {
      const v = variantOf(state.color, state.size);
      const stock = v ? v.stock : 0;
      const badge = Shop.stockLabel(stock, threshold);
      const delivery = state.area === "Dhaka" ? dhaka : outside;
      const sub = product.price * state.qty;
      const total = sub + delivery;
      const images = product.images && product.images.length ? product.images : [];
      const mainImg = images[state.img] || images[0] || "";
      const waText =
        "অর্ডার: " +
        product.name +
        " | " +
        state.color +
        " / " +
        state.size +
        " | qty " +
        state.qty +
        " | " +
        Shop.money(total, cur);

      root.innerHTML =
        "<h1>" +
        escapeHtml(product.name) +
        '</h1><div class="gallery">' +
        (mainImg ? '<img class="gallery-main" src="' + mainImg + '" alt="">' : "") +
        (images.length > 1
          ? '<div class="thumbs">' +
            images
              .map(function (src, i) {
                return (
                  '<button type="button" class="' +
                  (i === state.img ? "active" : "") +
                  '" data-img="' +
                  i +
                  '"><img src="' +
                  src +
                  '" alt=""></button>'
                );
              })
              .join("") +
            "</div>"
          : "") +
        '</div><p class="price">' +
        Shop.money(product.price, cur) +
        '</p><span class="badge ' +
        badge.key +
        '">' +
        badge.text +
        (v ? " · " + stock + " left" : "") +
        "</span><p class=\"desc\">" +
        escapeHtml(product.description) +
        '</p><span class="label">কালার / Color</span><div class="pills" id="colors">' +
        colors
          .map(function (c) {
            return (
              '<button type="button" class="pill' +
              (c === state.color ? " selected" : "") +
              '" data-color="' +
              escapeHtml(c) +
              '">' +
              escapeHtml(c) +
              "</button>"
            );
          })
          .join("") +
        '</div><span class="label">সাইজ / Size</span><div class="pills" id="sizes">' +
        sizes
          .map(function (s) {
            const avail = variantOf(state.color, s);
            const gone = !avail || avail.stock <= 0;
            return (
              '<button type="button" class="pill' +
              (s === state.size ? " selected" : "") +
              '" data-size="' +
              escapeHtml(s) +
              '"' +
              (gone ? " disabled" : "") +
              ">" +
              escapeHtml(s) +
              (gone ? " · শেষ" : "") +
              "</button>"
            );
          })
          .join("") +
        '</div><form id="order-form"><span class="label">পরিমাণ / Quantity</span>' +
        '<input type="number" name="qty" min="1" max="20" value="' +
        state.qty +
        '">' +
        '<span class="label">এলাকা / Area</span>' +
        '<select name="area"><option value="Dhaka"' +
        (state.area === "Dhaka" ? " selected" : "") +
        ">ঢাকা · Dhaka (৳" +
        dhaka +
        ')</option><option value="Outside Dhaka"' +
        (state.area === "Outside Dhaka" ? " selected" : "") +
        ">ঢাকার বাইরে · Outside Dhaka (৳" +
        outside +
        ")</option></select>" +
        '<span class="label">নাম / Name</span><input type="text" name="name" required placeholder="Rahim">' +
        '<span class="label">মোবাইল / Phone</span><input type="tel" name="phone" required placeholder="01XXXXXXXXX">' +
        '<span class="label">ঠিকানা / Address</span><textarea name="address" required placeholder="House, road, area"></textarea>' +
        '<div class="totals"><div><span>Product</span><span>' +
        Shop.money(sub, cur) +
        "</span></div><div><span>Delivery</span><span>" +
        Shop.money(delivery, cur) +
        '</span></div><div class="grand"><span>Total</span><span>' +
        Shop.money(total, cur) +
        "</span></div></div>" +
        '<p class="msg" id="form-msg"></p>' +
        '<button class="btn btn-primary" type="submit" ' +
        (stock < 1 ? "disabled" : "") +
        ">অর্ডার করুন · Place order</button></form>" +
        '<a class="btn btn-wa" id="wa-order" href="' +
        Shop.waLink(config.whatsapp, waText) +
        '" target="_blank" rel="noopener">Order on WhatsApp</a>' +
        '<a class="btn btn-ms" href="' +
        (config.messenger_url || "https://m.me/") +
        '" target="_blank" rel="noopener">Need help? Chat on Messenger</a>';

      root.querySelectorAll("[data-img]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.img = parseInt(btn.getAttribute("data-img"), 10);
          render();
        });
      });
      root.querySelectorAll("[data-color]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.color = btn.getAttribute("data-color");
          const next = variantOf(state.color, state.size);
          if (!next || next.stock <= 0) {
            const first = sizes.filter(function (s) {
              const vv = variantOf(state.color, s);
              return vv && vv.stock > 0;
            })[0];
            if (first) state.size = first;
          }
          render();
        });
      });
      root.querySelectorAll("[data-size]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (btn.disabled) return;
          state.size = btn.getAttribute("data-size");
          render();
        });
      });
      const form = document.getElementById("order-form");
      form.qty.addEventListener("change", function () {
        state.qty = Math.max(1, Math.min(20, parseInt(form.qty.value, 10) || 1));
        form.qty.value = state.qty;
        patchMoney();
      });
      form.area.addEventListener("change", function () {
        state.area = form.area.value;
        patchMoney();
      });

      function patchMoney() {
        const delivery = state.area === "Dhaka" ? dhaka : outside;
        const sub = product.price * state.qty;
        const total = sub + delivery;
        const box = root.querySelector(".totals");
        if (box) {
          box.innerHTML =
            "<div><span>Product</span><span>" +
            Shop.money(sub, cur) +
            "</span></div><div><span>Delivery</span><span>" +
            Shop.money(delivery, cur) +
            '</span></div><div class="grand"><span>Total</span><span>' +
            Shop.money(total, cur) +
            "</span></div>";
        }
        const wa = document.getElementById("wa-order");
        if (wa) {
          wa.href = Shop.waLink(
            config.whatsapp,
            "অর্ডার: " +
              product.name +
              " | " +
              state.color +
              " / " +
              state.size +
              " | qty " +
              state.qty +
              " | " +
              Shop.money(total, cur)
          );
        }
      }
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const msg = document.getElementById("form-msg");
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        msg.className = "msg";
        msg.textContent = "পাঠানো হচ্ছে…";
        ShopAPI.submitOrder({
          name: form.name.value,
          phone: form.phone.value,
          address: form.address.value,
          area: form.area.value,
          product_id: product.id,
          color: state.color,
          size: state.size,
          qty: String(state.qty),
          unit_price: String(product.price),
        })
          .then(function (res) {
            ShopPixel.orderSubmitted({
              total: res.total,
              product_id: product.id,
            });
            root.innerHTML =
              '<div class="success-box"><h2>অর্ডার হয়েছে · Order received</h2><p>Order ID: <strong>' +
              escapeHtml(res.order_id) +
              "</strong></p><p>Total: <strong>" +
              Shop.money(res.total, cur) +
              "</strong></p><p>আমরা ফোন করে কনফার্ম করব।</p>" +
              (res.demo
                ? "<p class=\"lead\">Demo mode — this was not written to Google Sheets.</p>"
                : "") +
              '<a class="btn btn-primary" href="index.html">আরও দেখুন / Shop more</a></div>';
          })
          .catch(function (err) {
            btn.disabled = stock < 1;
            msg.className = "msg err";
            msg.textContent = err.message || "Failed";
          });
      });
    }

    render();
  });
});
