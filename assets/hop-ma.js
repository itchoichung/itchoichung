/* itchoichung — bấm mã trong các bảng mã mở hộp biểu đồ xem nhanh thay vì chuyển sang trang hồ sơ.
   Đặc tả kho công cụ: dac-ta/bang-dien-popup-bieu-do.md (mục 8). File nhỏ này có trên: trang chủ, Cổ phiếu, Lọc cổ phiếu, trang từng ngành
   (build/web_extra.py hop_ma gắn). Hộp và thư viện biểu đồ (assets/hop-bieu-do.js) chỉ nạp khi bấm mã lần đầu.
   Vùng bắt bấm khai báo ở VUNG; vùng loại trừ ở TRU. Thẻ vẫn là <a href>: Ctrl/Shift/Alt + bấm, bấm giữa, chuột phải sang trang hồ sơ như cũ.
   Đổi assets/hop-bieu-do.js thì đổi V bên dưới; đổi file này thì dựng lại các trang trên để đổi hop-ma.js?v=. */
(function () {
  if (window.ITCC_HOP_MA) return;
  var V = '3d1551eb';
  // Lọc cổ phiếu · trang chủ (các danh sách mã, kể cả trong hộp phóng to) · Sắp chốt cổ tức · trang ngành: bảng So sánh và bảng dưới hình thành phố
  var VUNG = '#lc-bang,#ttc,#co-tuc,#tab-so-sanh table.tbl,#tp-bang';
  // Bảng điện tự gọi (loc-ma.js) · thẻ Sự kiện doanh nghiệp trang chủ (để đợt sau) · ô trong hình vẽ
  var TRU = '#bd-o,[data-the="ct"],.ttc-ct,svg';
  var NHOM = 'table,ul,ol,.ttc-dd,.ttc-ds,.ttc-than,dialog,section';

  var tai = null;
  function nap() {
    if (window.ITCC_BD_HOP) return Promise.resolve(window.ITCC_BD_HOP);
    return tai || (tai = new Promise(function (ok, loi) {
      var s = document.createElement('script'); s.src = 'assets/hop-bieu-do.js?v=' + V;
      s.onload = function () { if (window.ITCC_BD_HOP) ok(window.ITCC_BD_HOP); else loi(); };
      s.onerror = function () { tai = null; loi(); };
      document.head.appendChild(s);
    }));
  }
  function ma_cua(a) {   // link sang trang hồ sơ của một mã có hồ sơ (bảng PAGES của site.js); không phải thì ''
    var P = window.ITCC_PAGES, h = a.getAttribute('href') || '', m = /^(?:\.\/)?([a-z0-9]{3})\.html$/.exec(h);
    if (!m || !P) return '';
    var ma = m[1].toUpperCase();
    return P[ma] === m[1] + '.html' ? ma : '';
  }
  function hop_le(a) { return a.closest(VUNG) && !a.closest(TRU); }
  function nhom_cua(a) {   // các mã cùng bảng hoặc cùng danh sách với link vừa bấm, theo thứ tự trên trang, không lặp
    var g = a.closest(NHOM) || a.closest(VUNG), ds = [];
    [].forEach.call(g.querySelectorAll('a[href]'), function (x) { var m = hop_le(x) ? ma_cua(x) : ''; if (m && ds.indexOf(m) < 0) ds.push(m); });
    return { g: g, ds: ds };
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target === '_blank' || !window.HTMLDialogElement) return;
    if (!hop_le(a)) return;
    var ma = ma_cua(a); if (!ma) return;
    e.preventDefault();
    var n = nhom_cua(a);
    nap().then(function (H) {
      H.mo({ ds: n.ds, i: Math.max(0, n.ds.indexOf(ma)),
        tra: function (m) {   // trả tiêu điểm: link của mã đang xem trong cùng nhóm; bảng đã vẽ lại thì tìm trong vùng
          var tim = function (g) { return g && g.isConnected ? [].filter.call(g.querySelectorAll('a[href]'), function (x) { return ma_cua(x) === m; })[0] : null; };
          return tim(n.g) || (a.isConnected ? a : null) || tim(document.querySelector(VUNG));
        } });
    }, function () { location.href = a.href; });
  });
  window.ITCC_HOP_MA = { nap: nap };
})();
