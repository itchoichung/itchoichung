/* Danh mục theo dõi (watchlist.html, đặc tả dac-ta/watchlist.md trong repo công cụ).
   Lưu theo tài khoản ở bảng theo_doi (cùng bảng với nút ☆ trang mã và ô trang chủ; RLS: mỗi người chỉ thấy của mình).
   Giá: assets/data/trang-chu.json (đóng cửa) + gia_hien_tai (thành viên) / gia_khach nếu mới hơn.
   Tín hiệu, chấm đỏ, khoảng cách cắt lỗ: bảng kich_ban, chỉ admin đọc được (tài khoản khác nhận rỗng nên phần này tự ẩn). */
(function () {
  var box = document.getElementById('watchlist'); if (!box) return;
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
  var TK = ['MA', 'NEN', 'FIBO', 'RSI'];   // kịch bản tham khảo, không có lệnh
  var PP = { BOT: 'BOT', GCMA: 'MA20/50', MR: 'MACD+RSI', SW: 'Sideway', TANG: 'Tăng trưởng', R2: 'RSI(2)', ST: 'Supertrend', GX: 'MA50/200', SEPA: 'SEPA' };
  var NHAN = {
    MUA: ['pos', 'Mua'], MUA_SOM: ['pos', 'Mua sớm'], MUA_GIA_TANG: ['pos', 'Mua thêm'], MUA_LAI: ['pos', 'Mua lại'], DANG_GIU: ['pos', 'Đang giữ'],
    BAN: ['neg', 'Bán'], BAN_MOT_PHAN: ['neg', 'Bán bớt'], BAN_SOM: ['neg', 'Cảnh báo bán'], THUNG_CAT_LO: ['neg', 'Thủng cắt lỗ'], SAP_MUA: ['mid', 'Sắp có']
  };
  var S = { tok: null, ds: [], gia: {}, ten: {}, link: {}, biet: {}, kb: {}, ngayKB: '', admin: false, nhanGia: '' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function so(x, d) { return Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pct(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + so(Math.abs(x), 1) + '%'; }
  function dmy(iso) { var a = String(iso || '').slice(0, 10).split('-'); return a.length === 3 ? a[2] + '/' + a[1] + '/' + a[0] : ''; }
  function iso(d) { var a = String(d || '').split('/'); return a.length === 3 ? a[2] + '-' + a[1] + '-' + a[0] : ''; }
  function api(path, opt) {
    opt = opt || {};
    var h = Object.assign({ apikey: SBK, 'Content-Type': 'application/json' }, opt.headers || {});
    if (S.tok) h.Authorization = 'Bearer ' + S.tok;
    return fetch(SB + path, Object.assign({}, opt, { headers: h, cache: 'no-store' })).then(function (r) {
      return r.text().then(function (t) { var j = t ? JSON.parse(t) : null; if (!r.ok) throw (j || { status: r.status }); return j; });
    });
  }
  function json(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function gioVN() { var v = new Date(Date.now() + 7 * 36e5); return { thu: v.getUTCDay(), ph: v.getUTCHours() * 60 + v.getUTCMinutes() }; }
  function trongGio() { var g = gioVN(); return g.thu > 0 && g.thu < 6 && g.ph >= 540 && g.ph <= 915; }

  // ---- Khách: mời đăng nhập
  function moiDangNhap() {
    box.innerHTML = '<div class="wl-moi"><p class="wl-moi-t">Đăng nhập để lưu danh mục theo dõi</p>' +
      '<p>Danh mục gắn với tài khoản: lưu mã từ trang hồ sơ (nút ☆ Theo dõi) hoặc ngay tại đây, mở trên máy nào cũng thấy, kèm ghi chú riêng cho từng mã.</p>' +
      '<a class="btn btn-red" href="dang-nhap.html?ve=watchlist.html">Đăng nhập</a></div>';
  }

  // ---- Dữ liệu
  function napGia(tc, lm, dn) {
    var ngayTC = tc && tc.asof ? iso(tc.asof) : '';
    if (lm && lm.ma) lm.ma.forEach(function (r) { S.ten[r[0]] = r[1]; if (r[5]) S.link[r[0]] = r[5]; S.biet[r[0]] = 1; if (r[7]) S.gia[r[0]] = { gia: r[7], pct: null, ngay: r[6] }; });
    if (tc && tc.ma) tc.ma.forEach(function (r) { S.biet[r[0]] = 1; S.gia[r[0]] = { gia: r[2], pct: r[3], ngay: ngayTC }; });
    if (dn && dn.ma) Object.keys(dn.ma).forEach(function (m) { if (dn.ma[m].ten) S.ten[m] = dn.ma[m].ten; });   // tên ngắn (vd Á Châu)
    S.nhanGia = ngayTC ? 'Giá đóng cửa ' + tc.asof : '';
    return ngayTC;
  }
  function giaSong(ngayTC) {
    function doc(bang) { return api('/rest/v1/' + bang + '?select=ma,phien,gia,pct,cap_nhat').catch(function () { return []; }); }
    return doc('gia_hien_tai').then(function (a) { return a && a.length ? a : doc('gia_khach'); }).then(function (a) {
      var moi = '';
      (a || []).forEach(function (x) {
        if (!x.gia || (ngayTC && x.phien < ngayTC)) return;
        S.gia[x.ma] = { gia: parseFloat(x.gia), pct: x.pct == null ? null : parseFloat(x.pct), ngay: x.phien };
        if (x.cap_nhat > moi) moi = x.cap_nhat;
      });
      if (moi) { var t = new Date(moi); S.nhanGia = 'Giá cập nhật ' + ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ' ' + dmy(moi.slice(0, 10)); }
    });
  }
  function napDS() {
    // danh sách mặc định "Theo dõi" (bảng watchlist; các danh sách khác chỉ có ở thanh bên)
    var id = S.dsId ? Promise.resolve(S.dsId) : api('/rest/v1/rpc/watchlist_mac_dinh', { method: 'POST', body: '{}' }).then(function (v) { S.dsId = v; return v; });
    return id.then(function (v) { return api('/rest/v1/theo_doi?select=ma,ghi_chu,them_luc&ds_id=eq.' + v + '&order=them_luc.desc'); }).then(function (a) { S.ds = a || []; });
  }
  function napKB() {
    S.kb = {}; S.ngayKB = '';
    if (!S.admin || !S.ds.length) return Promise.resolve();
    var ds = S.ds.map(function (x) { return x.ma; }).join(',');
    var an = window.ITCC_PP_AN || ['EMA'];
    return api('/rest/v1/kich_ban?select=ma,phuong_phap,trang_thai,ngay,ngay_tin_hieu,gia,cat_loi1,vt:them->vt&ma=in.(' + ds + ')').then(function (a) {
      (a || []).forEach(function (r) {
        if (r.ngay > S.ngayKB) S.ngayKB = r.ngay;
        if (an.indexOf(r.phuong_phap) >= 0 || TK.indexOf(r.phuong_phap) >= 0) return;
        (S.kb[r.ma] = S.kb[r.ma] || []).push(r);
      });
    }).catch(function () {});
  }

  // ---- Một mã: tín hiệu, chấm đỏ, cắt lỗ
  function tinHieu(ma) {
    var rs = S.kb[ma] || [], nhan = [], moi = false, cat = null, g = S.gia[ma];
    rs.forEach(function (r) {
      var tt = r.vt && !NHAN[r.trang_thai] ? 'DANG_GIU' : r.trang_thai, n = NHAN[tt]; if (!n) return;
      var moiR = /^(MUA|BAN)/.test(tt) && r.ngay_tin_hieu && r.ngay_tin_hieu === S.ngayKB;
      if (moiR) moi = true;
      nhan.push({ lop: n[0], chu: n[1] + ' · ' + (PP[r.phuong_phap] || r.phuong_phap), moi: moiR, tt: tt });
      if (r.vt && r.cat_loi1) { var gia = g && g.gia ? g.gia : r.gia, c = gia / r.cat_loi1 - 1; if (cat == null || c < cat) cat = c; }
    });
    var thu = { neg: 0, pos: 1, mid: 2 };
    nhan.sort(function (a, b) { return (b.moi - a.moi) || (thu[a.lop] - thu[b.lop]); });
    return { nhan: nhan, moi: moi, cat: cat };
  }

  function veDong(x) {
    var ma = x.ma, g = S.gia[ma], th = S.admin ? tinHieu(ma) : null, ten = S.ten[ma] && S.ten[ma] !== ma ? S.ten[ma] : '';
    var maHtml = S.link[ma] ? '<a href="' + esc(S.link[ma]) + '">' + ma + '</a>' : ma;
    var giaHtml = g && g.gia ? '<span class="wl-gia">' + so(g.gia) + '</span>' + (g.pct != null ? '<span class="wl-pct ' + (g.pct > 0 ? 'tang' : g.pct < 0 ? 'giam' : '') + '">' + pct(g.pct) + '</span>' : '')
      : '<span class="wl-mo">Chưa có giá</span>';
    var thHtml = '';
    if (th) {
      thHtml = '<div class="wl-th">' + (th.nhan.length ? th.nhan.map(function (n) { return '<span class="wl-n ' + n.lop + (n.moi ? ' moi' : '') + '">' + esc(n.chu) + '</span>'; }).join('')
        : '<span class="wl-mo">Không có tín hiệu</span>') +
        (th.cat != null ? '<span class="wl-cat' + (th.cat < 0.03 ? ' sat' : '') + '">' + (th.cat < 0 ? 'Đã dưới cắt lỗ ' + pct(th.cat).replace('−', '') : 'Cách cắt lỗ ' + pct(th.cat).replace('+', '')) + '</span>' : '') + '</div>';
    }
    return '<li class="wl-dong' + (th && th.moi ? ' co-moi' : '') + '" data-ma="' + ma + '">' +
      '<div class="wl-ma">' + (th && th.moi ? '<span class="wl-cham" title="Có tín hiệu mới phiên ' + dmy(S.ngayKB) + '" aria-label="Có tín hiệu mới"></span>' : '') +
      '<b>' + maHtml + '</b><span class="wl-ten">' + esc(ten) + '</span></div>' +
      '<div class="wl-gia-o">' + giaHtml + '</div>' + thHtml +
      '<label class="wl-gc"><span class="ss-an">Ghi chú cho ' + ma + '</span><input type="text" maxlength="500" placeholder="Ghi chú…" value="' + esc(x.ghi_chu || '') + '"><small aria-live="polite"></small></label>' +
      '<button type="button" class="wl-bo" title="Bỏ ' + ma + ' khỏi danh mục" aria-label="Bỏ ' + ma + ' khỏi danh mục">✕</button></li>';
  }

  function ve(bao) {
    var ds = S.ds.slice(), co = {};
    if (S.admin) ds.forEach(function (x) { co[x.ma] = tinHieu(x.ma).moi ? 1 : 0; });
    ds.sort(function (a, b) { return ((co[b.ma] || 0) - (co[a.ma] || 0)) || (a.them_luc < b.them_luc ? 1 : -1); });
    var goiY = Object.keys(S.biet).sort().map(function (m) { return '<option value="' + m + '">' + esc(S.ten[m] || '') + '</option>'; }).join('');
    var soMoi = Object.keys(co).filter(function (m) { return co[m]; }).length;
    box.innerHTML =
      '<form class="wl-them" autocomplete="off"><label for="wl-nhap" class="ss-an">Thêm mã vào danh mục</label>' +
      '<input id="wl-nhap" list="wl-goi-y" placeholder="Thêm mã, ví dụ FPT" maxlength="5" autocapitalize="characters" spellcheck="false">' +
      '<datalist id="wl-goi-y">' + goiY + '</datalist><button class="btn btn-dark" type="submit">Thêm</button>' +
      '<p class="wl-bao" aria-live="polite">' + (bao || '') + '</p></form>' +
      (ds.length ? '<div class="wl-dau"><span>' + ds.length + ' mã</span>' + (soMoi ? '<span><i class="wl-cham"></i>' + soMoi + ' mã có tín hiệu mới phiên ' + dmy(S.ngayKB) + '</span>' : '') +
        '<span>' + esc(S.nhanGia) + '</span></div>' +
        '<ul class="wl-ds' + (S.admin ? ' co-th' : '') + '">' + ds.map(veDong).join('') + '</ul>'
        : '<div class="wl-rong"><p><b>Danh mục đang trống.</b></p><p>Thêm mã ở ô trên, hoặc bấm ☆ Theo dõi trên trang hồ sơ của mã.</p></div>');
  }

  // ---- Thao tác
  function them(ma, ghi) {
    var body = { ma: ma, ds_id: S.dsId }; if (ghi) body.ghi_chu = ghi;
    return api('/rest/v1/theo_doi', { method: 'POST', headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' }, body: JSON.stringify(body) });
  }
  function lamMoi(bao) { return napDS().then(napKB).then(function () { ve(bao); }); }
  box.addEventListener('submit', function (e) {
    e.preventDefault();
    var o = box.querySelector('#wl-nhap'), ma = (o.value || '').trim().toUpperCase(), b = box.querySelector('.wl-bao');
    if (!/^[A-Z0-9]{3,5}$/.test(ma) || !S.biet[ma]) { b.textContent = ma ? 'Không tìm thấy mã ' + ma + '.' : 'Nhập mã cổ phiếu.'; o.focus(); return; }
    if (S.ds.some(function (x) { return x.ma === ma; })) { b.textContent = ma + ' đã có trong danh mục.'; return; }
    b.textContent = 'Đang thêm…';
    them(ma).then(function () { return lamMoi('Đã thêm ' + ma + '.'); }).then(function () { var n = box.querySelector('#wl-nhap'); if (n) n.focus(); })
      .catch(function () { b.textContent = 'Chưa thêm được, thử lại.'; });
  });
  box.addEventListener('click', function (e) {
    var bo = e.target.closest('.wl-bo'), hoan = e.target.closest('.wl-hoan');
    if (bo) {
      var li = bo.closest('.wl-dong'), ma = li.getAttribute('data-ma'), x = S.ds.filter(function (d) { return d.ma === ma; })[0] || {};
      bo.disabled = true;
      api('/rest/v1/theo_doi?ma=eq.' + ma + '&ds_id=eq.' + S.dsId, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).then(function () {
        S.huy = { ma: ma, ghi: x.ghi_chu || '' };
        S.ds = S.ds.filter(function (d) { return d.ma !== ma; });
        ve('Đã bỏ ' + ma + '. <button type="button" class="wl-hoan">Hoàn tác</button>');
      }).catch(function () { bo.disabled = false; bo.title = 'Chưa bỏ được, thử lại.'; });
    } else if (hoan && S.huy) {
      var h = S.huy; S.huy = null;
      them(h.ma, h.ghi).then(function () { return lamMoi('Đã thêm lại ' + h.ma + '.'); });
    }
  });
  function luuGhi(o) {
    var li = o.closest('.wl-dong'), ma = li.getAttribute('data-ma'), v = o.value.trim().slice(0, 500), x = S.ds.filter(function (d) { return d.ma === ma; })[0];
    if (!x || (x.ghi_chu || '') === v) return;
    var st = li.querySelector('.wl-gc small'); st.textContent = 'Đang lưu…';
    api('/rest/v1/theo_doi?ma=eq.' + ma + '&ds_id=eq.' + S.dsId, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ghi_chu: v || null }) })
      .then(function () { x.ghi_chu = v; st.textContent = 'Đã lưu'; setTimeout(function () { if (st.textContent === 'Đã lưu') st.textContent = ''; }, 2000); })
      .catch(function () { st.textContent = 'Chưa lưu được'; });
  }
  box.addEventListener('change', function (e) { if (e.target.matches('.wl-gc input')) luuGhi(e.target); });
  box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('.wl-gc input')) { e.preventDefault(); e.target.blur(); } });

  // ---- Khởi động (auth.js nạp sau file này nên đợi DOM xong)
  function chay() {
    var ph = window.ITCC_PHIEN ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve(null);
    ph.then(function (p) {
      if (!p) { moiDangNhap(); return; }
      S.tok = p.access_token;
      return Promise.all([json('assets/data/trang-chu.json'), json('assets/data/loc-ma.json'), json('assets/data/diem-nhan.json'), napDS(),
        api('/rest/v1/kich_ban?select=ma&limit=1').then(function (a) { S.admin = !!(a && a.length); }).catch(function () {})])
        .then(function (r) { return giaSong(napGia(r[0], r[1], r[2])); })
        .then(napKB).then(function () { ve(); })
        .then(function () {
          setInterval(function () { if (trongGio() && !document.hidden && !box.querySelector('.wl-gc input:focus')) giaSong('').then(function () { ve(); }); }, 5 * 60 * 1000);
        });
    }).catch(function () { box.innerHTML = '<p class="sub">Chưa tải được danh mục. Tải lại trang để thử lại.</p>'; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay); else chay();
})();
