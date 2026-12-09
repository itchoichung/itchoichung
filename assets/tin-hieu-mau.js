/* itchoichung — BẢN MẪU trang Tín hiệu (admin, chờ Hưng duyệt): "Việc hôm nay" 3 cột Cần bán / Mua mới / Đang giữ,
   biểu đồ khi bấm mã, cuối là Hiệu quả. Chỉ đọc kết quả trên Supabase; không có luật hay thuật toán ở đây. */
(function () {
  var box = document.getElementById('tin-hieu-mau'); if (!box) return;
  var URL_SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', KEY = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';   // khóa công khai, như auth.js
  function api(path, opt, token) {
    opt = opt || {};
    var h = Object.assign({ apikey: KEY, 'Content-Type': 'application/json' }, opt.headers || {});
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(URL_SB + path, Object.assign({}, opt, { headers: h })).then(function (r) {
      return r.text().then(function (t) { var j = t ? JSON.parse(t) : null; if (!r.ok) throw (j || { status: r.status }); return j; });
    });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(x) { return x == null || isNaN(x) ? '—' : Math.round(+x).toLocaleString('vi-VN'); }
  function pct(x) { return x == null || isNaN(x) ? '—' : (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(1).replace('.', ',') + '%'; }
  function ngayVN(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }
  function mau(x) { return x == null ? '' : ' style="color:' + (x >= 0 ? '#08602A' : '#A50F15') + '"'; }

  var TEN = { BOT: 'Bot 3 lớp', GCMA: 'Giao cắt MA', MR: 'MACD + RSI', SW: 'Sideway', TANG: 'Tăng trưởng', MA: 'Hồi về MA', NEN: 'Nền giá', FIBO: 'Fibonacci', RSI: 'RSI hồi' };
  var THU = ['BOT', 'GCMA', 'MR', 'SW', 'TANG', 'MA', 'NEN', 'FIBO', 'RSI'], THAM_KHAO = ['MA', 'NEN', 'FIBO', 'RSI'];
  var MUA_TT = ['MUA', 'MUA_SOM', 'MUA_GIA_TANG'];
  function ten(k) { return TEN[k] || k; }
  function thu(k) { var i = THU.indexOf(k); return i < 0 ? 99 : i; }

  var CSS = '.th-cuon{overflow-x:auto;border:1px solid #EEEEEE;border-radius:12px;background:#FFFFFF}.th-cuon .rt{font-size:14px;width:100%;border-collapse:collapse}.th-cuon .rt th{background:#FAFAFA;white-space:nowrap;text-align:left;padding:8px 10px}.th-cuon .rt td{padding:8px 10px;white-space:nowrap;border-top:1px solid #F2F2F2}.th-cuon .rt td.dai{white-space:normal;min-width:220px}.rt .r{text-align:right}' +
    '.vh{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:start}' +
    '.vh-cot{border:1px solid #E5E5E5;border-radius:14px;background:#FFFFFF;overflow:hidden}' +
    '.vh-cot>h3{margin:0;padding:12px 14px;font-size:16px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #EEEEEE}' +
    '.vh-cot>h3 b{font-size:13px;border-radius:999px;padding:1px 9px;background:#F0F0F0}.vh-ban>h3{background:#FDECEC}.vh-ban>h3 b{background:#A50F15;color:#FFFFFF}' +
    '.vh-mua>h3{background:#E9F6EE}.vh-mua>h3 b{background:#08602A;color:#FFFFFF}.vh-giu>h3{background:#F5F5F5}' +
    '.vh-cot>p{margin:0;padding:8px 14px;font-size:12px;color:#555555;border-bottom:1px solid #F2F2F2}' +
    '.vh-d{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:4px 10px;align-items:center;width:100%;text-align:left;font:inherit;background:none;border:0;border-bottom:1px solid #F2F2F2;padding:10px 14px;cursor:pointer}' +
    '.vh-d:hover,.vh-d[aria-pressed=true]{background:#F7F7F7}.vh-d:focus-visible{outline:2px solid #D71920;outline-offset:-2px}' +
    '.vh-d .m{font-weight:800;font-size:15px}.vh-d .n{display:flex;flex-wrap:wrap;gap:4px}.vh-d .s{text-align:right;font-size:13px;white-space:nowrap}.vh-d .s small{display:block;color:#666666;font-size:11px}' +
    '.vh-d .g{grid-column:2/4;font-size:12px;color:#555555;line-height:1.4}' +
    '.vh-n{font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;background:#F0F0F0;color:#333333;white-space:nowrap}' +
    '.vh-n.do{background:#FDECEC;color:#A50F15}.vh-n.cam{background:#FFEEDD;color:#8A4A00}.vh-n.xanh{background:#E9F6EE;color:#08602A}.vh-n.tam{background:#FFF4E5;color:#8A4A00}.vh-n.tk{background:#FFFFFF;color:#666666;border:1px dashed #BBBBBB}' +
    '.vh-trong{padding:14px;font-size:13px;color:#666666}.vh-them{width:100%;border:0;background:#FAFAFA;padding:10px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}' +
    '#vh-bd .kb-loc{display:none}.vh-hq{width:100%}.vh-hq .nhom{text-align:center}.vh-hq tr.hq{cursor:pointer}.vh-hq tr.hq:hover{background:#F7F7F7}' +
    '@media(max-width:1023px){.vh{grid-template-columns:1fr}}';

  window.ITCC_PHIEN && ITCC_PHIEN().then(function (p) {
    if (!p) { box.innerHTML = '<p>Trang này chỉ dành cho quản trị viên. <a href="dang-nhap.html?ve=tin-hieu-mau.html">Đăng nhập</a></p>'; return; }
    var t = p.access_token;
    api('/auth/v1/user', {}, t).then(function (u) { return api('/rest/v1/members?select=role&user_id=eq.' + u.id, {}, t); }).then(function (r) {
      if (!r || !r[0] || r[0].role !== 'admin') { box.innerHTML = '<p>Trang này chỉ dành cho quản trị viên.</p>'; return; }
      chay(t);
    }).catch(function () { box.innerHTML = '<p class="sub">Không kiểm tra được quyền. Thử tải lại trang.</p>'; });
  });

  function chay(t) {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    box.innerHTML = '<section aria-labelledby="h-vh"><h2 id="h-vh" style="margin:0 0 4px">Việc hôm nay</h2><p class="sub" id="vh-sub" style="margin:0 0 12px">Đang tải…</p><div class="vh" id="vh"></div></section>' +
      '<section aria-labelledby="h-bd" style="margin-top:24px"><h2 id="h-bd" style="margin:0 0 8px">Biểu đồ <small class="sub" id="vh-dang" style="font-weight:400"></small></h2><div id="vh-bd"><p class="sub">Đang tải…</p></div></section>' +
      '<section aria-labelledby="h-hq" style="margin-top:24px"><h2 id="h-hq" style="margin:0 0 8px">Hiệu quả</h2><div id="vh-hq"><p class="sub">Đang tải…</p></div></section>';
    Promise.all([
      api('/rest/v1/kich_ban?select=ma,phuong_phap,trang_thai,ngay,ngay_tin_hieu,gia,cat_loi1,vt:them->vt&trang_thai=not.like.KHONG*', {}, t),
      api('/rest/v1/canh_bao_phien?select=ngay,ma,phuong_phap,gio,gia,noi_dung,xac_nhan&order=ngay.desc,gio.desc&limit=200', {}, t).catch(function () { return []; })
    ]).then(function (kq) { veViec(kq[0], kq[1]); }).catch(function () { document.getElementById('vh-sub').textContent = 'Không tải được. Thử tải lại trang.'; });
    var nap = function (src) { return new Promise(function (ok, loi) { var e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = loi; document.body.appendChild(e); }); };
    nap('assets/vendor/lightweight-charts-4.1.3.js').then(function () { return nap('assets/chi-bao.js'); }).then(function () { return nap('assets/kich-ban.js'); })
      .then(function () { ITCC_KB(document.getElementById('vh-bd'), api, t); })
      .catch(function () { document.getElementById('vh-bd').innerHTML = '<p class="sub">Không tải được thư viện biểu đồ.</p>'; });
    Promise.all([api('/rest/v1/backtest?select=ten,ket_qua', {}, t), api('/rest/v1/lenh_dong?select=ma,phuong_phap,ngay_mua,ngay_ban,gia_von,gia_ban,lai,ly_do,so_phien&order=ngay_ban.desc&limit=5000', {}, t)])
      .then(function (kq) { veHQ(kq[0], kq[1]); }).catch(function () { document.getElementById('vh-hq').innerHTML = '<p class="sub">Không tải được.</p>'; });
  }

  function moMa(ma, pp) {
    if (!window.ITCC_KB || !ITCC_KB.chonMa) return;
    ITCC_KB.chonMa(ma, pp);
    document.querySelectorAll('.vh-d').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ma') === ma)); });
    var d = document.getElementById('vh-dang'); if (d) d.textContent = '· ' + ma;
    document.getElementById('h-bd').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function veViec(kb, cb) {
    var ngay = kb.reduce(function (m, r) { return r.ngay > m ? r.ngay : m; }, '');
    var theo = {}; kb.forEach(function (r) { (theo[r.ma] = theo[r.ma] || []).push(r); });
    var ban = [], mua = {}, giu = [];
    // Đang giữ / Cần bán: theo mã, gộp các phương pháp đang có vị thế
    Object.keys(theo).forEach(function (ma) {
      var vt = theo[ma].filter(function (r) { return r.vt; }); if (!vt.length) return;
      var nhan = vt.map(function (r) {
        var cat = r.cat_loi1 && r.gia ? r.gia / r.cat_loi1 - 1 : null;
        var md = r.trang_thai === 'BAN' ? 0 : cat != null && cat < 0.03 ? 1 : r.trang_thai === 'BAN_SOM' ? 2 : 3;
        return { pp: r.phuong_phap, md: md, cat: cat, lai: r.vt.lai, gv: r.vt.gia_von };
      }).sort(function (a, b) { return a.md - b.md || thu(a.pp) - thu(b.pp); });
      var o = { ma: ma, nhan: nhan, gia: vt[0].gia, md: nhan[0].md };
      (o.md <= 1 ? ban : giu).push(o);
    });
    // Mua mới: buổi tối (đã xác nhận) + trong phiên gần nhất (tạm tính)
    kb.forEach(function (r) { if (MUA_TT.indexOf(r.trang_thai) >= 0 && r.ngay_tin_hieu === ngay) { var o = mua[r.ma] = mua[r.ma] || { ma: r.ma, gia: r.gia, nhan: [] }; o.nhan.push({ pp: r.phuong_phap, xn: true, tt: r.trang_thai }); } });
    var ngayP = cb.length ? cb[0].ngay : null;
    cb.filter(function (x) { return x.ngay === ngayP && ngayP > ngay && x.xac_nhan !== false; }).forEach(function (x) {
      var o = mua[x.ma] = mua[x.ma] || { ma: x.ma, gia: x.gia, nhan: [], gio: x.gio };
      if (!o.nhan.some(function (n) { return n.pp === x.phuong_phap; })) o.nhan.push({ pp: x.phuong_phap, tam: true, gio: x.gio, gia: x.gia });
    });
    mua = Object.keys(mua).map(function (k) { var o = mua[k]; o.nhan.sort(function (a, b) { return (THAM_KHAO.indexOf(a.pp) >= 0) - (THAM_KHAO.indexOf(b.pp) >= 0) || thu(a.pp) - thu(b.pp); }); o.chinh = o.nhan.filter(function (n) { return THAM_KHAO.indexOf(n.pp) < 0; }).length; return o; });
    var soPP = function (a, b) { return b.nhan.length - a.nhan.length; };
    ban.sort(function (a, b) { return a.md - b.md || soPP(a, b) || a.ma.localeCompare(b.ma); });
    mua.sort(function (a, b) { return (b.chinh > 0) - (a.chinh > 0) || b.chinh - a.chinh || soPP(a, b) || a.ma.localeCompare(b.ma); });
    giu.sort(function (a, b) { return soPP(a, b) || (a.md - b.md) || a.ma.localeCompare(b.ma); });

    var MD = ['Bán phiên tới', 'Sát cắt lỗ', 'Cảnh báo dưới MA20', ''];
    var dongBan = function (o) {
      return '<button type="button" class="vh-d" data-ma="' + o.ma + '" data-pp="' + o.nhan[0].pp + '"><span class="m">' + o.ma + '</span><span class="n">' +
        o.nhan.map(function (n) { return '<span class="vh-n ' + (n.md === 0 ? 'do' : n.md === 1 ? 'cam' : '') + '" title="' + esc(MD[n.md]) + '">' + esc(ten(n.pp)) + '</span>'; }).join('') +
        '</span><span class="s"' + mau(o.nhan[0].lai) + '>' + pct(o.nhan[0].lai) + '<small>' + fmt(o.gia) + '</small></span><span class="g">' + esc(MD[o.md]) +
        (o.nhan[0].cat != null && o.md === 1 ? ' · cách cắt lỗ ' + pct(o.nhan[0].cat) : '') + '</span></button>';
    };
    var dongGiu = function (o) {
      var tb = o.nhan.reduce(function (s, n) { return s + n.lai; }, 0) / o.nhan.length;
      return '<button type="button" class="vh-d" data-ma="' + o.ma + '" data-pp="' + o.nhan[0].pp + '"><span class="m">' + o.ma + '</span><span class="n">' +
        o.nhan.map(function (n) { return '<span class="vh-n' + (n.md === 2 ? ' cam' : '') + '"' + (n.md === 2 ? ' title="Cảnh báo dưới MA20"' : '') + '>' + esc(ten(n.pp)) + '</span>'; }).join('') +
        '</span><span class="s"' + mau(tb) + '>' + pct(tb) + '<small>' + fmt(o.gia) + '</small></span></button>';
    };
    var dongMua = function (o) {
      return '<button type="button" class="vh-d" data-ma="' + o.ma + '" data-pp="' + o.nhan[0].pp + '"><span class="m">' + o.ma + '</span><span class="n">' +
        o.nhan.map(function (n) { var tk = THAM_KHAO.indexOf(n.pp) >= 0; return '<span class="vh-n ' + (n.tam ? 'tam' : tk ? 'tk' : 'xanh') + '" title="' + (n.tam ? 'Trong phiên lúc ' + esc(n.gio) + ', tạm tính' : tk ? 'Phương pháp tham khảo' : 'Đã xác nhận khi đóng cửa') + '">' + esc(ten(n.pp)) + (n.tam ? ' · ' + esc(n.gio) : '') + '</span>'; }).join('') +
        '</span><span class="s">' + fmt(o.gia) + '<small>' + (o.nhan.some(function (n) { return n.tam; }) && !o.nhan.some(function (n) { return n.xn; }) ? 'tạm tính' : 'đóng cửa') + '</small></span></button>';
    };
    var cot = function (cls, tieu, ghi, ds, ve, gon) {
      var het = ds.length <= gon + 3;
      return '<div class="vh-cot ' + cls + '"><h3>' + tieu + ' <b>' + ds.length + '</b></h3><p>' + ghi + '</p>' +
        (ds.length ? (het ? ds : ds.slice(0, gon)).map(ve).join('') + (het ? '' : '<button type="button" class="vh-them" data-het="' + cls + '">Xem tất cả ' + ds.length + '</button>') : '<div class="vh-trong">Không có mã nào.</div>') + '</div>';
    };
    var ve = function (mo) {
      document.getElementById('vh').innerHTML =
        cot('vh-ban', 'Cần bán', 'Tín hiệu bán (bán ở giá mở cửa phiên tới) hoặc cách cắt lỗ dưới 3%. Đỏ = bán, cam = sát cắt lỗ.', ban, dongBan, mo === 'vh-ban' ? 1e9 : 10) +
        cot('vh-mua', 'Mua mới', 'Xanh = đã xác nhận khi đóng cửa ' + ngayVN(ngay) + '; cam = báo trong phiên' + (ngayP && ngayP > ngay ? ' ' + ngayVN(ngayP) : '') + ', tạm tính; viền đứt = phương pháp tham khảo. Nhiều phương pháp cùng báo xếp trước.', mua, dongMua, mo === 'vh-mua' ? 1e9 : 10) +
        cot('vh-giu', 'Đang giữ', 'Vị thế theo hệ thống, gộp các phương pháp cùng giữ; số là lãi/lỗ trung bình. Cam = giá dưới MA20 (cảnh báo).', giu, dongGiu, mo === 'vh-giu' ? 1e9 : 10);
      document.querySelectorAll('.vh-d').forEach(function (b) { b.onclick = function () { moMa(b.getAttribute('data-ma'), b.getAttribute('data-pp')); }; });
      document.querySelectorAll('.vh-them').forEach(function (b) { b.onclick = function () { ve(b.getAttribute('data-het')); }; });
    };
    ve();
    document.getElementById('vh-sub').textContent = 'Theo giá đóng cửa ' + ngayVN(ngay) + '. Bấm một mã để xem biểu đồ và các phương pháp đang báo mã đó.';
  }

  function veHQ(bt, lenh) {
    var tom = {}, TENBT = [[/^Bot 3 lớp/i, 'BOT'], [/Giao cắt MA/i, 'GCMA'], [/MACD/i, 'MR'], [/^Sideway/i, 'SW'], [/Tăng trưởng/i, 'TANG']], PHU = [[/^Nền/i, 'NEN'], [/^Fibo/i, 'FIBO'], [/^RSI/i, 'RSI']];
    bt.forEach(function (b) {
      if (/không dùng/i.test(b.ten)) return;
      var d = (b.ket_qua || {}).dong || [];
      if (/tham khảo/i.test(b.ten)) { d.forEach(function (x) { PHU.forEach(function (m) { if (m[0].test(x.ten)) tom[m[1]] = x; }); }); return; }
      var k = TENBT.filter(function (m) { return m[0].test(b.ten); })[0]; if (k) tom[k[1]] = d.filter(function (x) { return /đang chạy/i.test(x.ten); })[0] || d[d.length - 1];
    });
    var ds = Object.keys(tom); lenh.forEach(function (r) { if (ds.indexOf(r.phuong_phap) < 0) ds.push(r.phuong_phap); });
    ds.sort(function (a, b) { return thu(a) - thu(b); });
    var ba = function (n, th, tb) { return n ? '<td class="r">' + fmt(n) + '</td><td class="r">' + Math.round(th * 100) + '%</td><td class="r"' + mau(tb) + '>' + pct(tb) + '</td>' : '<td class="r">—</td><td class="r">—</td><td class="r">—</td>'; };
    var ve = function (mo) {
      document.getElementById('vh-hq').innerHTML = '<p class="sub" style="margin:0 0 8px">Thực tế: lệnh đã đóng, lãi/lỗ từ giá vốn bình quân, chưa trừ phí. Backtest: dữ liệu quá khứ, đã trừ phí. Bấm một dòng để xem lệnh.</p>' +
        '<div class="th-cuon"><table class="rt vh-hq"><thead><tr><th rowspan="2">Phương pháp</th><th colspan="3" class="nhom">Backtest</th><th colspan="3" class="nhom">Thực tế</th></tr><tr><th class="r">Số lệnh</th><th class="r">Thắng</th><th class="r">Lãi TB</th><th class="r">Số lệnh</th><th class="r">Thắng</th><th class="r">Lãi TB</th></tr></thead><tbody>' +
        ds.map(function (k) {
          var a = lenh.filter(function (r) { return r.phuong_phap === k; }), l = a.map(function (r) { return r.lai; }), b = tom[k];
          var h = '<tr class="hq" tabindex="0" data-hq="' + k + '"><td><b>' + (mo === k ? '▾ ' : '▸ ') + esc(ten(k)) + '</b></td>' + (b ? ba(b.so_lenh, b.thang, b.lai_tb) : ba(0)) +
            (l.length ? ba(l.length, l.filter(function (x) { return x > 0; }).length / l.length, l.reduce(function (x, y) { return x + y; }, 0) / l.length) : ba(0)) + '</tr>';
          if (mo === k) h += '<tr><td colspan="7" style="padding:0"><div class="th-cuon" style="border:0;border-radius:0"><table class="rt"><thead><tr><th>Mã</th><th>Ngày mua</th><th>Ngày bán</th><th class="r">Giá vốn</th><th class="r">Giá bán</th><th class="r">Lãi/lỗ</th><th>Lý do bán</th></tr></thead><tbody>' +
            (a.length ? a.slice(0, 100).map(function (r) { return '<tr><td><b>' + r.ma + '</b></td><td>' + ngayVN(r.ngay_mua) + '</td><td>' + ngayVN(r.ngay_ban) + '</td><td class="r">' + fmt(r.gia_von) + '</td><td class="r">' + fmt(r.gia_ban) + '</td><td class="r"' + mau(r.lai) + '>' + pct(r.lai) + '</td><td class="dai">' + esc(r.ly_do || '') + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="sub">Chưa có lệnh đã đóng.</td></tr>') + '</tbody></table></div></td></tr>';
          return h;
        }).join('') + '</tbody></table></div>';
      document.querySelectorAll('#vh-hq tr[data-hq]').forEach(function (tr) {
        var bat = function () { var k = tr.getAttribute('data-hq'); ve(mo === k ? null : k); };
        tr.onclick = bat; tr.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bat(); } };
      });
    };
    ve(null);
  }
})();
