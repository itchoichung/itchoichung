/* itchoichung — đăng nhập Supabase (không dùng thư viện), mở khóa nội dung thành viên, trang Tín hiệu cho admin. */
(function () {
  var URL_SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co';
  var KEY = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc'; // khóa công khai; dữ liệu được bảo vệ bằng phân quyền trong Supabase
  var LS = 'itcc_phien';
  var BASE = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');

  function luu(p) { try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) {} }
  function doc() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }
  function xoa() { try { localStorage.removeItem(LS); } catch (e) {} }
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
  function thongTin(p) {
    if (!p) return Promise.resolve(null);
    return api('/auth/v1/user', {}, p.access_token).then(function (u) {
      return api('/rest/v1/members?select=role,email&user_id=eq.' + u.id, {}, p.access_token)
        .then(function (rows) { return { p: p, u: u, role: (rows && rows[0] && rows[0].role) || 'cho_duyet' }; });
    }).catch(function () { return null; });
  }

  function dangXuat() {
    var p = doc(); xoa();
    var done = function () { location.href = BASE + 'index.html'; };
    if (p) api('/auth/v1/logout', { method: 'POST' }, p.access_token).then(done, done); else done();
  }

  // 3) Nút trên menu
  function gan_menu(tt) {
    var nav = document.querySelector('nav.nav'); if (!nav) return;
    if (tt && tt.role === 'admin' && !nav.querySelector('[data-tin-hieu]')) {
      var a = document.createElement('a'); a.href = 'tin-hieu.html'; a.textContent = 'Tín hiệu'; a.setAttribute('data-tin-hieu', '');
      if (/tin-hieu\.html$/.test(location.pathname)) { a.style.color = '#D71920'; a.style.fontWeight = '700'; }
      nav.appendChild(a);
      var a2 = document.createElement('a'); a2.href = 'thanh-vien.html'; a2.textContent = 'Thành viên'; a2.setAttribute('data-tin-hieu', '');
      if (/thanh-vien\.html$/.test(location.pathname)) { a2.style.color = '#D71920'; a2.style.fontWeight = '700'; }
      nav.appendChild(a2);
    }
    var b = document.createElement('a');
    if (tt) { b.href = '#'; b.textContent = 'Đăng xuất'; b.title = tt.u.email; b.addEventListener('click', function (e) { e.preventDefault(); dangXuat(); }); }
    else { b.href = 'dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html'); b.textContent = 'Đăng nhập'; }
    b.className = 'nut-dang-nhap'; nav.appendChild(b);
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
    function thongBao(txt, nut, gon) {
      khoa.forEach(function (k, i) {
        var m = k.querySelector('.khoa-msg'); if (!m) return;
        if (gon && i > 0) { k.classList.add('khoa-gon'); m.innerHTML = '<span class="khoa-gon-chu">' + KHOA_IC + '<span>' + gon + '</span></span>'; }
        else m.innerHTML = txt + (nut || '');
      });
    }
    var dn = 'dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop());
    if (!tt) { thongBao('<b>Nội dung dành cho thành viên</b><span>Đăng nhập để xem kết quả kinh doanh, luận điểm, rủi ro, định giá và so sánh ngành.</span>', '<a class="khoa-btn" href="' + dn + '">Đăng nhập</a>', 'Dành cho thành viên. <a href="' + dn + '">Đăng nhập để xem</a>'); chayGiaMoi(); return; }
    if (tt.role !== 'thanh_vien' && tt.role !== 'admin') { thongBao('<b>Tài khoản đang chờ duyệt</b><span>Nhắn Zalo 0775 591 708 để Hưng hỗ trợ mở tài khoản chứng khoán và duyệt quyền xem.</span>', '<a class="khoa-btn" href="https://zalo.me/0775591708">Nhắn Zalo</a>', 'Mở khi tài khoản được duyệt.'); chayGiaMoi(); return; }
    api('/rest/v1/noi_dung_ma?select=noi_dung&ma=eq.' + encodeURIComponent(ma), {}, tt.p.access_token).then(function (rows) {
      var nd = rows && rows[0] && rows[0].noi_dung;
      if (!nd) { thongBao('<b>Chưa có nội dung chi tiết cho mã này</b>'); chayGiaMoi(); return; }
      khoa.forEach(function (k) { var html = nd[k.getAttribute('data-khoa')]; if (html != null) k.outerHTML = html; });
      chayGiaMoi();
    }).catch(function () { thongBao('<b>Không tải được nội dung</b><span>Thử tải lại trang.</span>'); chayGiaMoi(); });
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
    api('/rest/v1/noi_dung_ma?select=noi_dung&ma=eq._NGANH', {}, tt.p.access_token).then(function (rows) {
      var g = rows && rows[0] && rows[0].noi_dung && rows[0].noi_dung.gmt; if (!g) return;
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
      var t = [['dn', 'Đăng nhập'], ['tk', 'Đăng ký'], ['qm', 'Quên mật khẩu']];
      return '<div class="dn-tab" role="tablist">' + t.map(function (x) { return '<button type="button" role="tab" aria-selected="' + (x[0] === cur) + '" data-tab="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    }
    function ve_lai(cur, thongbao, mau) {
      var h = dau;
      if (cur === 'mk') {
        h += '<h1 style="margin:0;font-size:28px;font-weight:800">Đặt mật khẩu mới</h1><form>' + o('mk', 'Mật khẩu mới (ít nhất 8 ký tự)', 'password', 'new-password') + o('mk2', 'Nhập lại mật khẩu', 'password', 'new-password') + nut('Lưu mật khẩu') + '</form>';
      } else {
        h += '<h1 class="dn-h1">Xem đầy đủ hồ sơ cổ phiếu</h1><p class="dn-loi-ich">Thành viên đọc được kết quả kinh doanh, luận điểm, rủi ro, định giá, so sánh ngành và giá trong phiên cập nhật 5 phút/lần.</p>';
        h += tab(cur);
        if (cur === 'dn') h += '<form>' + o('email', 'Email', 'email', 'email') + o('mk', 'Mật khẩu', 'password', 'current-password') + nut('Đăng nhập') + '</form>';
        if (cur === 'tk') h += '<p style="margin:0;font-size:14px;line-height:1.6;color:#333">Tài khoản mới cần được duyệt trước khi xem nội dung chi tiết. Hưng sẽ liên hệ qua số điện thoại bạn để lại để hỗ trợ mở tài khoản chứng khoán và duyệt quyền xem.</p><form>' + o('ho_ten', 'Họ và tên', 'text', 'name') + o('sdt', 'Số điện thoại (Zalo)', 'tel', 'tel') + o('email', 'Email', 'email', 'email') + o('mk', 'Mật khẩu (ít nhất 8 ký tự)', 'password', 'new-password') + o('mk2', 'Nhập lại mật khẩu', 'password', 'new-password') + nut('Tạo tài khoản') + '</form>';
        if (cur === 'qm') h += '<p style="margin:0;font-size:14px;line-height:1.6;color:#333">Nhập email, hệ thống gửi link để đặt mật khẩu mới.</p><form>' + o('email', 'Email', 'email', 'email') + nut('Gửi link đặt mật khẩu') + '</form>';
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
                  box.innerHTML = dau + '<h1 style="margin:0;font-size:26px;font-weight:800">Đã tạo tài khoản</h1><p style="margin:0;font-size:15px;line-height:1.7;color:#333">Tài khoản của bạn đang <b>chờ duyệt</b>. Hưng sẽ liên hệ số <b>' + sdt + '</b> để hỗ trợ mở tài khoản chứng khoán và duyệt quyền xem nội dung chi tiết. Muốn nhanh hơn, nhắn ' + ZALO + '.</p><a class="btn btn-red" href="index.html">Về trang chủ</a>';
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
    if (tt) { box.innerHTML = dau + '<p class="dn-ok">Bạn đã đăng nhập bằng <b>' + tt.u.email + '</b>.</p><a class="btn btn-red" href="' + ve + '">Tiếp tục</a>'; return; }
    ve_lai('dn', LOI, LOI ? '#A50F15' : '');
  }

  // 6) Trang Tín hiệu (admin)
  function fmt(x) { return x == null ? '—' : Number(x).toLocaleString('vi-VN'); }
  function pct(x) { return x == null ? '—' : (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(1).replace('.', ',') + '%'; }
  function trangTinHieu(tt) {
    var box = document.getElementById('tin-hieu'); if (!box) return;
    if (!tt || tt.role !== 'admin') { box.innerHTML = '<p>Trang này chỉ dành cho quản trị viên. <a href="dang-nhap.html?ve=tin-hieu.html">Đăng nhập</a></p>'; return; }
    var t = tt.p.access_token;
    Promise.all([
      api('/rest/v1/tin_hieu?select=*&order=ngay.desc,ma.asc&limit=200', {}, t),
      api('/rest/v1/kich_ban?select=ma,phuong_phap,trang_thai,them,cat_loi1,gia,ngay&them->vt=not.is.null', {}, t),
      api('/rest/v1/backtest?select=*', {}, t),
      api('/rest/v1/lenh_dong?select=ma,phuong_phap,ngay_mua,ngay_ban,gia_von,gia_ban,lai,ly_do,so_phien,ty_trong,theo_doi&order=ngay_ban.desc&limit=5000', {}, t)
    ]).then(function (r) {
      var th = r[0], bt = r[2];
      var tag = { MUA: '<span class="tag pos">Mua</span>', BAN: '<span class="tag neg">Bán</span>', THEO_DOI: '<span class="tag mid">Theo dõi</span>' };
      var lop = { UP: 'Uptrend', SIDE2: 'Sideway (tham khảo)' };
      var h = '<h2 class="h2" style="font-size:24px">Biểu đồ tín hiệu &amp; kịch bản giao dịch</h2><div id="kb-box"></div>';
      h += '<h2 class="h2" style="font-size:24px;margin-top:28px">Vị thế đang giữ theo hệ thống</h2><div id="vt-box"></div>';
      h += '<h2 class="h2" style="font-size:24px;margin-top:28px">Tín hiệu gần đây</h2>';
      h += th.length ? '<div style="overflow-x:auto"><table class="rt"><thead><tr><th>Ngày</th><th>Mã</th><th>Tín hiệu</th><th>Lớp</th><th>Xu hướng</th><th class="r">Giá</th><th>Ghi chú</th></tr></thead><tbody>' +
        th.map(function (s) { return '<tr style="cursor:pointer" data-pp="' + (s.lop === 'SIDE2' ? 'SW' : 'BOT') + '"><td>' + ngayVN(s.ngay) + '</td><td><b>' + s.ma + '</b></td><td>' + (tag[s.hanh_dong] || s.hanh_dong) + '</td><td>' + (lop[s.lop] || s.lop) + '</td><td>' + (s.xu_huong || '') + '</td><td class="r">' + fmt(s.gia) + '</td><td>' + (s.ghi_chu || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="sub">Chưa có tín hiệu. Script chạy hằng tối sẽ ghi vào đây.</p>';
      bt.forEach(function (b) {
        var k = b.ket_qua || {};
        h += '<h2 class="h2" style="font-size:24px;margin-top:28px">Backtest: ' + b.ten + '</h2><div style="overflow-x:auto"><table class="rt"><thead><tr><th>Nhóm lệnh</th><th class="r">Số lệnh</th><th class="r">Thắng</th><th class="r">Lãi TB/lệnh</th></tr></thead><tbody>' +
          (k.dong || []).map(function (d) { return '<tr><td>' + d.ten + '</td><td class="r">' + fmt(d.so_lenh) + '</td><td class="r">' + Math.round(d.thang * 100) + '%</td><td class="r">' + pct(d.lai_tb) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (k.ghi_chu ? '<p class="sub" style="margin-top:8px">' + k.ghi_chu + '</p>' : '');
      });
      box.innerHTML = h;
      ViThe.dl = { vt: r[1], lenh: r[3], t: t }; ViThe.ve();
      napJS(['assets/vendor/lightweight-charts-4.1.3.js', 'assets/chi-bao.js', 'assets/kich-ban.js']).then(function () {
        ITCC_KB(document.getElementById('kb-box'), api, t);
        box.addEventListener('click', function (e) {   // bấm mã trong bảng để xem biểu đồ
          var td = e.target.closest('td'); if (!td || td.cellIndex > 1 || !window.ITCC_KB.chonMa) return;
          var b = td.parentNode.querySelector('b'); if (b && td.contains(b)) ITCC_KB.chonMa(b.textContent.trim(), td.parentNode.getAttribute('data-pp'));
        });
      }).catch(function () { document.getElementById('kb-box').innerHTML = '<p class="sub">Không tải được thư viện biểu đồ.</p>'; });
    }).catch(function () { box.innerHTML = '<p>Không tải được dữ liệu. Thử tải lại trang.</p>'; });
  }
  function napJS(ds) {
    return ds.reduce(function (p, src) {
      return p.then(function () {
        if (document.querySelector('script[src="' + src + '"]')) return;
        return new Promise(function (ok, loi) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = loi; document.head.appendChild(sc); });
      });
    }, Promise.resolve());
  }
  // Vị thế đang giữ của mọi phương pháp (kich_ban.them.vt) và lệnh đã đóng (lenh_dong); bộ lọc lưu trên trình duyệt
  var TEN_PP_VT = { BOT: 'BOT 3 lớp', GCMA: 'Giao cắt MA', MR: 'MACD + RSI', SW: 'Sideway', TANG: 'Tăng trưởng' };
  var TEN_TT_VT = { DANG_GIU: 'Đang giữ', MUA_GIA_TANG: 'Mua gia tăng', BAN: 'Bán phiên tới', BAN_SOM: 'Cảnh báo: dưới MA20', BAN_MOT_PHAN: 'Bán một nửa' };
  function ngayVN(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }
  function tenPP(p) { return TEN_PP_VT[p] || p; }
  var ViThe = {
    loc: (function () { try { return JSON.parse(localStorage.getItem('itcc_vithe')) || {}; } catch (e) { return {}; } })(),
    ve: function () {
      var box = document.getElementById('vt-box'); if (!box || !this.dl) return;
      var L = this.loc, pp = L.pp || 'ALL', td = L.td !== false;
      var mo = this.dl.vt.filter(function (r) { return !td || r.them.vt.td; });
      var dong = this.dl.lenh.filter(function (r) { return !td || r.theo_doi; });
      var dsPP = []; mo.concat(dong).forEach(function (r) { if (dsPP.indexOf(r.phuong_phap) < 0) dsPP.push(r.phuong_phap); });
      dsPP.sort(function (a, b) { return ['BOT', 'GCMA', 'MR', 'SW', 'TANG'].indexOf(a) - ['BOT', 'GCMA', 'MR', 'SW', 'TANG'].indexOf(b); });
      var dt = {}; mo.forEach(function (r) { dt[r.ma] = (dt[r.ma] || 0) + 1; });   // đồng thuận: số phương pháp cùng giữ mã
      mo.forEach(function (r) {
        var v = r.them.vt; r._lai = v.lai; r._cat = r.cat_loi1 && r.gia ? r.gia / r.cat_loi1 - 1 : null; r._dt = dt[r.ma];
        r._xl = [r.trang_thai === 'BAN' ? 'Tín hiệu bán: bán ở giá mở cửa phiên tới' : r.trang_thai === 'BAN_SOM' ? 'Giá đóng cửa dưới MA20 (cảnh báo)' : '',
          r._cat != null && r._cat < 0.03 ? 'Cách cắt lỗ ' + pct(r._cat).replace('+', '') : ''].filter(Boolean).join('; ');
      });
      var xem = mo.filter(function (r) { return pp === 'ALL' || r.phuong_phap === pp; })
        .sort(function (a, b) { return b._dt - a._dt || a.ma.localeCompare(b.ma) || a.phuong_phap.localeCompare(b.phuong_phap); });
      var nut = function (k, ten) { return '<button type="button" class="tag ' + (pp === k ? 'pos' : 'mid') + '" data-vtpp="' + k + '" style="cursor:pointer;border:0;margin:0 6px 6px 0">' + ten + '</button>'; };
      var h = '<div style="margin-bottom:8px">' + nut('ALL', 'Tất cả') + dsPP.map(function (k) { return nut(k, tenPP(k)); }).join('') +
        '<label class="sub" style="margin-left:8px;cursor:pointer"><input type="checkbox" id="vt-td"' + (td ? ' checked' : '') + '> Chỉ 99 mã theo dõi</label></div>';
      // Tóm tắt theo phương pháp
      h += '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px">' + dsPP.map(function (k) {
        var a = mo.filter(function (r) { return r.phuong_phap === k; }), lai = a.map(function (r) { return r._lai; });
        var tb = lai.length ? lai.reduce(function (x, y) { return x + y; }, 0) / lai.length : null;
        return '<div style="border:1px solid #E5E5E5;border-radius:8px;padding:8px 12px;min-width:170px"><b>' + tenPP(k) + '</b><div class="sub">' + a.length + ' vị thế · lãi/lỗ TB <span class="vt-tb" data-pp="' + k + '">' + pct(tb) + '</span><br>đang lãi ' + lai.filter(function (x) { return x > 0; }).length + '/' + a.length + '</div></div>';
      }).join('') + '</div>';
      // Cần xử lý hôm nay
      var xl = xem.filter(function (r) { return r._xl; });
      h += '<h3 style="font-size:18px;margin:14px 0 6px">Cần xử lý hôm nay (' + xl.length + ')</h3>' + (xl.length ? '<div style="overflow-x:auto"><table class="rt"><thead><tr><th>Mã</th><th>Phương pháp</th><th>Việc cần làm</th><th class="r">Giá vốn</th><th class="r">Giá hiện tại</th><th class="r">Lãi/lỗ</th></tr></thead><tbody>' +
        xl.map(function (r) { var v = r.them.vt; return '<tr style="cursor:pointer" data-pp="' + r.phuong_phap + '" data-vt="' + r.ma + '" data-mua="' + v.gia_von + '" data-ngay="' + r.ngay + '" data-cat="' + (r.cat_loi1 || '') + '"><td><b>' + r.ma + '</b></td><td>' + tenPP(r.phuong_phap) + '</td><td>' + r._xl + '</td><td class="r">' + fmt(v.gia_von) + '</td><td class="r vt-gia">' + fmt(r.gia) + '</td><td class="r vt-lai">' + pct(v.lai) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '<p class="sub">Không có vị thế nào cần xử lý.</p>');
      // Bảng tất cả vị thế
      h += '<h3 style="font-size:18px;margin:14px 0 6px">Tất cả vị thế (' + xem.length + ')</h3>' + (xem.length ? '<div style="overflow-x:auto"><table class="rt"><thead><tr><th>Mã</th><th>Phương pháp</th><th>Trạng thái</th><th class="r" title="Số phương pháp cùng đang giữ mã này">Đồng thuận</th><th>Ngày mua</th><th class="r">Giá vốn</th><th>Tỷ trọng</th><th class="r">Giá hiện tại</th><th class="r">Lãi/lỗ</th><th class="r">Còn tới cắt lỗ</th><th class="r">Số phiên</th></tr></thead><tbody>' +
        xem.map(function (r) {
          var v = r.them.vt;
          return '<tr style="cursor:pointer" data-pp="' + r.phuong_phap + '" data-vt="' + r.ma + '" data-mua="' + v.gia_von + '" data-ngay="' + r.ngay + '" data-cat="' + (r.cat_loi1 || '') + '"><td><b>' + r.ma + '</b></td><td>' + tenPP(r.phuong_phap) + '</td><td>' + (TEN_TT_VT[r.trang_thai] || r.trang_thai) + '</td><td class="r">' + (r._dt > 1 ? '<b>' + r._dt + '</b>' : r._dt) + '</td><td>' + ngayVN(v.ngay_mua) + '</td><td class="r">' + fmt(v.gia_von) + '</td><td>' + (v.ty_trong || '') + '</td><td class="r vt-gia">' + fmt(r.gia) + '</td><td class="r vt-lai">' + pct(v.lai) + '</td><td class="r vt-cat">' + (r._cat == null ? '—' : pct(r._cat)) + '</td><td class="r">' + (v.so_phien != null ? v.so_phien : '') + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="sub" id="vt-tam" style="margin-top:6px"></p>' : '<p class="sub">Không có vị thế.</p>');
      // Lệnh đã đóng: theo tháng để so với backtest
      var dx = dong.filter(function (r) { return pp === 'ALL' || r.phuong_phap === pp; });
      var thang = {}, ppT = pp === 'ALL' ? dsPP : [pp];
      dx.forEach(function (r) { var k = r.ngay_ban.slice(0, 7); (thang[k] = thang[k] || {}); (thang[k][r.phuong_phap] = thang[k][r.phuong_phap] || []).push(r.lai); });
      var o = function (a) { if (!a || !a.length) return '<td class="r">—</td>'; var tb = a.reduce(function (x, y) { return x + y; }, 0) / a.length; return '<td class="r">' + a.length + ' lệnh · ' + Math.round(a.filter(function (x) { return x > 0; }).length / a.length * 100) + '% thắng · <span style="color:' + (tb >= 0 ? '#1A7F37' : '#A50F15') + '">' + pct(tb) + '</span></td>'; };
      var cong = {}; dx.forEach(function (r) { (cong[r.phuong_phap] = cong[r.phuong_phap] || []).push(r.lai); });
      h += '<h3 style="font-size:18px;margin:18px 0 6px">Lệnh đã đóng theo tháng</h3><p class="sub" style="margin:0 0 6px">Lãi/lỗ mỗi lệnh tính từ giá vốn bình quân, chưa trừ phí. So với bảng backtest bên dưới.</p>' +
        (dx.length ? '<div style="overflow-x:auto"><table class="rt"><thead><tr><th>Tháng</th>' + ppT.map(function (k) { return '<th class="r">' + tenPP(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          Object.keys(thang).sort().reverse().slice(0, 12).map(function (k) { return '<tr><td>' + k.slice(5) + '/' + k.slice(0, 4) + '</td>' + ppT.map(function (p) { return o(thang[k][p]); }).join('') + '</tr>'; }).join('') +
          '<tr><td><b>Cả giai đoạn</b></td>' + ppT.map(function (p) { return o(cong[p]); }).join('') + '</tr></tbody></table></div>' : '<p class="sub">Chưa có lệnh đã đóng.</p>');
      var gan = dx.slice(0, 30);
      if (gan.length) h += '<details style="margin-top:10px"><summary style="cursor:pointer">30 lệnh đóng gần nhất</summary><div style="overflow-x:auto"><table class="rt"><thead><tr><th>Mã</th><th>Phương pháp</th><th>Ngày mua</th><th>Ngày bán</th><th class="r">Giá vốn</th><th class="r">Giá bán</th><th class="r">Lãi/lỗ</th><th>Tỷ trọng</th><th class="r">Số phiên</th><th>Lý do bán</th></tr></thead><tbody>' +
        gan.map(function (r) { return '<tr style="cursor:pointer" data-pp="' + r.phuong_phap + '"><td><b>' + r.ma + '</b></td><td>' + tenPP(r.phuong_phap) + '</td><td>' + ngayVN(r.ngay_mua) + '</td><td>' + ngayVN(r.ngay_ban) + '</td><td class="r">' + fmt(r.gia_von) + '</td><td class="r">' + fmt(r.gia_ban) + '</td><td class="r">' + pct(r.lai) + '</td><td>' + (r.ty_trong || '') + '</td><td class="r">' + r.so_phien + '</td><td>' + (r.ly_do || '') + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
      box.innerHTML = h;
      var self = this;
      box.querySelectorAll('[data-vtpp]').forEach(function (b) { b.onclick = function () { self.dat('pp', b.getAttribute('data-vtpp')); }; });
      document.getElementById('vt-td').onchange = function () { self.dat('td', this.checked); };
      giaViThe(this.dl.t);
    },
    dat: function (k, v) { this.loc[k] = v; try { localStorage.setItem('itcc_vithe', JSON.stringify(this.loc)); } catch (e) {} this.ve(); }
  };
  // Giá trong phiên cho bảng vị thế (gia_hien_tai, 5 phút/lần): thay cột Giá hiện tại, Lãi/lỗ, Còn tới cắt lỗ bằng số tạm tính
  var henViThe = null;
  function giaViThe(t) {
    var dong = Array.prototype.slice.call(document.querySelectorAll('tr[data-vt]'));
    if (!dong.length) return;
    var mas = dong.map(function (d) { return d.getAttribute('data-vt'); }).filter(function (m, i, a) { return a.indexOf(m) === i; }).join(',');
    api('/rest/v1/gia_hien_tai?select=ma,phien,gia,cap_nhat&ma=in.(' + mas + ')', {}, t).then(function (a) {
      var theoMa = {}, luc = '';
      a.forEach(function (x) { theoMa[x.ma] = x; });
      dong.forEach(function (d) {
        var x = theoMa[d.getAttribute('data-vt')], mua = +d.getAttribute('data-mua');
        if (!x || !x.gia || (d.getAttribute('data-ngay') && x.phien <= d.getAttribute('data-ngay'))) return;   // bảng đã có số chốt phiên
        luc = new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
        d.querySelector('.vt-gia').innerHTML = fmt(x.gia) + '<sup style="color:#888888">*</sup>';
        if (mua) d.querySelector('.vt-lai').textContent = pct(x.gia / mua - 1);
        var cat = +d.getAttribute('data-cat'), o = d.querySelector('.vt-cat');
        if (cat && o) o.textContent = pct(x.gia / cat - 1);
      });
      var n = document.getElementById('vt-tam');
      if (n) n.textContent = luc ? '* Giá trong phiên, tạm tính lúc ' + luc + '. Số chốt phiên cập nhật buổi tối.' : '';
    }).catch(function () {});
    if (!henViThe) henViThe = setInterval(function () { if (!document.hidden) phien().then(function (p) { if (p) giaViThe(p.access_token); }); }, 5 * 6e4);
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
  //    window.ITCC_THEO_DOI = { dang_nhap, co(ma), bat(ma) }; phát sự kiện 'itcc-theo-doi' mỗi khi danh mục đổi
  //    để bảng lọc mã (loc-ma.js) cập nhật.
  function theoDoi(tt) {
    var ds = {}, t = tt && tt.p.access_token;
    function bao() { try { document.dispatchEvent(new CustomEvent('itcc-theo-doi')); } catch (e) {} }
    var TD = window.ITCC_THEO_DOI = {
      dang_nhap: !!tt, san_sang: false,
      co: function (ma) { return !!ds[ma]; },
      so: function () { return Object.keys(ds).length; },
      bat: function (ma) {
        if (!tt) { location.href = 'dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html'); return Promise.reject('chua_dang_nhap'); }
        var dang = !!ds[ma];
        var p = dang
          ? api('/rest/v1/theo_doi?ma=eq.' + encodeURIComponent(ma), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, t)
          : api('/rest/v1/theo_doi', { method: 'POST', headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' }, body: JSON.stringify({ ma: ma }) }, t);
        return p.then(function () { if (dang) delete ds[ma]; else ds[ma] = 1; bao(); return !dang; });
      }
    };
    var xong = tt ? api('/rest/v1/theo_doi?select=ma', {}, t).then(function (r) { (r || []).forEach(function (x) { ds[x.ma] = 1; }); }).catch(function () {}) : Promise.resolve();
    xong.then(function () { TD.san_sang = true; bao(); nutSao(TD); });
  }
  function nutSao(TD) {
    var ma = document.body.getAttribute('data-ma'), h1 = document.querySelector('header h1');
    if (!ma || !h1 || document.querySelector('.td-nut')) return;
    var st = document.createElement('style');
    st.textContent = '.td-nut{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;border:1.5px solid var(--vien,#E5E5E5);background:var(--trang,#FFFFFF);font:inherit;font-size:var(--co-14,14px);font-weight:600;color:var(--chu-3,#333333);cursor:pointer;align-self:center}' +
      '.td-nut:hover{border-color:var(--chu,#111111)}.td-nut[aria-pressed="true"]{border-color:var(--vang,#B7791F);color:var(--vang-dam,#7A4E0C);background:var(--vang-nen,#FFF8E6)}.td-nut .sao{font-size:18px;line-height:1}.td-nut:disabled{opacity:.6;cursor:wait}';
    document.head.appendChild(st);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'td-nut';
    function ve() {
      var on = TD.co(ma);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.innerHTML = '<span class="sao" aria-hidden="true">' + (on ? '★' : '☆') + '</span>' + (on ? 'Đang theo dõi' : 'Theo dõi');
      b.title = TD.dang_nhap ? (on ? 'Bỏ ' + ma + ' khỏi danh mục theo dõi' : 'Thêm ' + ma + ' vào danh mục theo dõi') : 'Đăng nhập để lưu mã vào danh mục theo dõi';
    }
    b.addEventListener('click', function () {
      b.disabled = true;
      TD.bat(ma).then(ve, function (e) { if (e !== 'chua_dang_nhap') { b.title = 'Chưa lưu được, thử lại.'; } })
        .then(function () { b.disabled = false; });
    });
    ve();
    h1.parentNode.appendChild(b);
  }

  phien().then(thongTin).then(function (tt) {
    if (LOI && !tt && !document.getElementById('dang-nhap')) { location.href = 'dang-nhap.html#error_description=' + encodeURIComponent(LOI); return; }
    gan_menu(tt); moKhoa(tt); nganhGmt(tt); trangDangNhap(tt); trangTinHieu(tt); trangThanhVien(tt); theoDoi(tt);
  });
})();
