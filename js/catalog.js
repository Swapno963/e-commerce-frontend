Shop.boot("home", function (config) {
  return ShopAPI.get("catalog").then(function (data) {
    const products = (data && data.products) || [];
    const variants = (data && data.variants) || [];
    const threshold = config.low_stock_threshold;
    const cur = config.currency || "৳";
    const root = document.getElementById("catalog");
    if (!products.length) {
      root.innerHTML = '<p class="empty">কোনো প্রোডাক্ট নেই / No products yet.</p>';
      return;
    }
    root.innerHTML = products
      .map(function (p, i) {
        const qty = Shop.stockTotal(variants, p.id);
        const badge = Shop.stockLabel(qty, threshold);
        const img = (p.images && p.images[0]) || "";
        const lazy = i === 0 ? "" : ' loading="lazy"';
        return (
          '<a class="card" href="product.html?id=' +
          encodeURIComponent(p.id) +
          '">' +
          (img ? '<img src="' + img + '" alt="' + escapeHtml(p.name) + '"' + lazy + ">" : "") +
          '<div class="card-body"><h2>' +
          escapeHtml(p.name) +
          "</h2><div class=\"price\">" +
          Shop.money(p.price, cur) +
          '</div><span class="badge ' +
          badge.key +
          '">' +
          badge.text +
          "</span></div></a>"
        );
      })
      .join("");
  });
});

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
