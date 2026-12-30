/* "Sự kiện và tin" của trang mã + dấu trên biểu đồ giá (dac-ta/su-kien-va-tin.md, Hưng duyệt 13/12/2026).
   Hưng 14/12/2026: chuyển vào thanh bên cạnh Watchlist. Thân trang mã không còn khối; build/su_kien.py chỉ nhúng khung ẩn #su-kien
   (nút lọc, danh sách, dòng nguồn, JSON). assets/thanh-ben.js chuyển khung vào ngăn "Sự kiện và tin" (biểu tượng lịch, chỉ trang mã).
   Bản gốc build/su_kien.js, build.py chép thành assets/su-kien.js.
   Dữ liệu: JSON nhúng #sk-du-lieu (build/su_kien.py: cổ tức và lịch, sự kiện doanh nghiệp) + assets/data/tin-ma.json (tin, cập nhật 8:00 mỗi ngày)
   + assets/data/su-kien-dn.json và su-kien-dn-lich-su.json (tin công bố phát hành, giao dịch nội bộ, cảnh báo của sàn của chính mã;
   cập nhật 8:00 mỗi ngày, file lịch sử giữ 12 tháng).
   Dấu trên biểu đồ dùng điểm nối window.ITCC_BD do assets/bieu-do-ve.js tạo khi biểu đồ sẵn sàng (sự kiện 'itcc-bd').
   Bấm/chạm dấu: phát 'itcc-mo-ngan' {ngan:'sk'} cho thanh bên mở ngăn, rồi cuộn tới và tô sáng các mục của dấu đó. */
