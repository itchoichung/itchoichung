/* itchoichung — giá trong phiên cho trang mã (Supabase).
   Thành viên: đọc gia_hien_tai (5 phút/lần), nghe kênh Realtime riêng tư 'trang-chu-song'.
   Khách: đọc gia_khach (tối đa 1 lần/giờ). Tab ẩn thì không hỏi.
   Dùng: ITCC_TP.theoDoi('FPT', function (dong, tv) { ... })  — dong: {ma, phien, mo, cao, thap, gia, kl, pct, tham_chieu, cap_nhat} */
(function () {
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
  var COT = 'ma,phien,mo,cao,thap,gia,kl,pct,tham_chieu,cap_nhat';
  var sanSang = new Promise(function (r) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', r); else r(); });
  function phien() { return sanSang.then(function () { return window.ITCC_PHIEN ? window.ITCC_PHIEN().catch(function () { return null; }) : null; }); }
  function gioVN() { var v = new Date(Date.now() + 7 * 36e5); return { thu: v.getUTCDay(), ph: v.getUTCHours() * 60 + v.getUTCMinutes() }; }
  function trongGio() { var g = gioVN(); return g.thu > 0 && g.thu < 6 && g.ph >= 540 && g.ph <= 910 && !(g.ph >= 695 && g.ph < 780); }
  function doc(bang, ma, token) {
    var h = { apikey: SBK }; if (token) h.Authorization = 'Bearer ' + token;
    return fetch(SB + '/rest/v1/' + bang + '?select=' + COT + '&ma=eq.' + encodeURIComponent(ma), { headers: h, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (a) { return a[0] || null; });
  }

  function theoDoi(ma, cb) {
    ma = String(ma).toUpperCase();
    var TV = false, cuoi = '', lanHoi = 0, ws = null, rt = false, loi = 0, can = false;
    function lay() {
      if (document.hidden) { can = true; return; }
      lanHoi = Date.now();
      phien().then(function (p) {
        var tok = p ? p.access_token : null;
        // Thành viên đọc được gia_hien_tai; người khác nhận mảng rỗng -> đọc bảng của khách
        return (tok ? doc('gia_hien_tai', ma, tok) : Promise.resolve(null)).then(function (d) {
          if (d) { TV = true; return d; }
          TV = false; return doc('gia_khach', ma, tok);
        });
      }).then(function (d) {
        if (!d || d.cap_nhat === cuoi) return;
        cuoi = d.cap_nhat; cb(d, TV);
        if (TV) noi();
      }).catch(function () {});
    }
    function noi() {
      if (ws || !window.WebSocket) return;
      phien().then(function (p) {
        if (!p || ws) return;
        var TOP = 'realtime:trang-chu-song', ref = 0, t1, t2;
        ws = new WebSocket(SB.replace('https', 'wss') + '/realtime/v1/websocket?apikey=' + SBK + '&vsn=1.0.0');
        var gui = function (topic, ev, pl) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: topic, event: ev, payload: pl, ref: String(++ref) })); };
        ws.onopen = function () {
          gui(TOP, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: true }, access_token: p.access_token });
          t1 = setInterval(function () { gui('phoenix', 'heartbeat', {}); }, 25000);
          t2 = setInterval(function () { phien().then(function (q) { if (q) gui(TOP, 'access_token', { access_token: q.access_token }); }); }, 10 * 6e4);
        };
        window.addEventListener('pagehide', function () { if (ws) ws.close(); }, { once: true });   // còn kết nối thì trình duyệt không giữ trang để Quay lại tức thì; onclose tự nối lại
        ws.onmessage = function (e) {
          var m; try { m = JSON.parse(e.data); } catch (x) { return; }
          if (m.topic !== TOP) return;
          var pl = m.payload || {};
          if (m.event === 'phx_reply') { if (pl.status === 'ok') { rt = true; loi = 0; } else ws.close(); }
          else if (m.event === 'broadcast') lay();
          else if (m.event === 'phx_error' || m.event === 'phx_close' || (m.event === 'system' && pl.status === 'error')) ws.close();
        };
        ws.onclose = function () { clearInterval(t1); clearInterval(t2); ws = null; rt = false; loi++; setTimeout(noi, Math.min(6e4, 5000 * loi)); };
      });
    }
    // Dự phòng: thành viên có Realtime 15 phút, không có 5 phút; khách 15 phút (gói khách đổi mỗi giờ)
    setInterval(function () {
      if (document.hidden || !trongGio()) return;
      if (Date.now() - lanHoi >= (TV && !rt ? 5 : 15) * 6e4) lay();
    }, 6e4);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && (can || trongGio())) { can = false; lay(); } });
    lay();
  }
  // Nhiều chỗ trên một trang cùng theo dõi một mã (biểu đồ, giá đầu trang): dùng chung một lần hỏi.
  var DS = {};
  function theoDoiChung(ma, cb) {
    ma = String(ma).toUpperCase();
    var o = DS[ma];
    if (!o) { o = DS[ma] = { cbs: [], cuoi: null }; theoDoi(ma, function (d, tv) { o.cuoi = [d, tv]; o.cbs.forEach(function (f) { try { f(d, tv); } catch (e) {} }); }); }
    o.cbs.push(cb);
    if (o.cuoi) try { cb(o.cuoi[0], o.cuoi[1]); } catch (e) {}
  }
  window.ITCC_TP = { theoDoi: theoDoiChung, trongGio: trongGio };
})();
