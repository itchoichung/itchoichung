/* itchoichung — đăng nhập Supabase (không dùng thư viện), mở khóa nội dung thành viên, trang Tín hiệu cho admin. */
(function () {
  var URL_SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co';
  var KEY = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc'; // khóa công khai; dữ liệu được bảo vệ bằng phân quyền trong Supabase
  var LS = 'itcc_phien', LS_TT = 'itcc_tt';
  var BASE = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');

  function luu(p) { try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) {} }
  function doc() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }
  function xoa() { try { localStorage.removeItem(LS); localStorage.removeItem(LS_TT); localStorage.removeItem('itcc_tb_wl'); } catch (e) {} }
  function api(path, opt, token) {
    opt = opt || {};
    var h = Object.assign({ apikey: KEY, 'Content-Type': 'application/json' }, opt.headers || {});
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(URL_SB + path, Object.assign({}, opt, { headers: h })).then(function (r) {
      return r.text().then(function (t) { var j = t ? JSON.parse(t) : null; if (!r.ok) throw (j || { status: r.status }); return j; });
    });
  }

  // 1) Nhận phiên từ đường link email (…#access_token=…&refresh_token=…)
  var LOAI_LINK = '';
  if (/access_token=/.test(location.hash)) {
    var q = {}; location.hash.slice(1).split('&').forEach(function (kv) { var a = kv.split('='); q[a[0]] = decodeURIComponent(a[1] || ''); });
    LOAI_LINK = q.type || '';
    luu({ access_token: q.access_token, refresh_token: q.refresh_token, het_han: Date.now() / 1000 + (+q.expires_in || 3600) });
    history.replaceState(null, '', location.pathname + location.search);
  }

  var LOI = '';
  if (/error_description=/.test(location.hash)) {
    var e = {}; location.hash.slice(1).split('&').forEach(function (kv) { var a = kv.split('='); e[a[0]] = decodeURIComponent((a[1] || '').replace(/\+/g, ' ')); });
    LOI = /expired|invalid|not found/i.test(e.error_description) ? 'Link đăng nhập đã hết hạn hoặc đã được dùng. Hãy gửi link mới và bấm vào email MỚI NHẤT.' : e.error_description;
    history.replaceState(null, '', location.pathname + location.search);
  }

  // 2) Lấy phiên còn hạn (tự làm mới)
  function phien() {
    var p = doc(); if (!p) return Promise.resolve(null);
    if (p.het_han - 60 > Date.now() / 1000) return Promise.resolve(p);
    return api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: p.refresh_token }) })
      .then(function (j) { var n = { access_token: j.access_token, refresh_token: j.refresh_token, het_han: Date.now() / 1000 + j.expires_in }; luu(n); return n; })
      .catch(function () { xoa(); return null; });
  }
  window.ITCC_PHIEN = phien; // trang chủ dùng để đọc gói trong phiên của thành viên và nghe Realtime
  // Quyền của lần tải trước (itcc_tt: {id, role, luc}, tối đa 12 giờ, đúng người đang đăng nhập): menu và nội dung thành viên hiện ngay,
  // không chờ hai lượt hỏi máy chủ mỗi lần đổi trang. Vẫn hỏi lại ở nền; quyền đổi hoặc phiên hỏng thì tải lại trang một lần.
  // Chỉ là gợi ý giao diện: dữ liệu do RLS của Supabase chặn theo token, sửa itcc_tt không đọc thêm được gì.
  function nguoi(p) {   // {id, email} đọc từ token
    try { var j = JSON.parse(decodeURIComponent(escape(atob(p.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); return j.sub ? { id: j.sub, email: j.email || '' } : null; } catch (e) { return null; }
  }
  function hoiTT(p) {
    return api('/auth/v1/user', {}, p.access_token).then(function (u) {
      return api('/rest/v1/members?select=role,email&user_id=eq.' + u.id, {}, p.access_token).then(function (rows) {
        var r = (rows && rows[0] && rows[0].role) || 'cho_duyet';
        try { localStorage.setItem(LS_TT, JSON.stringify({ id: u.id, role: r, luc: Date.now() })); } catch (e) {}
        return { p: p, u: u, role: r };
      });
    });
  }
  function thongTin(p) {
    if (!p) return Promise.resolve(null);
    var n = nguoi(p), d = null;
    try { d = JSON.parse(localStorage.getItem(LS_TT) || 'null'); } catch (e) {}
    if (!n || !d || d.id !== n.id || !d.role || !(Date.now() - d.luc < 432e5)) return hoiTT(p).catch(function () { return null; });
    if (Date.now() - d.luc < 6e4) return Promise.resolve({ p: p, u: n, role: d.role });   // vừa hỏi chưa tới 1 phút (bấm liên tiếp qua nhiều mã): không hỏi lại
    hoiTT(p).then(function (m) { if (m.role !== d.role) location.reload(); }, function (e) {
      var ma = e && +(e.code || e.status);   // chỉ khi máy chủ từ chối phiên; mất mạng thì giữ nguyên
      if (ma === 401 || ma === 403) { try { localStorage.removeItem(LS_TT); } catch (x) {} location.reload(); }
    });
    return Promise.resolve({ p: p, u: n, role: d.role });
  }

  function dangXuat() {
    var p = doc(); xoa();
    var done = function () { location.href = BASE + 'index.html'; };
    if (p) api('/auth/v1/logout', { method: 'POST' }, p.access_token).then(done, done); else done();
  }

  // 3b) Tín hiệu mới (Hưng duyệt 10/12/2026): chấm đỏ + số trên nút "Tín hiệu", số trên tên tab, nhãn "Mới" ở Việc hôm nay.
  // Tín hiệu mới = khóa chưa thấy từ lần mở trang Tín hiệu trước: M mua (buổi tối, hoặc xác nhận trong phiên từ 14:00; cùng khóa),
  // B bán, V Sắp có chuyển sang Vừa cắt. Lần mở cuối lưu localStorage (mỗi trình duyệt đếm riêng). Chỉ admin.
  var TH_LS = 'itcc_th_moi', TH_MOI = {}, TH_DEM = 0, TH_TIEU = document.title;
  function thDoc() { try { return JSON.parse(localStorage.getItem(TH_LS) || 'null'); } catch (e) { return null; } }
  function thLuu(o) { try { localStorage.setItem(TH_LS, JSON.stringify(o)); } catch (e) {} }
  function thKhoa(t) {
    var an = function (pp) { return PP_AN.indexOf(pp) >= 0 || ['MA', 'NEN', 'FIBO', 'RSI'].indexOf(pp) >= 0; };   // bỏ kịch bản tham khảo (không có lệnh)
    return Promise.all([
      api('/rest/v1/kich_ban?select=ma,phuong_phap,trang_thai,ngay,ngay_tin_hieu,vt:them->vt&trang_thai=in.(MUA,MUA_SOM,MUA_GIA_TANG,MUA_LAI,BAN)', {}, t),
      api('/rest/v1/kich_ban?select=ma,phuong_phap,ngay,sap:them->sap&them->sap->>loai=eq.vua&them->sap->>ngoai_pv=is.null', {}, t),   // mã ngoài phạm vi (Vừa cắt, 11/12/2026) không tính là tín hiệu mới
      api('/rest/v1/canh_bao_phien?select=ngay,ma,phuong_phap,gio&gio=gte.14:00&order=ngay.desc&limit=300', {}, t)
    ]).then(function (r) {
      var ngay = r[0].reduce(function (m, x) { return x.ngay > m ? x.ngay : m; }, ''), k = {};
      r[0].forEach(function (x) { if (an(x.phuong_phap)) return;
        if (/^MUA/.test(x.trang_thai)) { if (x.ngay_tin_hieu === ngay) k['M:' + x.phuong_phap + ':' + x.ma + ':' + x.ngay_tin_hieu] = 1; }
        else if (x.vt) k['B:' + x.phuong_phap + ':' + x.ma + ':' + x.ngay] = 1; });   // bán phiên tới của vị thế đang giữ (như khối Cần bán)
      r[1].forEach(function (x) { if (x.sap && x.sap.ngay_cat && !an(x.phuong_phap)) k['V:' + x.phuong_phap + ':' + x.ma + ':' + x.sap.ngay_cat] = 1; });
      r[2].forEach(function (x) { if (x.ngay >= ngay && !an(x.phuong_phap) && laXN(x.phuong_phap, x.gio)) k['M:' + x.phuong_phap + ':' + x.ma + ':' + x.ngay] = 1; });
      return Object.keys(k);
    });
  }
  function thVe() {
    var a = document.querySelector('nav.nav a[href="tin-hieu.html"][data-tin-hieu]'), nut = document.querySelector('.nav-mo');
    [a, nut].forEach(function (el) { if (!el) return; var c = el.querySelector('.th-cham');
      if (!TH_DEM) { if (c) c.remove(); return; }
      if (!c) { c = document.createElement('span'); c.className = 'th-cham'; el.appendChild(c); }
      c.textContent = TH_DEM > 99 ? '99+' : TH_DEM; c.setAttribute('aria-label', TH_DEM + ' tín hiệu mới'); });
    document.title = (TH_DEM ? '(' + TH_DEM + ') ' : '') + TH_TIEU;
  }
  function thMoi(tt) {
    if (!tt || tt.role !== 'admin') return;
    if (!document.getElementById('th-cham-css')) { var st = document.createElement('style'); st.id = 'th-cham-css';
      st.textContent = '.th-cham{display:inline-block;min-width:18px;height:18px;padding:0 5px;margin-left:5px;border-radius:9px;background:#D71920;color:#fff;font-size:12px;font-weight:700;line-height:18px;text-align:center;vertical-align:middle}' +
        '.nav-mo{position:relative}.nav-mo .th-cham{position:absolute;top:-4px;right:-6px;margin:0}.vh-moi{display:inline-block;margin-left:6px;padding:0 5px;border-radius:4px;background:#D71920;color:#fff;font-size:12px;font-weight:700;line-height:16px;vertical-align:middle}';
      document.head.appendChild(st); }
    var trang = /tin-hieu\.html$/.test(location.pathname);
    var lan = function (dau) {
      return phien().then(function (p) { if (!p) return; return thKhoa(p.access_token).then(function (ds) {
        var o = thDoc();
        if (!o || !o.thay) { o = { thay: ds, moi: [] }; thLuu(o); }   // lần đầu trên trình duyệt này: chưa có gì để so, không báo
        var thay = {}; o.thay.forEach(function (x) { thay[x] = 1; });
        var moi = ds.filter(function (x) { return !thay[x]; });
        if (trang && (dau || !document.hidden)) {
          // mở trang Tín hiệu: số về 0; nhãn "Mới" giữ tới lần mở sau (lần hỏi lại trong lúc đang xem thì cộng thêm)
          o = { thay: ds, moi: dau ? moi : (o.moi || []).concat(moi) }; thLuu(o); TH_DEM = 0;
          TH_MOI = {}; o.moi.forEach(function (x) { TH_MOI[x] = 1; });
          if (moi.length && !dau && typeof window.ITCC_VE_VIEC === 'function') window.ITCC_VE_VIEC();
        } else TH_DEM = moi.length;
        thVe();
      }); }).catch(function () {});
    };
    lan(true);
    setInterval(function () { var g = new Date(); if (g.getDay() > 0 && g.getDay() < 6 && g.getHours() >= 9 && g.getHours() < 16 && !document.hidden) lan(false); }, 5 * 6e4);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && (trang ? TH_DEM : true)) lan(false); });
  }

  // 3) Nút trên menu (dac-ta/menu.md): Tín hiệu (admin) đứng trước nhóm Học; nút Đăng nhập hoặc khung Tài khoản ở cuối
  function gan_menu(tt) {
    var nav = document.querySelector('nav.nav'); if (!nav) return;
    var admin = tt && tt.role === 'admin', o = function (re) { return re.test(location.pathname); };
    if (admin && !nav.querySelector('[data-tin-hieu]')) {
      var a = document.createElement('a'); a.href = 'tin-hieu.html'; a.textContent = 'Tín hiệu'; a.setAttribute('data-tin-hieu', '');
      if (o(/tin-hieu\.html$/)) { a.style.color = '#D71920'; a.style.fontWeight = '700'; a.setAttribute('aria-current', 'page'); }
      nav.insertBefore(a, nav.querySelector('.nav-dd[data-nhom="hoc"]'));
    }
    // Tự thiết kế phương pháp (phuong-phap.html): chỉ admin, nằm trong nhóm Công cụ (Hưng 17/12/2026).
    // Từ 17/12/2026 (dac-ta/watchlist-gop-ngan.md) trang tĩnh không còn nhóm Công cụ (mục Danh mục theo dõi gộp vào ngăn Watchlist):
    // admin thì tạo nhóm tại đây, đứng sau Phân tích (trước Tín hiệu); site.js bắt sự kiện chung cho mọi .nav-dd nên mở/đóng như nhóm khác.
    var cc = nav.querySelector('.nav-dd[data-nhom="cc"] .nav-dd-menu');
    if (admin && !cc) {
      var g = document.createElement('div'); g.className = 'nav-dd'; g.setAttribute('data-nhom', 'cc');
      g.innerHTML = '<button type="button" class="nav-dd-btn" aria-expanded="false">Công cụ <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="nav-dd-menu"></div>';
      var pt = nav.querySelector('.nav-dd[data-nhom="pt"]');
      nav.insertBefore(g, pt ? pt.nextSibling : nav.querySelector('[data-tin-hieu]') || nav.querySelector('.nav-dd[data-nhom="hoc"]'));
      cc = g.querySelector('.nav-dd-menu');
    }
    if (admin && cc && !cc.querySelector('[data-pp]')) {
      var p = document.createElement('a'); p.href = 'phuong-phap.html'; p.textContent = 'Tự thiết kế phương pháp'; p.setAttribute('data-pp', '');
      if (o(/phuong-phap\.html$/)) { p.setAttribute('aria-current', 'page'); var nb = cc.parentNode.querySelector('.nav-dd-btn'); if (nb) nb.classList.add('is-active'); }
      cc.appendChild(p);
    }
    // Tổng kết phiên (tong-ket-phien.html): xuất hình A4 gửi khách, chỉ admin, trong nhóm Công cụ (Hưng 24/12/2026, dac-ta/tong-ket-phien-a4.md).
    if (admin && cc && !cc.querySelector('[data-tkp]')) {
      var tk = document.createElement('a'); tk.href = 'tong-ket-phien.html'; tk.textContent = 'Tổng kết phiên'; tk.setAttribute('data-tkp', '');
      if (o(/tong-ket-phien\.html$/)) { tk.setAttribute('aria-current', 'page'); var nt = cc.parentNode.querySelector('.nav-dd-btn'); if (nt) nt.classList.add('is-active'); }
      cc.appendChild(tk);
    }
    // Đọc xu hướng (doc-xu-huong.html): danh sách mã cần xem và biểu đồ có nhãn, chỉ admin, trong nhóm Công cụ (Hưng 30/12/2026).
    if (admin && cc && !cc.querySelector('[data-dxh]')) {
      var dx = document.createElement('a'); dx.href = 'doc-xu-huong.html'; dx.textContent = 'Đọc xu hướng'; dx.setAttribute('data-dxh', '');
      if (o(/doc-xu-huong\.html$/)) { dx.setAttribute('aria-current', 'page'); var nx = cc.parentNode.querySelector('.nav-dd-btn'); if (nx) nx.classList.add('is-active'); }
      cc.insertBefore(dx, cc.firstChild);
    }
    // Slide đào tạo Kỹ năng giao tiếp (slide-giao-tiep.html): chỉ admin, cuối nhóm Học (Hưng 24/12/2026).
    var hoc = nav.querySelector('.nav-dd[data-nhom="hoc"] .nav-dd-menu');
    if (admin && hoc && !hoc.querySelector('[data-slide]')) {
      var sl = document.createElement('a'); sl.href = 'slide-giao-tiep.html'; sl.textContent = 'Kỹ năng giao tiếp'; sl.setAttribute('data-slide', '');
      if (o(/slide-giao-tiep\.html$/)) sl.setAttribute('aria-current', 'page');
      hoc.appendChild(sl);
    }
    if (!tt) {
      var b = document.createElement('a'); b.className = 'nut-dang-nhap'; b.textContent = 'Đăng nhập';
      b.href = 'dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html');
      nav.appendChild(b); return;
    }
    var d = document.createElement('div'); d.className = 'nav-dd nav-tk'; d.setAttribute('data-nhom', 'tk');
    var e = String(tt.u.email || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    d.innerHTML = '<button type="button" class="nav-dd-btn' + (o(/thanh-vien\.html$/) ? ' is-active' : '') + '" aria-expanded="false" title="' + e + '">Tài khoản ' +
      '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<div class="nav-dd-menu"><span class="nav-tk-email">' + e + '</span>' +
      (admin ? '<a href="thanh-vien.html"' + (o(/thanh-vien\.html$/) ? ' aria-current="page"' : '') + '>Thành viên</a>' : '') +
      '<button type="button" data-dang-xuat>Đăng xuất</button></div>';
    d.querySelector('[data-dang-xuat]').addEventListener('click', function (ev) { ev.preventDefault(); dangXuat(); });
    nav.appendChild(d);
  }

  // 4) Mở khóa nội dung trang mã
  function chayGiaMoi() {
    var g = document.querySelector('script[data-giamoi-cho]'); if (!g) return;
    var s = document.createElement('script'); s.src = 'assets/giamoi.js'; s.setAttribute('data-sym', g.getAttribute('data-sym') || '');
    if (g.getAttribute('data-base')) s.setAttribute('data-base', g.getAttribute('data-base'));
    g.parentNode.insertBefore(s, g.nextSibling); g.remove();
  }
  function moKhoa(tt) {
    var khoa = document.querySelectorAll('[data-khoa]'); if (!khoa.length) { chayGiaMoi(); return; }
    var ma = document.body.getAttribute('data-ma');
    // gon: thẻ khóa thứ 2 trở đi thu gọn một dòng (chỉ thẻ đầu có nút), luồng 4 – 10/12/2026
    var KHOA_IC = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="4" y="10" width="16" height="11" rx="2.5" fill="currentColor"/></svg>';
    // Trang mã: mỗi tab một thẻ mời [data-khoa-moi] (đợt 3 giao diện 2027), ô giữ chỗ [data-khoa] ở đó ẩn bằng CSS (build/tab_ma.py)
    var moi = document.querySelectorAll('[data-khoa-moi]');
    function thongBao(txt, nut, gon, chuMoi) {
      moi.forEach(function (m) { m.querySelector('.tm-moi-nut').innerHTML = (chuMoi ? '<p>' + chuMoi + '</p>' : '') + (nut || '').replace('>Đăng nhập<', '>Đăng nhập để xem<'); });
      khoa.forEach(function (k, i) {
        var m = k.querySelector('.khoa-msg'); if (!m) return;
        if (gon && i > 0) { k.classList.add('khoa-gon'); m.innerHTML = '<span class="khoa-gon-chu">' + KHOA_IC + '<span>' + gon + '</span></span>'; }
        else m.innerHTML = txt + (nut || '');
      });
    }
    var dn = 'dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop());
    // Sơ đồ hoạt động khối 1 (dac-ta/so-do-kinh-doanh.md): ô [data-khoa-sd] trong cửa sổ; thân sơ đồ là khóa "sd" của noi_dung_ma.
    var sd = document.querySelector('[data-khoa-sd]');
    if (sd && tt && tt.role !== 'thanh_vien' && tt.role !== 'admin') sd.innerHTML = '<p>Mở khi tài khoản được duyệt.</p><a class="khoa-btn" href="https://zalo.me/0775591708">Nhắn Zalo</a>';
    if (!tt) { thongBao('<b>Nội dung dành cho thành viên</b><span>Đăng nhập để xem kết quả kinh doanh, luận điểm, rủi ro, định giá và so sánh ngành.</span>', '<a class="khoa-btn" href="' + dn + '">Đăng nhập</a>', 'Dành cho thành viên. <a href="' + dn + '">Đăng nhập để xem</a>'); chayGiaMoi(); return; }
    if (tt.role !== 'thanh_vien' && tt.role !== 'admin') { thongBao('<b>Tài khoản đang chờ duyệt</b><span>Nhắn Zalo 0775 591 708 để Hưng hỗ trợ mở tài khoản chứng khoán và duyệt quyền xem.</span>', '<a class="khoa-btn" href="https://zalo.me/0775591708">Nhắn Zalo</a>', 'Mở khi tài khoản được duyệt.', 'Mở khi tài khoản được duyệt.'); chayGiaMoi(); return; }
    api('/rest/v1/noi_dung_ma?select=noi_dung&ma=eq.' + encodeURIComponent(ma), {}, tt.p.access_token).then(function (rows) {
      var nd = rows && rows[0] && rows[0].noi_dung;
      if (!nd) { thongBao('<b>Chưa có nội dung chi tiết cho mã này</b>', '', '', 'Chưa có nội dung chi tiết cho mã này.'); chayGiaMoi(); return; }
      khoa.forEach(function (k) { var html = nd[k.getAttribute('data-khoa')]; if (html != null) k.outerHTML = html; });
      moi.forEach(function (m) { m.remove(); });
      if (sd && nd.sd) sd.outerHTML = nd.sd;
      chayGiaMoi();
    }).catch(function () {
      khoa.forEach(function (k) { if (k.isConnected && !k.closest('.tm-pane:has([data-khoa-moi])')) k.classList.add('khoa-loi'); });   // tab không có thẻ mời: hiện lại ô giữ chỗ để báo lỗi
      thongBao('<b>Không tải được nội dung</b><span>Thử tải lại trang.</span>', '', '', 'Không tải được nội dung. Thử tải lại trang.'); chayGiaMoi(); });
  }

  // 4b) Trang ngành: cột Giá mục tiêu CTCK (chỉ thành viên). Số ở noi_dung_ma dòng '_NGANH' (gmt: {mã: [trung vị, số CTCK]}).
  function nganhGmt(tt) {
    var o = document.querySelectorAll('[data-gmt]'); if (!o.length) return;
    var mo = document.querySelectorAll('[data-gmt-mo] a');
    mo.forEach(function (a) { a.href = 'dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop()); });
    if (!tt || (tt.role !== 'thanh_vien' && tt.role !== 'admin')) return;
    function f0(v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
    function pct(x) { return (x >= 0 ? '+' : '−') + Math.abs(Math.round(x * 100)) + '%'; }
    function gia(ma) {
      return fetch('assets/data/' + ma.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { return d && d.bars && d.bars.length ? d.bars[d.bars.length - 1] : null; }).catch(function () { return null; });
    }
    window.ITCC_GMT.then(function (g) {
      if (!g) return;
      document.querySelectorAll('[data-gmt-mo]').forEach(function (e) { e.remove(); });
      document.querySelectorAll('table.tbl').forEach(function (tb) {
        var cells = tb.querySelectorAll('[data-gmt]'); if (!cells.length) return;
        var ups = [], ngay = null, jobs = [];
        cells.forEach(function (td) {
          var ma = td.getAttribute('data-gmt'), x = g[ma], up = tb.querySelector('[data-gmt-up="' + ma + '"]');
          if (!x) { td.textContent = '—'; if (up) up.textContent = '—'; return; }
          td.innerHTML = f0(x[0]) + ' <span style="color:var(--chu-phu,#555555);font-weight:400">(' + x[1] + ')</span>';
          if (!up) return;
          up.textContent = '…';
          jobs.push(gia(ma).then(function (b) {
            if (!b) { up.textContent = '—'; return; }
            var u = x[0] / b[4] - 1; ups.push(u); if (!ngay || b[0] > ngay) ngay = b[0];
            up.textContent = pct(u); up.style.color = u > 0 ? '#0B7A35' : '#A50F15'; up.style.fontWeight = '600';
          }));
        });
        Promise.all(jobs).then(function () {
          var tv = tb.querySelector('[data-gmt-tv]'); if (!tv) return;
          if (!ups.length) { tv.textContent = '—'; return; }
          ups.sort(function (a, b) { return a - b; }); var n = ups.length, m = n % 2 ? ups[(n - 1) / 2] : (ups[n / 2 - 1] + ups[n / 2]) / 2;
          tv.textContent = pct(m);
          var th = tb.querySelectorAll('thead th'); th.forEach(function (h) { if (h.textContent === 'So với giá' && ngay) h.textContent = 'So với giá ' + ngay.slice(8, 10) + '/' + ngay.slice(5, 7); });
        });
      });
    }).catch(function () {});
  }

  // 5) Trang đăng nhập: email + mật khẩu; chỉ email đã được duyệt mới tạo được tài khoản
  function trangDangNhap(tt) {
    var box = document.getElementById('dang-nhap'); if (!box) return;
    var ve = (new URLSearchParams(location.search).get('ve') || 'index.html').replace(/[^\w.\-]/g, '');
    var ZALO = '<a href="https://zalo.me/0775591708">Zalo 0775 591 708</a>';
    var dau = '<p class="eyebrow">KHU THÀNH VIÊN</p>';
    function o(id, nhan, type, ac) { return '<label for="' + id + '" style="font-size:14px;font-weight:600">' + nhan + '</label><input id="' + id + '" name="' + id + '" type="' + type + '" required autocomplete="' + ac + '"' + (type === 'password' ? ' minlength="8"' : '') + '>'; }
    function nut(t) { return '<button type="submit" class="btn btn-red">' + t + '</button>'; }
    function tab(cur) {
      var t = [['dn', 'Đăng nhập'], ['tk', 'Đăng ký']];
      return '<div class="dn-tab" role="tablist">' + t.map(function (x) { return '<button type="button" role="tab" aria-selected="' + (x[0] === cur) + '" data-tab="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    }
    function ve_lai(cur, thongbao, mau) {
      var h = dau;
      if (cur === 'mk') {
        h += '<h1 style="margin:0;font-size:28px;font-weight:800">Đặt mật khẩu mới</h1><form>' + o('mk', 'Mật khẩu mới (ít nhất 8 ký tự)', 'password', 'new-password') + o('mk2', 'Nhập lại mật khẩu', 'password', 'new-password') + nut('Lưu mật khẩu') + '</form>';
      } else {
        h += '<h1 class="dn-h1">Xem đầy đủ hồ sơ cổ phiếu</h1>';
        h += tab(cur);
        if (cur === 'dn') h += '<form>' + o('email', 'Email', 'email', 'email') + o('mk', 'Mật khẩu', 'password', 'current-password') + nut('Đăng nhập') + '</form><button type="button" class="dn-quen" data-tab="qm">Quên mật khẩu?</button>';
        if (cur === 'tk') h += '<p style="margin:0;font-size:14px;line-height:1.6;color:#333">Tài khoản mới cần được duyệt trước khi xem nội dung chi tiết. Hưng sẽ liên hệ qua số điện thoại bạn để lại để hỗ trợ mở tài khoản chứng khoán và duyệt quyền xem.</p><form>' + o('ho_ten', 'Họ và tên', 'text', 'name') + o('sdt', 'Số điện thoại (Zalo)', 'tel', 'tel') + o('email', 'Email', 'email', 'email') + o('mk', 'Mật khẩu (ít nhất 8 ký tự)', 'password', 'new-password') + o('mk2', 'Nhập lại mật khẩu', 'password', 'new-password') + nut('Tạo tài khoản') + '</form>';
        if (cur === 'qm') h += '<p style="margin:0;font-size:14px;line-height:1.6;color:#333">Nhập email, hệ thống gửi link để đặt mật khẩu mới.</p><form>' + o('email', 'Email', 'email', 'email') + nut('Gửi link đặt mật khẩu') + '</form><button type="button" class="dn-quen" data-tab="dn">← Quay lại đăng nhập</button>';
      }
      h += '<p class="dn-msg" role="status"' + (mau ? ' style="color:' + mau + '"' : '') + '>' + (thongbao || '') + '</p>';
      box.innerHTML = h;
      box.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { ve_lai(b.getAttribute('data-tab')); }); });
      var f = box.querySelector('form'); if (!f) return;
      var msg = box.querySelector('.dn-msg');
      function loi(t) { msg.style.color = '#A50F15'; msg.innerHTML = t; f.querySelector('button').disabled = false; }
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var b = f.querySelector('button'); b.disabled = true; msg.style.color = ''; msg.textContent = 'Đang xử lý…';
        var email = f.email ? f.email.value.trim().toLowerCase() : '', mk = f.mk ? f.mk.value : '';
        if (f.mk2 && f.mk2.value !== mk) return loi('Hai mật khẩu không khớp.');
        if (cur === 'dn') {
          api('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email, password: mk }) })
            .then(function (j) { luu({ access_token: j.access_token, refresh_token: j.refresh_token, het_han: Date.now() / 1000 + j.expires_in }); location.href = ve; })
            .catch(function (er) { loi(/confirm/i.test(JSON.stringify(er)) ? 'Email chưa được xác nhận. Kiểm tra hộp thư.' : 'Sai email hoặc mật khẩu. Chưa có tài khoản? Chọn "Đăng ký".'); });
        } else if (cur === 'tk') {
          var sdt = (f.sdt.value || '').replace(/[\s.\-]/g, ''), ten = (f.ho_ten.value || '').trim();
          if (!/^(\+?84|0)\d{9,10}$/.test(sdt)) return loi('Số điện thoại chưa đúng (ví dụ 0912345678).');
          api('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: email, password: mk, data: { ho_ten: ten, sdt: sdt } }) })
            .then(function (j) {
              if (j && j.access_token) {
                luu({ access_token: j.access_token, refresh_token: j.refresh_token, het_han: Date.now() / 1000 + j.expires_in });
                return api('/rest/v1/members?select=role&user_id=eq.' + j.user.id, {}, j.access_token).then(function (r) {
                  if (r && r[0] && (r[0].role === 'thanh_vien' || r[0].role === 'admin')) { location.href = ve; return; }
                  box.innerHTML = dau + '<h1 style="margin:0;font-size:26px;font-weight:800">Đã tạo tài khoản</h1><p style="margin:0;font-size:15px;line-height:1.7;color:#333">Tài khoản của bạn đang <b>chờ duyệt</b>. Hưng sẽ liên hệ số <b>' + sdt + '</b> để hỗ trợ mở tài khoản chứng khoán và duyệt quyền xem nội dung chi tiết. Muốn nhanh hơn, nhắn ' + ZALO + '.</p><p class="dn-loi-ich">Được duyệt rồi thì tải lại trang mã là thấy đủ nội dung, không cần đăng nhập lại. Trong lúc chờ, phần công khai (giá, biểu đồ, <a href="co-phieu.html">bảng lọc mã</a>) vẫn xem được.</p><a class="btn btn-red" href="' + ve + '">Tiếp tục xem trang</a>';
                });
              }
              else if (j && j.user && j.user.identities && j.user.identities.length === 0) loi('Email này đã có tài khoản. Hãy đăng nhập, hoặc chọn "Quên mật khẩu" để đặt mật khẩu.');
              else { msg.style.color = '#08602A'; msg.textContent = 'Đã tạo tài khoản. Mở email xác nhận rồi quay lại đăng nhập.'; }
            })
            .catch(function (er) {
              var t = JSON.stringify(er || {});
              if (/already|registered|exists/i.test(t)) loi('Email này đã có tài khoản. Hãy đăng nhập, hoặc chọn "Quên mật khẩu" để đặt mật khẩu.');
              else if (/Database error|EMAIL_CHUA_DUYET|unexpected_failure/i.test(t)) loi('Email này chưa được duyệt. Nhắn ' + ZALO + ' để được thêm vào danh sách.');
              else if (/password/i.test(t)) loi('Mật khẩu chưa đủ mạnh (ít nhất 8 ký tự).');
              else loi('Chưa tạo được tài khoản. Thử lại sau ít phút.');
            });
        } else if (cur === 'qm') {
          api('/auth/v1/recover?redirect_to=' + encodeURIComponent(BASE + 'dang-nhap.html'), { method: 'POST', body: JSON.stringify({ email: email }) })
            .then(function () { msg.style.color = '#08602A'; msg.innerHTML = 'Nếu email có tài khoản, link đặt mật khẩu đã được gửi tới <b>' + email + '</b> (xem cả mục Spam).'; })
            .catch(function () { loi('Chưa gửi được. Thử lại sau ít phút.'); });
        } else if (cur === 'mk') {
          phien().then(function (p) {
            if (!p) return loi('Link đã hết hạn. Chọn "Quên mật khẩu" để gửi link mới.');
            return api('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: mk }) }, p.access_token)
              .then(function () { msg.style.color = '#08602A'; msg.innerHTML = 'Đã lưu mật khẩu. <a href="index.html">Về trang chủ</a>'; f.remove(); })
              .catch(function () { loi('Chưa lưu được. Mật khẩu cần ít nhất 8 ký tự.'); });
          });
        }
      });
    }
    if (LOAI_LINK === 'recovery' && tt) return ve_lai('mk');
    // Đã đăng nhập: trang này thành trang tài khoản, nói rõ trạng thái và bước tiếp theo (luồng 4 – 10/12/2026)
    if (tt) {
      var tv = tt.role === 'thanh_vien' || tt.role === 'admin', bi_khoa = tt.role === 'khoa';
      var h = dau + '<h1 class="dn-h1">' + (tv ? 'Bạn là thành viên' : bi_khoa ? 'Tài khoản đang tạm khóa' : 'Tài khoản đang chờ duyệt') + '</h1>';
      h += '<p class="dn-loi-ich">Đăng nhập bằng <b>' + tt.u.email.replace(/</g, '&lt;') + '</b>.</p>';
      if (tv) h += '<ul class="tk-ds"><li>Hồ sơ đầy đủ mọi trang mã: kết quả kinh doanh, luận điểm, rủi ro, định giá, so sánh ngành.</li><li>Giá mục tiêu CTCK trong hồ sơ mã và bảng trang ngành.</li><li>Giá trong phiên cập nhật 5 phút/lần trên trang chủ và biểu đồ.</li><li>Lưu mã vào <a href="watchlist.html">Watchlist</a> (ngôi sao ở mép phải trang) kèm ghi chú riêng, lọc lại ở trang <a href="co-phieu.html">Cổ phiếu</a>.</li></ul><a class="btn btn-red" href="' + ve + '">Tiếp tục</a>';
      else if (bi_khoa) h += '<p class="dn-loi-ich">Nội dung chi tiết tạm thời không mở cho tài khoản này. Nhắn ' + ZALO + ' nếu cần hỗ trợ.</p><a class="btn btn-red" href="https://zalo.me/0775591708">Nhắn Zalo</a>';
      else h += '<ol class="tk-ds"><li><b>Đã nhận đăng ký.</b> Hưng được báo ngay khi bạn tạo tài khoản.</li><li><b>Hưng liên hệ</b> qua số điện thoại bạn để lại để hỗ trợ mở tài khoản chứng khoán.</li><li><b>Được duyệt:</b> tải lại trang mã là thấy đủ 7 khối, không cần đăng nhập lại.</li></ol><p class="dn-loi-ich">Trong lúc chờ, phần công khai vẫn xem được: giá, biểu đồ, <a href="co-phieu.html">bảng lọc mã</a>, <a href="so-sanh.html">So sánh cổ phiếu</a>.</p><a class="btn btn-red" href="https://zalo.me/0775591708">Nhắn Zalo để duyệt nhanh</a><a class="tk-phu" href="' + ve + '">Tiếp tục xem trang →</a>';
      box.innerHTML = h; return;
    }
    ve_lai('dn', LOI, LOI ? '#A50F15' : '');
  }

  // 6) Trang Tín hiệu (admin): mã ở assets/tin-hieu.js, kiểu dáng assets/tin-hieu.css (tin-hieu.html nạp), chỉ nạp khi mở đúng trang.
  // Mua trong phiên từ 14:00 chỉ áp các phương pháp này; MR, R2 (Hưng 10/12/2026) giữ luật cũ: tin trong phiên luôn tạm tính, xác nhận khi đóng cửa
  var XN_PP = ['BOT', 'GCMA', 'SW', 'TANG', 'ST', 'GX', 'SEPA', 'EMA'];
  function laXN(pp, gio) { return XN_PP.indexOf(pp) >= 0 && String(gio || '') >= '14:00'; }
  var PP_AN = []; window.ITCC_PP_AN = PP_AN;   // phương pháp ẩn tạm (dữ liệu cũ vẫn đọc). 11/12/2026: EMA tách lại thành phương pháp riêng (Hưng), bỏ ẩn
  window.ITCC_AUTH = { api: api, esc: esc, phien: phien, laXN: laXN, XN_PP: XN_PP, PP_AN: PP_AN, moi: function () { return TH_MOI; } };
  function trangTinHieu(tt) {
    var box = document.getElementById('tin-hieu'); if (!box) return;
    if (!tt || tt.role !== 'admin') { box.innerHTML = '<p>Trang này chỉ dành cho quản trị viên. <a href="dang-nhap.html?ve=tin-hieu.html">Đăng nhập</a></p>'; return; }
    var sc = document.createElement('script'); sc.src = 'assets/tin-hieu.js?v=8f94929b';
    sc.onload = function () { window.ITCC_TIN_HIEU(tt); };
    sc.onerror = function () { box.innerHTML = '<p>Chưa tải được trang Tín hiệu (mất kết nối?). Tải lại trang để thử lại.</p>'; };
    document.head.appendChild(sc);
  }

  // 7) Trang Thành viên (admin): duyệt, khóa, mở lại, duyệt trước email.
  //    Duyệt = ghi vào danh_sach_duyet (trigger dong_bo_quyen tự đổi role trong members).
  //    Khóa  = xóa khỏi danh_sach_duyet (trigger đặt role 'khoa') và đặt role 'khoa' cho người chưa từng được duyệt.
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ngayVN(s) { if (!s) return ''; var d = new Date(s); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function trangThanhVien(tt) {
    var box = document.getElementById('thanh-vien'); if (!box) return;
    if (!tt || tt.role !== 'admin') { box.innerHTML = '<p>Trang này chỉ dành cho quản trị viên. <a href="dang-nhap.html?ve=thanh-vien.html">Đăng nhập</a></p>'; return; }
    var t = tt.p.access_token;
    var NHAN = { cho_duyet: '<span class="tag mid">Chờ duyệt</span>', thanh_vien: '<span class="tag pos">Thành viên</span>', admin: '<span class="tag pos">Quản trị</span>', khoa: '<span class="tag neg">Đã khóa</span>' };
    function upsertDuyet(email, ten) {
      return api('/rest/v1/danh_sach_duyet?on_conflict=email', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ email: email, ho_ten: ten || null, vai_tro: 'thanh_vien' }) }, t);
    }
    function khoa(email) {
      var e = encodeURIComponent(email);
      return api('/rest/v1/danh_sach_duyet?email=eq.' + e, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, t)
        .then(function () { return api('/rest/v1/members?email=eq.' + e + '&role=neq.admin', { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ role: 'khoa' }) }, t); });
    }
    function lienHe(m) {
      if (!m.sdt) return '';
      var so = String(m.sdt).replace(/\D/g, '').replace(/^84/, '0');
      return '<a href="tel:' + esc(so) + '">' + esc(m.sdt) + '</a> · <a href="https://zalo.me/' + esc(so) + '" target="_blank" rel="noopener">Zalo</a>';
    }
    function bang(ds, nut) {
      if (!ds.length) return '<p class="sub">Không có ai.</p>';
      return '<div class="tv-ds">' + ds.map(function (m) {
        return '<div class="tv-the"><div class="tv-dau"><b>' + (esc(m.ho_ten) || '(chưa ghi tên)') + '</b>' + (NHAN[m.role] || esc(m.role)) + '</div>' +
          '<div class="tv-phu">' + esc(m.email) + (m.sdt ? ' · ' + lienHe(m) : '') + (m.created_at ? ' · đăng ký ' + ngayVN(m.created_at) : '') + '</div>' +
          '<div class="tv-nuts">' + nut(m) + '</div></div>';
      }).join('') + '</div>';
    }
    function nutTV(kieu, m, chu) { return '<button type="button" class="tv-nut tv-' + kieu + '" data-viec="' + kieu + '" data-email="' + esc(m.email) + '" data-ten="' + esc(m.ho_ten || '') + '">' + chu + '</button>'; }
    function tai(thongbao) {
      Promise.all([
        api('/rest/v1/members?select=email,ho_ten,sdt,role,created_at,duyet_luc&order=created_at.desc', {}, t),
        api('/rest/v1/danh_sach_duyet?select=email,ho_ten,vai_tro,them_luc&order=them_luc.desc', {}, t)
      ]).then(function (r) {
        var mem = r[0] || [], dsd = r[1] || [];
        var coTK = {}; mem.forEach(function (m) { coTK[m.email] = 1; });
        var cho = mem.filter(function (m) { return m.role === 'cho_duyet'; });
        var tv = mem.filter(function (m) { return m.role === 'thanh_vien' || m.role === 'admin'; });
        var bk = mem.filter(function (m) { return m.role === 'khoa'; });
        var truoc = dsd.filter(function (d) { return !coTK[d.email]; });
        var h = '<p class="tv-msg" role="status">' + (thongbao || '') + '</p>';
        h += '<div class="tv-so"><span><b>' + cho.length + '</b> chờ duyệt</span><span><b>' + tv.length + '</b> thành viên</span><span><b>' + bk.length + '</b> đã khóa</span><span><b>' + truoc.length + '</b> email duyệt trước</span></div>';
        h += '<h2 class="h2" style="font-size:24px;margin-top:12px">Chờ duyệt</h2>' + bang(cho, function (m) { return nutTV('duyet', m, 'Duyệt') + ' ' + nutTV('khoa', m, 'Từ chối'); });
        h += '<h2 class="h2" style="font-size:24px;margin-top:28px">Thành viên</h2>' + bang(tv, function (m) { return m.role === 'admin' ? '' : nutTV('khoa', m, 'Khóa'); });
        if (bk.length) h += '<h2 class="h2" style="font-size:24px;margin-top:28px">Đã khóa</h2>' + bang(bk, function (m) { return nutTV('duyet', m, 'Mở lại'); });
        h += '<h2 class="h2" style="font-size:24px;margin-top:28px">Duyệt trước email</h2><p class="sub">Khách đăng ký bằng email này sẽ được xem ngay, không phải chờ duyệt.</p>' +
          '<form class="tv-form"><input name="email" type="email" required placeholder="email@khach.com" aria-label="Email"><input name="ten" type="text" placeholder="Họ tên (không bắt buộc)" aria-label="Họ tên"><button type="submit" class="btn btn-red">Thêm</button></form>';
        if (truoc.length) h += '<div class="tv-ds">' + truoc.map(function (d) {
          return '<div class="tv-the"><div class="tv-dau"><b>' + esc(d.email) + '</b></div><div class="tv-phu">' + (d.ho_ten ? esc(d.ho_ten) + ' · ' : '') + 'thêm ' + ngayVN(d.them_luc) + ' · chưa tạo tài khoản</div><div class="tv-nuts">' + (d.vai_tro === 'admin' ? '' : nutTV('xoa', d, 'Bỏ')) + '</div></div>';
        }).join('') + '</div>';
        box.innerHTML = h;
        var msg = box.querySelector('.tv-msg');
        box.querySelectorAll('[data-viec]').forEach(function (b) {
          b.addEventListener('click', function () {
            var viec = b.getAttribute('data-viec'), email = b.getAttribute('data-email'), ten = b.getAttribute('data-ten');
            if ((viec === 'khoa' || viec === 'xoa') && !confirm((viec === 'xoa' ? 'Bỏ ' : 'Khóa ') + email + '?')) return;
            b.disabled = true; msg.style.color = ''; msg.textContent = 'Đang lưu…';
            var p = viec === 'duyet' ? upsertDuyet(email, ten) : khoa(email);
            p.then(function () { tai('Đã ' + (viec === 'duyet' ? 'duyệt ' : viec === 'xoa' ? 'bỏ ' : 'khóa ') + email + '.'); })
              .catch(function () { b.disabled = false; msg.style.color = '#A50F15'; msg.textContent = 'Chưa lưu được. Thử lại.'; });
          });
        });
        var f = box.querySelector('.tv-form');
        f.addEventListener('submit', function (e) {
          e.preventDefault(); var email = f.email.value.trim().toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.style.color = '#A50F15'; msg.textContent = 'Email chưa đúng.'; return; }
          f.querySelector('button').disabled = true;
          upsertDuyet(email, f.ten.value.trim()).then(function () { tai('Đã thêm ' + email + ' vào danh sách duyệt.'); })
            .catch(function () { f.querySelector('button').disabled = false; msg.style.color = '#A50F15'; msg.textContent = 'Chưa thêm được. Thử lại.'; });
        });
      }).catch(function () { box.innerHTML = '<p>Không tải được dữ liệu. Thử tải lại trang.</p>'; });
    }
    tai('');
  }

  // 8) Danh mục theo dõi (bảng theo_doi, mỗi tài khoản chỉ thấy của mình).
  //    window.ITCC_THEO_DOI = { dang_nhap, co(ma), bat(ma), ds_id }; phát sự kiện 'itcc-theo-doi' mỗi khi danh mục đổi
  //    để bảng lọc mã (loc-ma.js) cập nhật.
  function theoDoi(tt) {
    var ds = {}, t = tt && tt.p.access_token, dsId = null;   // dsId: danh sách mặc định "Theo dõi" (bảng watchlist, hàm watchlist_mac_dinh)
    function bao(dau) { try { document.dispatchEvent(new CustomEvent('itcc-theo-doi', { detail: { dau: dau === true } })); } catch (e) {} }   // dau: mới tải xong lúc mở trang, danh mục không đổi
    var TD = window.ITCC_THEO_DOI = {
      dang_nhap: !!tt, san_sang: false,
      co: function (ma) { return !!ds[ma]; },
      so: function () { return Object.keys(ds).length; },
      bat: function (ma) {
        if (!tt) { location.href = 'dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html'); return Promise.reject('chua_dang_nhap'); }
        var dang = !!ds[ma];
        var p = dang
          ? api('/rest/v1/theo_doi?ma=eq.' + encodeURIComponent(ma) + '&ds_id=eq.' + dsId, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, t)
          : api('/rest/v1/theo_doi', { method: 'POST', headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' }, body: JSON.stringify(dsId ? { ma: ma, ds_id: dsId } : { ma: ma }) }, t);
        return p.then(function () { if (dang) delete ds[ma]; else ds[ma] = 1; bao(); return !dang; });
      }
    };
    function nap() {
      return api(dsId ? '/rest/v1/theo_doi?select=ma&ds_id=eq.' + dsId : '/rest/v1/rpc/watchlist_mac_dinh', dsId ? {} : { method: 'POST', body: '{}' }, t).then(function (r) {
        if (!dsId) { TD.ds_id = dsId = r; return nap(); }
        ds = {}; (r || []).forEach(function (x) { ds[x.ma] = 1; });
      });
    }
    // thanh bên sửa danh sách "Theo dõi" thì gọi lai() để nút ☆ nhỏ, bảng lọc cập nhật
    TD.lai = function () { return tt ? nap().then(bao) : Promise.resolve(); };
    var xong = tt ? nap().catch(function () {}) : Promise.resolve();
    xong.then(function () { TD.san_sang = true; bao(true); });
    saoNho(TD);
  }
  // 8b) Nút ☆ nhỏ trong trang (thẻ mã ở Biểu đồ & soi mã trang Tín hiệu, Soi mã): window.ITCC_SAO(ma) trả HTML nút data-td;
  //     auth.js lo trạng thái và bấm (dac-ta/watchlist.md). Nút vẽ trước khi danh mục tải xong sẽ được cập nhật khi có sự kiện itcc-theo-doi.
  function saoNho(TD) {
    var st = document.createElement('style');
    st.textContent = '.td-sao{display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:0 10px;border-radius:999px;border:1.5px solid var(--vien,#E5E5E5);background:var(--trang,#FFFFFF);font:inherit;font-size:13px;font-weight:600;color:var(--chu-3,#333333);cursor:pointer;vertical-align:middle;white-space:nowrap}' +
      '.td-sao:hover{border-color:var(--chu,#111111)}.td-sao[aria-pressed="true"]{border-color:var(--vang-dam-2,#9A6700);color:var(--vang-dam,#7A4E0C);background:var(--vang-nen,#FFF8E6)}.td-sao b{font-size:15px;line-height:1;font-weight:400}.td-sao:disabled{opacity:.6;cursor:wait}';
    document.head.appendChild(st);
    function trong(ma) { var on = TD.san_sang && TD.co(ma); return [on, '<b aria-hidden="true">' + (on ? '★' : '☆') + '</b>' + (on ? 'Đang theo dõi' : 'Theo dõi')]; }
    window.ITCC_SAO = function (ma) { var t = trong(ma); return '<button type="button" class="td-sao" data-td="' + ma + '" aria-pressed="' + t[0] + '" title="' + (t[0] ? 'Bỏ ' + ma + ' khỏi' : 'Thêm ' + ma + ' vào') + ' danh mục theo dõi">' + t[1] + '</button>'; };
    function capNhat() { [].forEach.call(document.querySelectorAll('[data-td]'), function (b) { var ma = b.getAttribute('data-td'), t = trong(ma); b.setAttribute('aria-pressed', t[0]); b.innerHTML = t[1]; b.title = (t[0] ? 'Bỏ ' + ma + ' khỏi' : 'Thêm ' + ma + ' vào') + ' danh mục theo dõi'; }); }
    document.addEventListener('itcc-theo-doi', capNhat);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-td]'); if (!b) return;
      e.preventDefault(); e.stopPropagation(); b.disabled = true;
      TD.bat(b.getAttribute('data-td')).catch(function () {}).then(function () { b.disabled = false; capNhat(); });
    }, true);
  }

  // 4c) Quyền xem các khối khóa mức 1 trên trang công khai (dac-ta/khach-thanh-vien.md): {tv: thành viên/admin, dn: đã đăng nhập}.
  //     Ghi gợi ý itcc_tv để lần tải sau thành viên không bị nháy ô khóa. Tài khoản chưa duyệt xem như khách.
  var TT = phien().then(thongTin);
  window.ITCC_VAI = TT.then(function (tt) { return tt ? tt.role : null; });   // thanh-ben.js dùng
  window.ITCC_QUYEN = TT.then(function (tt) {
    var q = { tv: !!tt && (tt.role === 'thanh_vien' || tt.role === 'admin'), dn: !!tt };
    try { localStorage.setItem('itcc_tv', q.tv ? '1' : '0'); } catch (e) {}
    return q;
  }, function () { return { tv: false, dn: false }; });
  // 4d) Giá mục tiêu CTCK trung vị theo mã (dòng _NGANH của noi_dung_ma: {MÃ: [giá, số CTCK]}), chỉ thành viên/admin; khách nhận null.
  //     Trang ngành (nganhGmt) và trang So sánh (so-sanh.js) dùng chung, tải một lần.
  // Chỉ hỏi ở trang có dùng (trước đây mọi trang đều tải).
  window.ITCC_GMT = !document.querySelector('[data-gmt],script[src*="so-sanh.js"]') ? Promise.resolve(null) : TT.then(function (tt) {
    if (!tt || (tt.role !== 'thanh_vien' && tt.role !== 'admin')) return null;
    return api('/rest/v1/noi_dung_ma?select=noi_dung&ma=eq._NGANH', {}, tt.p.access_token).then(function (rows) {
      return (rows && rows[0] && rows[0].noi_dung && rows[0].noi_dung.gmt) || {};
    });
  }).catch(function () { return null; });

  TT.then(function (tt) {
    if (LOI && !tt && !document.getElementById('dang-nhap')) { location.href = 'dang-nhap.html#error_description=' + encodeURIComponent(LOI); return; }
    gan_menu(tt); thMoi(tt); moKhoa(tt); nganhGmt(tt); trangDangNhap(tt); trangTinHieu(tt); trangThanhVien(tt); theoDoi(tt);
  });
})();