(function () {
  'use strict';
  var khoi = document.getElementById('su-kien'), nguon = document.getElementById('sk-du-lieu');
  if (!khoi || !nguon) return;
  var G;
  try { G = JSON.parse(nguon.textContent); } catch (e) { return; }
  var CSS = ':root{--sk-lich:#C27400;--sk-dn:var(--duong,#0B5FA5);--sk-tin:#7B1FA2}' +
    ':root[data-theme="dark"]{--sk-lich:#F2A33A;--sk-tin:#C78BE8}' +
    '.sk-khoi{display:flex;flex-direction:column;gap:8px}' +
    '.sk-khoi[hidden],.sk-khoi [hidden],.sk-goi[hidden]{display:none!important}' +
    '.sk-loc{display:flex;flex-wrap:wrap;gap:6px}' +
    '.sk-loc button{display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:var(--co-13,13px);min-height:36px;padding:4px 12px;border-radius:999px;' +
    'border:1px solid var(--vien,#E5E5E5);background:var(--trang,#FFFFFF);color:var(--chu-3,#333333);cursor:pointer}' +
    '.sk-loc button[aria-pressed="true"]{border-color:var(--chu,#111111);background:var(--chu,#111111);color:var(--trang,#FFFFFF)}' +
    '.sk-c{width:8px;height:8px;border-radius:50%;display:inline-block}' +
    '.sk-c.sk-lich,.sk-lich-nen{background:var(--sk-lich)}.sk-c.sk-dn,.sk-dn-nen{background:var(--sk-dn)}.sk-c.sk-tin,.sk-tin-nen{background:var(--sk-tin)}' +
    '.sk-lich-chu{color:var(--vang-dam,#8A5A00)}.sk-dn-chu{color:var(--sk-dn)}.sk-tin-chu{color:var(--sk-tin)}' +
    '.sk-phan{margin:8px 0 0!important;font-size:var(--co-12,12px);font-weight:600;color:var(--chu-mo,#666666);text-transform:uppercase;letter-spacing:.5px}' +
    '.sk-ul{margin:0;padding:0;list-style:none}' +
    '.sk-muc{display:flex;gap:10px;align-items:flex-start;padding:10px 4px;border-top:1px solid var(--vien-nhat,#EEEEEE);border-radius:6px;transition:background-color .4s}' +
    '.sk-muc[data-mo]{cursor:pointer}.sk-muc[data-mo]:hover{background:var(--nen-2,#F7F7F7)}' +
    '.sk-muc.sk-sang{background:var(--vang-nen,#FFF8E6);box-shadow:inset 3px 0 0 var(--vang-2,#E0B000)}' +
    '.sk-ngay{flex:0 0 48px;text-align:center;background:var(--nen,#F4F4F4);border-radius:8px;padding:4px 0;line-height:1.2}' +
    '.sk-ngay b{display:block;font-size:var(--co-15,15px);color:var(--chu,#111111)}' +
    '.sk-ngay small{font-size:var(--co-11,11px);color:var(--chu-mo,#666666)}' +
    // tin có ảnh: ảnh của bài báo thay ô ngày (ngày giờ đã có ở dòng tên báo); ảnh lỗi thì bỏ lớp co-anh, ô ngày hiện lại
    '.sk-muc.co-anh .sk-ngay{display:none}' +
    '.sk-anh{flex:0 0 clamp(76px,30%,120px);margin-top:3px;display:block;aspect-ratio:8/5;overflow:hidden;border-radius:var(--bo-nho,6px);background:var(--nen,#F4F4F4)}' +
    '.sk-anh img{display:block;width:100%;height:100%;object-fit:cover}' +
    '.sk-than{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}' +
    '.sk-nhan{font-size:var(--co-12,12px);font-weight:600}' +
    '.sk-nhan-dong{display:flex;flex-wrap:wrap;align-items:center;gap:6px}' +
    '.sk-dg{display:inline-block;padding:0 7px;border-radius:999px;font-size:12px;font-weight:700;line-height:18px}' +
    '.sk-dg-tt{background:var(--nen,#F4F4F4);color:var(--chu-mo,#666666)}' +
    '.sk-dg-tot{background:var(--xanh-nen,#E8F5EC);color:var(--xanh-dam,#08602A)}' +
    '.sk-dg-xau{background:var(--do-nen-2,#FDECEC);color:var(--do-dam,#A50F15)}' +
    '.sk-td{font-size:var(--co-14,14px);color:var(--chu-2,#222222);line-height:1.45;font-weight:500;overflow-wrap:anywhere}' +
    'a.sk-td{text-decoration:none}a.sk-td:hover{text-decoration:underline}' +
    '.sk-phu{font-size:var(--co-13,13px);color:var(--chu-phu,#555555);line-height:1.45}' +
    '.sk-mo-chu{font-size:var(--co-12,12px);color:var(--chu-mo,#666666)}' +
    '.sk-3{margin:2px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:2px}' +
    '.sk-3 li{font-size:var(--co-13,13px);color:var(--chu-phu,#555555);line-height:1.5}' +
    '.sk-3 b{color:var(--chu-3,#333333);font-weight:600}' +
    '.sk-trong{color:var(--chu-mo,#666666);font-size:var(--co-13,13px);margin:10px 0}' +
    '.sk-nguon{margin:12px 0 0!important;font-size:12px!important;color:var(--chu-mo,#666666)}' +
    '.sk-lop{position:absolute;inset:0;z-index:4;pointer-events:none}' +
    '.sk-dau{position:absolute;width:8px;height:8px;border-radius:50%;pointer-events:auto;cursor:pointer;' +
    'box-shadow:0 0 0 1.5px var(--trang,#FFFFFF);touch-action:none}' +
    '.sk-dau::after{content:"";position:absolute;inset:-3px}' +
    '.sk-lop.sk-tat .sk-dau{pointer-events:none;opacity:.55}' +
    '.sk-goi{position:absolute;z-index:10;max-width:min(300px,calc(100% - 8px));padding:8px 10px;border-radius:8px;' +
    'background:var(--trang,#FFFFFF);border:1px solid var(--vien-dam,#E0E0E0);box-shadow:0 4px 16px rgba(0,0,0,.14);' +
    'display:flex;flex-direction:column;gap:8px;pointer-events:none}' +
    '.sk-goi-muc{display:flex;flex-direction:column;gap:2px}' +
    '.sk-goi-td{font-size:var(--co-13,13px);color:var(--chu,#111111);line-height:1.4}' +
    '.sk-goi .sk-3 li,.sk-goi .sk-phu{font-size:var(--co-12,12px)}' +
    '.sk-goi-them{margin:0;font-size:var(--co-12,12px);color:var(--chu-mo,#666666)}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  var MA = G.ma, LAN = { lich: 0, dn: 1, tin: 2 };
  var homNay = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);   // ngày theo giờ Việt Nam
  function cong(d, n) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  var tu = cong(homNay, -(G.qua || 180)), den = cong(homNay, G.cua_so || 60);
  var MUC = (G.muc || []).filter(function (x) { return x.n >= tu && x.n <= den; });
  MUC.forEach(function (x, i) { x.id = i; });
  var loc = 'tat', mo = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ngayVN(d) { return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); }
  function nhan(x) { return x.l === 'tin' ? 'Tin' : x.g; }
  function ba(x) {
    var TEN = ['Là gì', 'Thường tác động', 'Cần xem'];
    return '<ul class="sk-3">' + (x.d || []).map(function (s, i) {
      return '<li><b>' + TEN[i] + ':</b> ' + esc(i === 2 ? s.replace(/^Cần xem:\s*/, '') : s) + '</li>';
    }).join('') + '</ul>';
  }
  function chiTiet(x) {
    if (x.l === 'tin') return '<span class="sk-phu">' + esc(x.bao) + (x.gio ? ' · ' + esc(x.gio) : '') + '</span>';
    if (x.l === 'lich' || !(x.d && x.d.length)) return x.p ? '<span class="sk-phu">' + esc(x.p) + '</span>' : '';   // nội bộ mua/bán: một dòng phụ (Hưng 14/12/2026)
    return ba(x);
  }
  // nhãn đánh giá giao dịch nội bộ (build/su_kien.py, ngưỡng NGUONG_NOI_BO % cổ phiếu lưu hành)
  var DG = { tot: 'Tốt', xau: 'Xấu', tt: 'Trung tính' };
  function nhanDong(x, them) {
    return '<span class="sk-nhan-dong"><span class="sk-nhan sk-' + x.l + '-chu">' + esc(nhan(x)) + (them || '') + '</span>' +
      (x.dg && DG[x.dg] ? '<span class="sk-dg sk-dg-' + x.dg + '">' + DG[x.dg] + '</span>' : '') + '</span>';
  }
  function tieuDe(x) {
    return x.l === 'tin' ? '<a class="sk-td" href="' + esc(x.u) + '" target="_blank" rel="noopener nofollow">' + esc(x.t) + '</a>'
      : '<span class="sk-td">' + esc(x.t) + '</span>';
  }

  // ---------- danh sách (trong ngăn thanh bên) ----------
  var ds = document.getElementById('sk-ds');
  function dong(x) {
    // sự kiện doanh nghiệp: ba dòng "Là gì / Thường tác động / Cần xem" thu gọn, bấm mục để mở
    var gon = x.l === 'dn' && x.d && x.d.length;
    var m = gon && mo[x.id];
    var a = x.l === 'tin' && /^https:\/\//.test(x.a || '') && /^https?:\/\//.test(x.u || '') ? x.a : null;
    return '<li class="sk-muc' + (a ? ' co-anh' : '') + '" data-id="' + x.id + '"' + (gon ? ' data-mo tabindex="0" role="button" aria-expanded="' + (m ? 'true' : 'false') + '"' : '') + '>' +
      '<span class="sk-ngay"><b>' + x.n.slice(8, 10) + '/' + x.n.slice(5, 7) + '</b><small>' + x.n.slice(0, 4) + '</small></span>' +
      (a ? '<a class="sk-anh" href="' + esc(x.u) + '" target="_blank" rel="noopener nofollow" tabindex="-1" aria-hidden="true"><img src="' + esc(a) + '" alt="" width="120" height="75" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>' : '') +
      '<span class="sk-than">' + nhanDong(x) + tieuDe(x) +
      (gon ? (m ? ba(x) : '<span class="sk-mo-chu">▸ Là gì, thường tác động, cần xem</span>') : chiTiet(x)) + '</span></li>';
  }
  function veDs() {
    if (!MUC.length) { ds.innerHTML = '<p class="sk-trong">Chưa có sự kiện hay tin cho mã này.</p>'; return; }
    var chon = MUC.filter(function (x) { return loc === 'tat' || x.l === loc; });
    // Tin là thứ đã đăng nên luôn thuộc "Đã qua" (kể cả tin đăng hôm nay); "Sắp tới" chỉ gồm sự kiện có ngày từ hôm nay trở đi
    var toi = chon.filter(function (x) { return x.l !== 'tin' && x.n >= homNay; }).sort(function (a, b) { return a.n < b.n ? -1 : a.n > b.n ? 1 : 0; });
    var qua = chon.filter(function (x) { return x.l === 'tin' || x.n < homNay; }).sort(function (a, b) { return a.n < b.n ? 1 : a.n > b.n ? -1 : (b.luc || '') < (a.luc || '') ? -1 : 1; });
    var h = '';
    // Câu người gửi khách hỏi nhiều nhất: sắp chốt cổ tức chưa. Có đợt sắp tới thì đã nằm trong "Sắp tới"; chưa có thì nói rõ, kèm đợt gần nhất
    var ctuc = function (x) { return x.l === 'lich' && /cổ tức/i.test(x.t); };
    if (loc !== 'tin' && loc !== 'dn' && !toi.some(ctuc)) { var gan = qua.filter(ctuc)[0]; h += '<p class="sk-trong">Chưa có lịch chốt cổ tức mới.' + (gan ? ' Đợt gần nhất ' + ngayVN(gan.n) + ': ' + esc(gan.t) + '.' : '') + '</p>'; }
    [['Sắp tới', toi], ['Đã qua', qua]].forEach(function (p) {
      if (p[1].length) h += '<p class="sk-phan">' + p[0] + '</p><ul class="sk-ul">' + p[1].map(dong).join('') + '</ul>';
    });
    ds.innerHTML = h;
  }
  ds.addEventListener('error', function (e) {
    var a = e.target.closest && e.target.closest('.sk-anh'); if (!a) return;
    a.parentNode.classList.remove('co-anh'); a.remove();
  }, true);
  ds.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    var li = e.target.closest('.sk-muc[data-mo]'); if (!li) return;
    var id = +li.getAttribute('data-id'); mo[id] = !mo[id];
    var x = MUC.filter(function (m) { return m.id === id; })[0]; if (!x) return;
    var t = document.createElement('ul'); t.innerHTML = dong(x); var moi = t.firstChild;
    li.parentNode.replaceChild(moi, li); try { moi.focus({ preventScroll: true }); } catch (er) {}
  });
  ds.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.sk-muc[data-mo]')) { e.preventDefault(); e.target.click(); }
  });
  function nutLoc() {
    var co = {}; MUC.forEach(function (x) { co[x.l] = 1; });
    khoi.querySelectorAll('.sk-loc button').forEach(function (b) {
      var l = b.dataset.loc;
      b.hidden = l !== 'tat' && !co[l];
      b.setAttribute('aria-pressed', l === loc ? 'true' : 'false');
    });
    khoi.querySelector('.sk-loc').hidden = Object.keys(co).length < 2;
  }
  khoi.querySelectorAll('.sk-loc button').forEach(function (b) {
    b.addEventListener('click', function () { loc = b.dataset.loc; nutLoc(); veDs(); veDau(); });
  });
  function hien() { nutLoc(); veDs(); veDau(); }

  // bấm dấu trên biểu đồ: mở ngăn, cuộn tới và tô sáng các mục của dấu
  function denMuc(g) {
    try { document.dispatchEvent(new CustomEvent('itcc-mo-ngan', { detail: { ngan: 'sk' } })); } catch (e) {}
    if (loc !== 'tat' && loc !== g.l) { loc = 'tat'; nutLoc(); }
    g.ds.forEach(function (x) { if (x.l === 'dn') mo[x.id] = true; });
    veDs();
    setTimeout(function () {
      var dau = null;
      g.ds.forEach(function (x) {
        var li = ds.querySelector('.sk-muc[data-id="' + x.id + '"]'); if (!li) return;
        li.classList.add('sk-sang'); if (!dau) dau = li;
        setTimeout(function () { li.classList.remove('sk-sang'); }, 2500);
      });
      if (dau) try { dau.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { dau.scrollIntoView(); }
    }, 80);
  }

  // ---------- dấu trên biểu đồ ----------
  var lop = null, goi = null;
  function bd() { return window.ITCC_BD && ITCC_BD.xNgay ? ITCC_BD : null; }
  function taoLop(B) {
    if (lop && lop.parentNode === B.vung) return;
    lop = document.createElement('div'); lop.className = 'sk-lop'; lop.setAttribute('aria-hidden', 'true');
    goi = document.createElement('div'); goi.className = 'sk-goi'; goi.hidden = true; goi.setAttribute('role', 'tooltip');
    B.vung.appendChild(lop); B.vung.appendChild(goi);
    lop.addEventListener('pointerover', function (ev) { var d = ev.target.closest('.sk-dau'); if (d && ev.pointerType !== 'touch') moGoi(d); });
    lop.addEventListener('pointerout', function (ev) { var d = ev.target.closest('.sk-dau'); if (d && ev.pointerType !== 'touch') dongGoi(); });
    lop.addEventListener('pointerdown', function (ev) {
      var d = ev.target.closest('.sk-dau'); if (!d) return;
      ev.preventDefault();                                     // không để trình duyệt cuộn / chọn chữ khi chạm dấu
      dongGoi();
      var g = NHOM[+d.dataset.i]; if (g) denMuc(g);
    });
  }
  var NHOM = [];
  function veDau() {
    var B = bd(); if (!B) return;
    taoLop(B);
    var dang = B.congCu() !== 'tro';
    lop.classList.toggle('sk-tat', dang);                      // đang chọn công cụ vẽ: dấu không nhận chuột
    if (dang) dongGoi();
    var day = B.day(), nhom = {};
    MUC.forEach(function (x) {
      if (loc !== 'tat' && x.l !== loc) return;
      var X = B.xNgay(x.n); if (X === null) return;
      var k = x.l + '|' + Math.round(X);
      (nhom[k] = nhom[k] || { l: x.l, x: X, ds: [] }).ds.push(x);
    });
    NHOM = Object.keys(nhom).map(function (k) { return nhom[k]; });
    var h = '';
    NHOM.forEach(function (g, i) {
      h += '<span class="sk-dau sk-' + g.l + '-nen" data-i="' + i + '" style="left:' + Math.round(g.x - 4) + 'px;top:' + Math.round(day - 12 - LAN[g.l] * 12) + 'px"></span>';
    });
    lop.innerHTML = h;
    dongGoi();
  }
  // Hộp nổi trên dấu: chỉ tiêu đề và một dòng tóm tắt (Hưng 26/12/2026); đủ ba dòng nằm ở ngăn Sự kiện và tin
  function tomTat(x) {
    if (x.l === 'tin') return x.bao;
    var p = x.p || '', d = (x.d || [])[0] || '', m;
    if (d) {
      if ((m = d.match(/được mua ([\d.,]+ cp)/))) { var g = d.match(/giá ([\d.]+ đ\/cp)/); return '100 cp được mua thêm ' + m[1] + (g ? ' · giá ' + g[1] : ''); }
      if ((m = d.match(/nhận thêm ([\d.,]+ cp)/))) return '100 cp nhận thêm ' + m[1] + ', không phải trả tiền';
      return /trái phiếu/.test(d) ? 'Số cổ phiếu tăng, nợ trái phiếu giảm' : 'Số cổ phiếu tăng, tỷ lệ sở hữu bị pha loãng';
    }
    if (/^Ước theo/.test(p)) return 'Ngày ước tính';
    if (/^Nội bộ/.test(x.g || '')) {
      if ((m = p.match(/đã đăng ký [^·]*? cp/))) return m[0].charAt(0).toUpperCase() + m[0].slice(1) + ', chưa có số thực khớp';
      if ((m = p.match(/bằng .*cổ phiếu lưu hành.*$/))) return m[0].charAt(0).toUpperCase() + m[0].slice(1);
    }
    return p;
  }
  function moGoi(d) {
    var g = NHOM[+d.dataset.i]; if (!g) return;
    var a = g.ds.slice().sort(function (p, q) { return p.n < q.n ? 1 : -1; }), them = a.length - 3;
    goi.innerHTML = a.slice(0, 3).map(function (x) {
      return '<div class="sk-goi-muc">' + nhanDong(x, ' · ' + ngayVN(x.n)) +
        '<b class="sk-goi-td">' + esc(x.t) + '</b>' + (tomTat(x) ? '<span class="sk-phu">' + esc(tomTat(x)) + '</span>' : '') + '</div>';
    }).join('') + '<p class="sk-goi-them">' + (them > 0 ? 'và ' + them + ' mục khác · ' : '') + 'bấm để xem đủ</p>';
    goi.hidden = false;
    var V = bd().vung, W = V.clientWidth, w = goi.offsetWidth, hh = goi.offsetHeight;
    var x = Math.max(4, Math.min(W - w - 4, g.x - w / 2)), y = parseFloat(d.style.top) - hh - 8;
    goi.style.left = x + 'px'; goi.style.top = Math.max(4, y) + 'px';
  }
  function dongGoi() { if (goi) goi.hidden = true; }

  function noi() { var B = bd(); if (!B) return; B.ve = veDau; veDau(); }
  if (bd()) noi(); else document.addEventListener('itcc-bd', noi);

  // ---------- tin ----------
  hien();
  fetch('assets/data/tin-ma.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    var t = ((d.ma || {})[MA] || []).slice(0, 5), so = MUC.length;
    t.forEach(function (x) {
      if (!x.luc || x.luc.slice(0, 10) < tu) return;
      MUC.push({ id: so++, n: x.luc.slice(0, 10), luc: x.luc, l: 'tin', t: x.t, u: x.u, a: x.a, bao: x.bao, gio: x.luc.length > 10 ? x.luc.slice(11, 16) + ' ' + ngayVN(x.luc.slice(0, 10)) : ngayVN(x.luc) });
    });
    if (t.length && d.cap_nhat) { var o = document.getElementById('sk-tin-ngay'); if (o) o.textContent = ', tin cập nhật ' + d.cap_nhat.slice(11, 16) + ' ' + ngayVN(d.cap_nhat.slice(0, 10)); }
    hien();
  }).catch(function () {});

  // ---------- tin công bố mới: phát hành / tăng vốn, giao dịch nội bộ, cảnh báo của sàn (dac-ta/su-kien-doanh-nghiep.md mục 9, 11) ----------
  // Cùng file với thẻ Sự kiện doanh nghiệp trang chủ (cập nhật 8:00 mỗi ngày). Thiếu file hay lỗi đọc: khối giữ nguyên như cũ.
  // Số liệu chỉ có tiêu đề tin công bố: giao dịch nội bộ không có chiều mua bán và số cổ phiếu nên không gắn nhãn Tốt / Xấu.
  // Mục nội bộ nhúng sẵn (có chiều, số cổ phiếu) cách tin công bố không quá 2 ngày thì coi là cùng một việc, không thêm dòng.
  var VAI = { nb: 'Người nội bộ', lq: 'Người liên quan', cdl: 'Cổ đông lớn' };
  var VIEC = { dk: 'đăng ký giao dịch', kq: 'báo cáo kết quả giao dịch', cdl: 'thay đổi sở hữu', cdl_vao: 'trở thành cổ đông lớn', cdl_ra: 'không còn là cổ đông lớn' };
  function cach(a, b) { return Math.abs(new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 864e5; }
  // File lịch sử (su-kien-dn-lich-su.json, mục 13: các dòng đã qua cộng dồn 12 tháng) đọc kèm để danh sách và dấu trên biểu đồ dài hơn;
  // thiếu file lịch sử thì chỉ dùng file hiện tại. Dòng có ở cả hai file chỉ lấy một lần.
  function tai(f) { return fetch('assets/data/' + f, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  Promise.all([tai('su-kien-dn.json'), tai('su-kien-dn-lich-su.json').catch(function () { return null; })]).then(function (kq) {
    var nbCu = MUC.filter(function (x) { return x.l === 'dn' && /^Nội bộ/.test(x.g || ''); }), so = MUC.length, them = 0, gop = {}, da = {};
    var dong = [];
    kq.forEach(function (d) { dong = dong.concat((((d || {}).cbtt || {}).ds) || []); });
    dong.forEach(function (r) {
      // r = [mã, nhóm, loại, vai, tên, ngày, tiêu đề]
      if (r[0] !== MA || !r[5] || r[5] < tu || r[5] > den) return;
      var kh = r.join('|'); if (da[kh]) return; da[kh] = 1;
      if (r[1] === 'ph' && r[6]) { MUC.push({ id: so++, n: r[5], l: 'dn', g: 'Phát hành', t: r[6], p: 'Theo tin công bố' }); them++; return; }
      // cảnh báo của sàn (diện cảnh báo, kiểm soát, hạn chế, đình chỉ giao dịch, hủy niêm yết): ghi nguyên tiêu đề, không bình luận
      if (r[1] === 'cb' && r[6]) { MUC.push({ id: so++, n: r[5], l: 'dn', g: 'Cảnh báo sàn', t: r[6], p: 'Theo tin công bố' }); them++; return; }
      if (r[1] !== 'nb' || nbCu.some(function (x) { return cach(x.n, r[5]) <= 2; })) return;
      // một ngày thường có nhiều tin cùng loại (mỗi người một tin): gộp thành một dòng theo ngày + loại
      var k = r[5] + '|' + r[2], g = gop[k] = gop[k] || { n: r[5], loai: r[2], vai: {}, ten: [] };
      g.vai[r[3]] = 1;
      (r[4] || '').split(/,\s*/).forEach(function (t) { if (t && g.ten.indexOf(t) < 0) g.ten.push(t); });
    });
    Object.keys(gop).forEach(function (k) {
      var g = gop[k], v = Object.keys(g.vai), viec = VIEC[g.loai] || 'giao dịch', t;
      var ten = g.ten.slice(0, 4).join(', ') + (g.ten.length > 4 ? ' và ' + (g.ten.length - 4) + ' người khác' : '');
      if (g.loai === 'cdl_vao' || g.loai === 'cdl_ra') t = (ten || 'Nhà đầu tư') + ' ' + viec;
      else t = (v.length === 1 ? VAI[v[0]] || 'Người nội bộ' : 'Người nội bộ và người liên quan') + ' ' + viec + (ten ? ': ' + ten : '');
      MUC.push({ id: so++, n: g.n, l: 'dn', g: 'Nội bộ', t: t, p: 'Theo tin công bố · chưa có chiều mua bán và số cổ phiếu' }); them++;
    });
    if (them) hien();
  }).catch(function () {});

  // ---------- nhãn diện cảnh báo cạnh tên mã ở đầu trang (dac-ta/su-kien-doanh-nghiep.md mục 14) ----------
  // dien-canh-bao.json: mã HOSE đang ở diện cảnh báo, kiểm soát, hạn chế, tạm ngừng / đình chỉ giao dịch theo danh sách do Sở công bố,
  // máy nhà cập nhật 8:00 mỗi ngày. Chỉ hiện khi file còn mới (không quá HAN_DIEN ngày): thà thiếu nhãn còn hơn nhãn cũ.
  // Mã không có trong file thì không hiện gì (không ghi "an toàn"; mã ngoài HOSE chưa có số liệu).
  var HAN_DIEN = 4, TEN_DIEN = { cb: 'Diện cảnh báo', ks: 'Diện kiểm soát', hc: 'Hạn chế giao dịch', dc: 'Tạm ngừng, đình chỉ giao dịch', khac: 'Diện theo dõi của sàn' };
  tai('dien-canh-bao.json').then(function (d) {
    var dn = ((d || {}).ma || {})[MA], cn = String((d || {}).cap_nhat || '').slice(0, 10);
    if (!dn || !dn.length || !/^\d{4}-\d\d-\d\d$/.test(cn) || cach(homNay, cn) > HAN_DIEN) return;
    var dau = document.querySelector('#tm-dau header') || (document.querySelector('h1') || {}).parentNode; if (!dau || dau.querySelector('.sk-dien')) return;
    var st2 = document.createElement('style');
    st2.textContent = '.sk-dien{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;font-size:var(--co-12,12px);font-weight:700;line-height:18px;' +
      'background:var(--vang-nen,#FFF8E6);color:var(--vang-dam,#8A5A00);border:1px solid var(--vang-vien,#F2D58A);cursor:help}' +
      '.sk-dien.nang{background:var(--do-nen-2,#FDECEC);color:var(--do-dam,#A50F15);border-color:var(--do-vien,#F6CBCD)}' +
      '.sk-dien small{font-size:var(--co-12,12px);font-weight:500}.sk-dien{flex:none;white-space:nowrap}' +
      '@media (max-width:640px){.sk-dien small{display:none}}';
    document.head.appendChild(st2);
    var nang = dn[0] === 'dc' || dn[0] === 'hc', ten = dn.map(function (k) { return TEN_DIEN[k] || TEN_DIEN.khac; }).join(' · ');
    var chu = ((d.ly_do || {})[MA] ? d.ly_do[MA] + '. ' : '') + 'Theo danh sách của Sở, cập nhật ' + ngayVN(cn) + '. Không phải khuyến nghị đầu tư.';
    var o = document.createElement('span'); o.className = 'sk-dien' + (nang ? ' nang' : ''); o.title = chu; o.setAttribute('role', 'note');
    o.setAttribute('aria-label', ten + '. ' + chu);
    o.innerHTML = '⚠ ' + esc(ten) + ' <small>· ' + ngayVN(cn).slice(0, 5) + '</small>';
    var h1 = dau.querySelector('h1'), sau = h1 && h1.nextElementSibling;
    dau.insertBefore(o, sau ? sau.nextSibling : null);
  }).catch(function () {});
})();
