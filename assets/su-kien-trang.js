// Trang Lịch sự kiện doanh nghiệp su-kien.html (dac-ta/su-kien-doanh-nghiep.md mục 10, Hưng giao tự quyết 25/12/2026).
// Số liệu: assets/data/su-kien-dn.json (hiện tại) + su-kien-dn-lich-su.json (đã qua, cộng dồn 12 tháng), máy nhà cập nhật 8:00 mỗi sáng;
// lich-thi-truong.json (mục 15, nhập theo quý, build ghi) và dien-canh-bao.json (mục 14, danh sách mã đang ở diện cảnh báo, 8:00 mỗi sáng).
// Bản gốc build/su_kien_trang.js, build.py chép thành assets/su-kien-trang.js. Khung + CSS: build/su_kien_trang.html.
// Nút "Chỉ Watchlist của tôi" dùng window.ITCC_THEO_DOI do assets/auth.js tạo (danh sách mặc định "Theo dõi"), không sửa auth.js.
(function () {
  'use strict';
  var ds = document.getElementById('skt-ds'); if (!ds) return;
  var cn = document.getElementById('skt-cn'), oTim = document.getElementById('skt-tim'), oPv = document.getElementById('skt-pv'), nutWl = document.getElementById('skt-wl'), nutDien = document.getElementById('skt-dien'), hangLoai = document.getElementById('skt-loai');
  var nutKy = [].slice.call(document.querySelectorAll('#skt-ky button')), nutLoai = [].slice.call(document.querySelectorAll('#skt-loai button'));
  var KHOA = 'itcc_sk_trang', MOT_LAN = 150, HIEN = MOT_LAN;
  var CH = { ky: 'toi', loai: '', pv: 'hose', wl: false };
  try { var luu0 = JSON.parse(localStorage.getItem(KHOA) || '{}'); ['ky', 'loai', 'pv', 'wl'].forEach(function (k) { if (luu0[k] != null) CH[k] = luu0[k]; }); } catch (e) {}
  if (!{ toi: 1, t90: 1, q30: 1, q365: 1 }[CH.ky]) CH.ky = 'toi';
  if (!{ '': 1, ct: 1, ph: 1, nb: 1, cb: 1, tin: 1, tt: 1 }[CH.loai]) CH.loai = '';
  if (CH.pv !== 'hs') CH.pv = 'hose';
  function luu() { try { localStorage.setItem(KHOA, JSON.stringify(CH)); } catch (e) {} }

  var TEN_LOAI = { ct: 'Cổ tức', ph: 'Phát hành', nb: 'Nội bộ', cb: 'Cảnh báo sàn', tin: 'Tin pháp lý', tt: 'Lịch thị trường' };
  // Diện cảnh báo (mục 14): danh sách hiện hành của mã HOSE; XEM_DIEN = đang mở danh sách này thay cho lịch. Nhãn nhỏ dưới mã chỉ hiện khi file không quá HAN_DIEN ngày.
  var DIEN = null, XEM_DIEN = false, HAN_DIEN = 4, THU_TU = ['dc', 'hc', 'ks', 'cb', 'khac'];
  var TEN_DIEN = { cb: 'Cảnh báo', ks: 'Kiểm soát', hc: 'Hạn chế giao dịch', dc: 'Tạm ngừng, đình chỉ giao dịch', khac: 'Diện khác' }, GON_DIEN = { cb: 'Cảnh báo', ks: 'Kiểm soát', hc: 'Hạn chế', dc: 'Đình chỉ', khac: 'Diện khác' };
  var THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  var VAI = { nb: 'Người nội bộ', lq: 'Người liên quan', cdl: 'Cổ đông lớn' };
  var VIEC = { dk: 'đăng ký giao dịch', kq: 'báo cáo kết quả giao dịch', cdl: 'thay đổi sở hữu', cdl_vao: 'trở thành cổ đông lớn', cdl_ra: 'không còn là cổ đông lớn' };
  var MUC = [], HO_SO = {}, DA_TAI = false;

  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function boDau(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function so(x, le) { return Number(x).toLocaleString('vi-VN', { minimumFractionDigits: le || 0, maximumFractionDigits: le || 0 }); }
  function pt(x) { return so(x, x % 1 ? 1 : 0) + '%'; }
  function ngayVN(d) { return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); }
  function homNay() { return new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); }   // ngày theo giờ Việt Nam
  function cong(d, n) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function cach(a, b) { return Math.round((Date.parse(a) - Date.parse(b)) / 864e5); }

  // ---------- gộp hai file thành một danh sách mục {ma, loai, n, t, p} ----------
  function dung(kq) {
    var da = {}, muc = [], gop = {};
    function them(k, x) { if (da[k]) return; da[k] = 1; muc.push(x); }
    kq.slice(0, 2).forEach(function (d) {
      if (!d) return;
      (((d.lich || {}).ds) || []).forEach(function (r) {
        // r = [mã, loại, mức, GDKHQ, ngày đăng ký cuối cùng, giá phát hành]
        if (!r[3]) return;
        var q = r[1] === 'quyen', t = r[1] === 'tien' ? 'Cổ tức tiền ' + so(r[2]) + '\u00a0đ/cp' : r[1] === 'cp' ? 'Cổ tức cổ phiếu ' + pt(r[2])
          : r[1] === 'thuong' ? 'Cổ phiếu thưởng ' + pt(r[2]) : 'Quyền mua ' + pt(r[2]) + (r[5] ? ', giá ' + so(r[5]) + '\u00a0đ/cp' : '');
        them('l|' + r[0] + '|' + r[1] + '|' + r[3], { ma: r[0], loai: q ? 'ph' : 'ct', n: r[3], t: t,
          p: 'Ngày giao dịch không hưởng quyền' + (r[4] ? ' · đăng ký cuối cùng ' + ngayVN(r[4]) : '') });
      });
      (((d.cbtt || {}).ds) || []).forEach(function (r) {
        // r = [mã, nhóm, loại, vai, tên, ngày, tiêu đề]
        if (!r[5]) return;
        var k = 'c|' + r.join('|'); if (da[k]) return; da[k] = 1;
        if (r[1] === 'ph' || r[1] === 'cb') { if (r[6]) muc.push({ ma: r[0], loai: r[1], n: r[5], t: r[6], p: 'Công bố thông tin' }); return; }
        if (r[1] !== 'nb') return;
        // một ngày một mã thường có nhiều tin cùng loại (mỗi người một tin): gộp thành một dòng
        var kg = r[0] + '|' + r[5] + '|' + r[2], g = gop[kg] = gop[kg] || { ma: r[0], n: r[5], loai: r[2], vai: {}, ten: [] };
        g.vai[r[3]] = 1;
        (r[4] || '').split(/,\s*/).forEach(function (t) { if (t && g.ten.indexOf(t) < 0) g.ten.push(t); });
      });
      (((d.tin || {}).ds) || []).forEach(function (r) {
        // r = [mã, tiêu đề, báo, ngày]
        if (r[3] && r[1]) them('t|' + r[0] + '|' + r[1], { ma: r[0], loai: 'tin', n: r[3], t: r[1], p: r[2] || 'Báo chí' });
      });
    });
    Object.keys(gop).forEach(function (k) {
      var g = gop[k], v = Object.keys(g.vai), viec = VIEC[g.loai] || 'giao dịch', t;
      var ten = g.ten.slice(0, 4).join(', ') + (g.ten.length > 4 ? ' và ' + (g.ten.length - 4) + ' người khác' : '');
      if (g.loai === 'cdl_vao' || g.loai === 'cdl_ra') t = (ten || 'Nhà đầu tư') + ' ' + viec;
      else t = (v.length === 1 ? VAI[v[0]] || 'Người nội bộ' : 'Người nội bộ và người liên quan') + ' ' + viec + (ten ? ': ' + ten : '');
      muc.push({ ma: g.ma, loai: 'nb', n: g.n, t: t, p: 'Công bố thông tin' });
    });
    // lịch thị trường (mục 15): không gắn mã, cột mã ghi nhãn ngắn (VN30F, ETF, BCTC, Nghỉ)
    ((((kq[2] || {}).ds) || [])).forEach(function (x) { if (x.ngay && x.t) muc.push({ ma: x.nhan || 'TT', loai: 'tt', n: x.ngay, t: x.t, p: 'Lịch thị trường', tt: 1 }); });
    muc.forEach(function (x) { x.tim = boDau(x.ma + ' ' + x.t); });
    return muc;
  }

  // ---------- lọc và vẽ ----------
  function td() { var T = window.ITCC_THEO_DOI; return T && T.dang_nhap ? T : null; }
  function dienMoi() { return DIEN && cach(homNay(), DIEN.ngay) <= HAN_DIEN; }
  function maO(ma) { return HO_SO[ma] ? '<a href="' + ma.toLowerCase() + '.html" title="Hồ sơ ' + e(ma) + '">' + e(ma) + '</a>' : e(ma); }
  // Danh sách mã đang ở diện cảnh báo: chia nhóm theo diện nặng nhất; áp phạm vi, ô tìm, Watchlist
  function veDien() {
    var T = td(), wl = CH.wl && T, q = boDau((oTim.value || '').trim());
    var a = Object.keys(DIEN.ma).filter(function (m) {
      if (CH.pv === 'hs' && !HO_SO[m]) return false;
      if (wl && !T.co(m)) return false;
      return !q || boDau(m + ' ' + (DIEN.ly_do[m] || '')).indexOf(q) >= 0;
    }).sort();
    var h = '<p class="skt-ghi">' + so(Object.keys(DIEN.ma).length) + ' mã niêm yết trên HOSE đang ở diện cảnh báo, kiểm soát, hạn chế, tạm ngừng hoặc đình chỉ giao dịch theo danh sách do Sở công bố, cập nhật ' +
      e(DIEN.gio) + ' ' + ngayVN(DIEN.ngay) + (dienMoi() ? '' : ' (đã quá ' + HAN_DIEN + ' ngày chưa cập nhật, có thể không còn đúng)') +
      '. Danh sách không kèm ngày quyết định. Mã trên HNX và UPCoM chưa có số liệu: không có tên ở đây không có nghĩa là mã không bị cảnh báo. Không phải khuyến nghị đầu tư.</p>';
    if (!a.length) { ds.innerHTML = h + '<p class="skt-rong">Không có mã nào khớp bộ lọc trong danh sách.' + (CH.pv === 'hs' ? ' Chọn phạm vi “Toàn HOSE” để xem đủ.' : '') + '</p>'; return; }
    THU_TU.forEach(function (k) {
      var nhom = a.filter(function (m) { return DIEN.ma[m][0] === k; }); if (!nhom.length) return;
      h += '<h2 class="skt-ngay">' + TEN_DIEN[k] + '<small>' + nhom.length + ' mã</small></h2><ul class="skt-ds">' + nhom.map(function (m) {
        var them = DIEN.ma[m].slice(1).map(function (x) { return TEN_DIEN[x] || TEN_DIEN.khac; }).join(', ');
        return '<li><span class="skt-ma">' + maO(m) + '</span><span class="skt-loai"><i class="skt-c d-' + k + '"></i>' + GON_DIEN[k] + '</span>' +
          '<span class="skt-nd"><b>' + e(DIEN.ly_do[m] || TEN_DIEN[k]) + '</b><small>' + (them ? 'Đồng thời: ' + e(them) + ' · ' : '') + 'Theo danh sách của Sở</small></span></li>';
      }).join('') + '</ul>';
    });
    ds.innerHTML = h;
  }
  function ve(tiep) {
    if (!DA_TAI) return;
    if (XEM_DIEN && DIEN) { veDien(); return; }
    if (!tiep) HIEN = MOT_LAN;
    var hn = homNay(), tu, den, T = td(), wl = CH.wl && T, toi = CH.ky === 'toi' || CH.ky === 't90', nhd = dienMoi();
    if (toi) { tu = hn; den = cong(hn, CH.ky === 'toi' ? 7 : 92); } else { tu = cong(hn, CH.ky === 'q30' ? -30 : -366); den = cong(hn, -1); }
    var q = boDau((oTim.value || '').trim());
    var nen = MUC.filter(function (x) {
      if (x.n < tu || x.n > den) return false;
      if (x.tt) return !wl && (!q || x.tim.indexOf(q) >= 0);      // lịch thị trường: không thuộc mã nào, ẩn khi lọc Watchlist
      if (CH.pv === 'hs' && !HO_SO[x.ma]) return false;
      if (wl && !T.co(x.ma)) return false;
      return !q || x.tim.indexOf(q) >= 0;
    });
    var dem = { '': nen.length }; nen.forEach(function (x) { dem[x.loai] = (dem[x.loai] || 0) + 1; });
    nutLoai.forEach(function (b) { b.querySelector('small').textContent = dem[b.getAttribute('data-v')] || 0; });
    var a = nen.filter(function (x) { return !CH.loai || x.loai === CH.loai; });
    var chieu = toi ? 1 : -1;
    a.sort(function (x, y) { return x.n < y.n ? -chieu : x.n > y.n ? chieu : x.ma < y.ma ? -1 : x.ma > y.ma ? 1 : 0; });
    if (!a.length) {
      var ly = wl && !T.so() ? 'Danh sách Watchlist mặc định của bạn chưa có mã nào. Thêm mã bằng ngôi sao ở mép phải trang.'
        : !MUC.length ? 'Chưa có số liệu. Thử tải lại trang sau.'
        : toi && CH.loai && CH.loai !== 'ct' && CH.loai !== 'ph' && CH.loai !== 'tt' ? 'Loại này chỉ ghi nhận sau khi có công bố nên không có lịch sắp tới ngoài tin trong hôm nay. Chọn “30 ngày qua” để xem các công bố gần đây.'
        : 'Không có sự kiện khớp bộ lọc trong khoảng thời gian này.' + (CH.pv === 'hs' ? ' Chọn phạm vi “Toàn HOSE” để xem thêm.' : '');
      ds.innerHTML = '<p class="skt-rong">' + ly + '</p>'; return;
    }
    var con = Math.max(0, a.length - HIEN), h = '<p class="skt-dem">' + so(a.length) + ' sự kiện' + (wl ? ' của mã trong Watchlist' : '') + '</p>', cu = '';
    (con ? a.slice(0, HIEN) : a).forEach(function (x) {
      if (x.n !== cu) {
        var c = cach(x.n, hn);
        h += (cu ? '</ul>' : '') + '<h2 class="skt-ngay' + (c ? '' : ' nay') + '">' + THU[new Date(x.n + 'T00:00:00Z').getUTCDay()] + ' ' + ngayVN(x.n) +
          '<small>' + (c === 0 ? 'Hôm nay' : c > 0 ? 'còn ' + c + ' ngày' : -c + ' ngày trước') + '</small></h2><ul class="skt-ds">';
        cu = x.n;
      }
      var dn = nhd && !x.tt && DIEN.ma[x.ma];
      h += '<li><span class="skt-ma">' + (x.tt ? e(x.ma) : maO(x.ma)) + (dn ? '<small class="skt-nhd" title="Mã đang ở diện: ' + e(dn.map(function (k) { return TEN_DIEN[k] || TEN_DIEN.khac; }).join(', ')) + ' (theo danh sách của Sở)">⚠ ' + GON_DIEN[dn[0]] + '</small>' : '') + '</span>' +
        '<span class="skt-loai"><i class="skt-c ' + x.loai + '"></i>' + TEN_LOAI[x.loai] + '</span>' +
        '<span class="skt-nd"><b>' + e(x.t) + '</b><small>' + e(x.p) + '</small></span></li>';
    });
    ds.innerHTML = h + '</ul>' + (con ? '<button type="button" class="skt-them">Xem thêm ' + Math.min(MOT_LAN, con) + ' sự kiện</button>' : '');
  }
  function nut() {
    var xd = XEM_DIEN && !!DIEN;
    nutKy.forEach(function (b) { b.setAttribute('aria-pressed', !xd && b.getAttribute('data-v') === CH.ky ? 'true' : 'false'); });
    hangLoai.hidden = xd;
    nutDien.hidden = !DIEN; nutDien.setAttribute('aria-pressed', xd ? 'true' : 'false');
    if (DIEN) nutDien.querySelector('small').textContent = Object.keys(DIEN.ma).length;
    nutLoai.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === CH.loai ? 'true' : 'false'); });
    oPv.value = CH.pv;
    var T = td();
    nutWl.hidden = !T;
    nutWl.setAttribute('aria-pressed', CH.wl && T ? 'true' : 'false');
    nutWl.textContent = (CH.wl && T ? '★' : '☆') + ' Chỉ Watchlist của tôi';
  }
  nutKy.forEach(function (b) { b.addEventListener('click', function () { CH.ky = b.getAttribute('data-v'); XEM_DIEN = false; luu(); nut(); ve(); }); });
  nutDien.addEventListener('click', function () { XEM_DIEN = !XEM_DIEN; nut(); ve(); });
  nutLoai.forEach(function (b) { b.addEventListener('click', function () { CH.loai = b.getAttribute('data-v'); luu(); nut(); ve(); }); });
  oPv.addEventListener('change', function () { CH.pv = oPv.value === 'hs' ? 'hs' : 'hose'; luu(); ve(); });
  oTim.addEventListener('input', function () { ve(); });
  nutWl.addEventListener('click', function () { CH.wl = !CH.wl; luu(); nut(); ve(); });
  ds.addEventListener('click', function (ev) { if (ev.target.closest('.skt-them')) { HIEN += MOT_LAN; ve(true); } });
  // danh mục tải xong hoặc đổi (thêm bớt mã ở thanh bên): hiện nút, lọc lại
  document.addEventListener('itcc-theo-doi', function () { nut(); ve(true); });
  nut();

  function tai(f) { return fetch('assets/data/' + f + '?t=' + Math.floor(Date.now() / 6e5)).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function thu(f) { return tai(f).catch(function () { return null; }); }
  Promise.all([tai('su-kien-dn.json'), thu('su-kien-dn-lich-su.json'), thu('lich-thi-truong.json'), thu('dien-canh-bao.json')]).then(function (kq) {
    var dc = kq[3], cnd = String((dc || {}).cap_nhat || '');
    if (dc && dc.ma && Object.keys(dc.ma).length && /^\d{4}-\d\d-\d\d \d\d:\d\d/.test(cnd)) DIEN = { ma: dc.ma, ly_do: dc.ly_do || {}, ngay: cnd.slice(0, 10), gio: cnd.slice(11, 16) };
    var d = kq[0] || {};
    (d.ho_so || []).forEach(function (m) { HO_SO[m] = 1; });
    MUC = dung(kq); DA_TAI = true;
    var p = String(d.cap_nhat || '').match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/);
    if (p) {
      var cu = Date.now() - Date.UTC(+p[1], +p[2] - 1, +p[3], +p[4] - 7, +p[5]) > 30 * 36e5;
      cn.textContent = 'Cập nhật ' + p[4] + ':' + p[5] + ' ' + p[3] + '/' + p[2] + '/' + p[1] + (cu ? ' · số liệu có thể chưa mới' : '');
      if (cu) cn.classList.add('cu');
    } else cn.textContent = '';
    nut(); ve();
  }).catch(function () { cn.textContent = ''; ds.innerHTML = '<p class="skt-rong">Chưa tải được lịch sự kiện. Thử tải lại trang sau.</p>'; });
})();
