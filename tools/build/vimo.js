(function () {
  var P = /*DATA*/;
  var IMG = {
    fed: "/_blob/e30ca390f6003e8cfe2bf88fc8b53c0d",
    thue: "/_blob/c8094b804dd1444ea6eb391d685a3152",
    thanhkhoan: "/_blob/b0a8e9c9be4fa32233c9003518f41d72",
    xang: "/_blob/fc354a171faa6a304348f1ab4cd0863c",
    laisuat: "/_blob/29b2ddf99706fd9da2051d48efa02487",
    ftse: "/_blob/bb35510773077be40a4509a8839c54a5",
    ttck: "/_blob/e636eaf5d95df9a934fda0398ed7811d",
    dtc: "/_blob/b0888e24cde5157b9232a0f553444d29"
  };
  // Ảnh minh họa trong popup (bảng, infographic): id tin -> [ảnh, chú thích]
  var FIG = {
    moodys: ["/_blob/5d3d7ad197f1ca7a73194070bdb1db9b", "Sau khi nâng hạng quốc gia, Moody's điều chỉnh xếp hạng 13 ngân hàng Việt Nam (30/11/2026): 8 ngân hàng được nâng xếp hạng tiền gửi và nhà phát hành dài hạn, 5 ngân hàng được nâng xếp hạng rủi ro đối tác. Nguồn: tổng hợp theo công bố của Moody's. Bấm vào ảnh để xem cỡ lớn."]
  };
  var STAR = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function tile(p) {
    var tone = p.risk ? "neg" : "pos", edge = p.risk ? "risk" : "good";
    var art = IMG[p.id] ? '<img class="bimg" src="' + IMG[p.id] + '" alt="" loading="lazy">' : STAR;
    return '<button type="button" class="tile" data-open="' + p.id + '">' +
      '<div class="band ' + edge + (IMG[p.id] ? " photo" : "") + '">' + art +
      '<span class="tag ' + tone + '" style="background: #FFFFFF; margin-left: auto; position: relative; z-index: 1">' + esc(p.label) + '</span></div>' +
      '<div style="padding: 16px 20px 18px; display: flex; flex-direction: column; gap: 8px; flex: 1 1 auto">' +
      '<p style="margin: 0; font-size: 18px; font-weight: 700; line-height: 1.35">' + esc(p.title) + '</p>' +
      '<p style="margin: 0; font-size: 14px; line-height: 1.5; color: #333333">' + esc(p.sum) + '</p>' +
      '<span style="margin-top: auto; display: flex; justify-content: space-between; align-items: center; font-size: 13px"><span style="color: #555555">' + esc(p.when) + '</span><span style="color: #D71920; font-weight: 600">Chi tiết →</span></span>' +
      '</div></button>';
  }
  document.getElementById("g-short").innerHTML = P.filter(function (p) { return p.term === "short"; }).map(tile).join("");
  document.getElementById("g-long").innerHTML = P.filter(function (p) { return p.term === "long"; }).map(tile).join("");

  var modal = document.getElementById("modal"), lastFocus = null;
  function row(lb, html) {
    return '<div class="row"><span class="lb">' + lb + '</span><span style="flex: 1 1 300px">' + html + '</span></div>';
  }
  function open(id) {
    var p = P.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    lastFocus = document.activeElement;
    var tone = p.risk ? "neg" : "pos", color = p.risk ? "#A50F15" : "#0B7A35";
    var nganh = (p.loi ? '<span><b style="color: #08602A">Có lợi:</b> ' + esc(p.loi) + '</span>' : "") +
      (p.hai ? '<span><b style="color: #A50F15">Bất lợi:</b> ' + esc(p.hai) + '</span>' : "");
    modal.innerHTML =
      '<div class="ov" data-close style="position: fixed; inset: 0; background: rgba(17, 17, 17, 0.6); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 50; box-sizing: border-box">' +
      '<div class="dlg" role="dialog" aria-modal="true" aria-label="' + esc(p.title) + '" style="background: #FFFFFF; border-radius: 16px; max-width: 760px; width: 100%; max-height: 88vh; overflow: auto; padding: 28px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; border-top: 6px solid ' + color + '">' +
      (IMG[p.id] ? '<div style="margin: -28px -28px 4px; height: 200px; position: relative; overflow: hidden; flex: 0 0 auto"><img class="bimg" src="' + IMG[p.id] + '" alt=""></div>' : "") +
      '<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px"><div style="display: flex; flex-direction: column; gap: 8px">' +
      '<div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap"><span class="tag ' + tone + '">' + esc(p.label) + '</span><span class="src">' + esc(p.when) + '</span></div>' +
      '<p style="margin: 0; font-size: 22px; font-weight: 700; line-height: 1.3">' + esc(p.title) + '</p></div>' +
      '<button type="button" data-close aria-label="Đóng" style="flex: 0 0 44px; height: 44px; border-radius: 22px; border: 1px solid #E5E5E5; background: #FFFFFF; font: inherit; font-size: 20px; cursor: pointer; color: #333333">✕</button></div>' +
      row("Chuyện gì", esc(p.what)) + row("Tác động", esc(p.impact)) +
      '<div class="row"><span class="lb">Ngành</span><span style="flex: 1 1 300px; display: flex; flex-direction: column; gap: 4px">' + nganh + '</span></div>' +
      row("Cần theo dõi", esc(p.watch)) +
      (FIG[p.id] ? '<figure style="margin: 4px 0 0; display: flex; flex-direction: column; gap: 6px"><a href="' + FIG[p.id][0] + '" target="_blank" rel="noopener"><img src="' + FIG[p.id][0] + '" alt="" style="width: 100%; height: auto; display: block; border-radius: 10px; border: 1px solid #E5E5E5"></a><figcaption class="src">' + esc(FIG[p.id][1]) + '</figcaption></figure>' : "") +
      '<div style="border-top: 1px solid #EEEEEE; padding-top: 12px; display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; font-weight: 600; color: #333333">Đọc thêm</span>' +
      p.links.map(function (l) { return '<a href="' + esc(l.u) + '" target="_blank" rel="noopener" style="font-size: 14px">' + esc(l.t) + ' ↗</a>'; }).join("") +
      '</div></div></div>';
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector("button[data-close]").focus();
  }
  function close() {
    modal.hidden = true; modal.innerHTML = "";
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-open]");
    if (o) { open(o.getAttribute("data-open")); return; }
    if (e.target.matches("[data-close]") || (e.target.closest("button[data-close]"))) close();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) close(); });
  var h = location.hash.slice(1);
  if (h && P.some(function (p) { return p.id === h; })) open(h);
})();
