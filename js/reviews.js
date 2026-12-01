function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stars(n) {
  const x = Math.min(5, Math.max(1, n || 5));
  return "★★★★★".slice(0, x) + "☆☆☆☆☆".slice(0, 5 - x);
}

Shop.boot("reviews", function () {
  return ShopAPI.get("reviews").then(function (data) {
    const list = (data && data.reviews) || [];
    const root = document.getElementById("reviews");
    if (!list.length) {
      root.innerHTML = '<p class="empty">এখনো রিভিউ নেই / No reviews yet.</p>';
      return;
    }
    root.innerHTML = list
      .map(function (r) {
        const avatar = r.photo_url
          ? '<img class="avatar" src="' + r.photo_url + '" alt="">'
          : '<div class="avatar"></div>';
        const delivered = r.order_image_url
          ? '<img class="review-photo" src="' + r.order_image_url + '" alt="Delivered order" loading="lazy">'
          : "";
        return (
          '<article class="review"><div class="review-head">' +
          avatar +
          "<div><strong>" +
          escapeHtml(r.customer || "Customer") +
          '</strong><div class="stars">' +
          stars(r.rating) +
          "</div></div></div><p>" +
          escapeHtml(r.review) +
          "</p>" +
          delivered +
          "</article>"
        );
      })
      .join("");
  });
});
