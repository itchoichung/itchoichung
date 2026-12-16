/* itchoichung — sắp xếp bảng so sánh trang ngành bằng cách bấm tiêu đề cột (16/12/2026).
   Sửa tay ở kho web (build chỉ gắn thẻ <script> cho trang ngành, sau giamoi.js).
   Bấm lần 1: cột "tốt khi thấp" (P/E, P/B, nợ, ngày tồn kho, chi phí vốn...) xếp tăng, cột khác xếp giảm; bấm lần nữa đảo chiều.
   Dòng "Trung vị / Trung bình" luôn ở cuối. Ô không có số ("—", "lỗ", "chưa có số", "•••") xếp cuối dù tăng hay giảm.
   Đọc số lúc bấm, nên đúng cả sau khi giamoi.js quy đổi giá và auth.js điền cột Giá mục tiêu. */
(function () {
  var THAP = /^(P\/E|P\/B|Nợ|Vay|Ngày|Chi phí vốn|CIR|Margin|Cổ phiếu tự doanh)/;
  var BO = /^(Trang mã)$/;

  function giaTri(td) {
    var t = (td.textContent || '').trim();
    if (!t || t === '—' || /^(lỗ|chưa có số|ngoài top|dẫn đầu|•)/.test(t)) return null;
    var g = t.match(/^gấp\s+([\d.]+(?:,\d+)?)\s*lần/);
    if (g) return (parseFloat(g[1].replace(/\./g, '').replace(',', '.')) - 1) * 100;
    var m = t.replace(/−/g, '-').match(/^[+\-]?[\d.]+(?:,\d+)?/);
    if (!m) return null;
    var v = parseFloat(m[0].replace(/\./g, '').replace(',', '.'));
    return isNaN(v) ? null : v;
  }

  function ganBang(tb) {
    var ths = tb.querySelectorAll('thead th'), body = tb.tBodies[0];
    if (!body || !ths.length) return;
    [].forEach.call(ths, function (th, i) {
      var ten = th.textContent.trim();
      if (BO.test(ten)) return;
      th.classList.add('sx');
      th.tabIndex = 0;
      th.setAttribute('aria-sort', 'none');
      th.title = 'Bấm để sắp xếp';
      function bam() {
        var cu = th.getAttribute('aria-sort');
        var chieu = cu === 'none' ? (i === 0 || THAP.test(ten) ? 'ascending' : 'descending') : (cu === 'ascending' ? 'descending' : 'ascending');
        [].forEach.call(ths, function (h) { if (h.classList.contains('sx')) h.setAttribute('aria-sort', 'none'); });
        th.setAttribute('aria-sort', chieu);
        var dau = chieu === 'ascending' ? 1 : -1;
        var hang = [].slice.call(body.rows), cuoi = [];
        hang = hang.filter(function (tr) {
          var c = tr.cells[0] && tr.cells[0].textContent.trim();
          if (/^(Trung vị|Trung bình)/.test(c || '')) { cuoi.push(tr); return false; }
          return true;
        });
        hang.forEach(function (tr, k) { tr._k = k; });
        hang.sort(function (a, b) {
          if (i === 0) return dau * a.cells[0].textContent.trim().localeCompare(b.cells[0].textContent.trim());
          var x = a.cells[i] ? giaTri(a.cells[i]) : null, y = b.cells[i] ? giaTri(b.cells[i]) : null;
          if (x === null && y === null) return a._k - b._k;
          if (x === null) return 1;
          if (y === null) return -1;
          return x === y ? a._k - b._k : dau * (x - y);
        });
        hang.concat(cuoi).forEach(function (tr) { body.appendChild(tr); });
      }
      th.addEventListener('click', bam);
      th.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bam(); } });
    });
  }

  var st = document.createElement('style');
  st.textContent = '.tbl th.sx{cursor:pointer;user-select:none;white-space:nowrap}.tbl th.sx:hover{color:var(--chu,#111111)}'
    + '.tbl th.sx::after{content:"\\2195";margin-left:3px;font-size:10px;opacity:.45}'
    + '.tbl th.sx[aria-sort="ascending"]::after{content:"\\25B2";opacity:1}.tbl th.sx[aria-sort="descending"]::after{content:"\\25BC";opacity:1}'
    + '.tbl th.sx:focus-visible{outline:2px solid var(--do,#D71920);outline-offset:-2px}';
  document.head.appendChild(st);
  document.querySelectorAll('table.tbl').forEach(ganBang);
})();
