// Trang Video (dac-ta/video.md). Danh sách: assets/data/video.json (cong-cu-moi/video/video.py).
// Chỉ hiện ảnh bìa; bấm mới tạo iframe youtube-nocookie, đóng thì xóa.
(function () {
  var ds = document.getElementById('vd-ds'); if (!ds) return;
  var chips = document.getElementById('vd-chips'), loc = document.getElementById('vd-loc'), cap = document.getElementById('vd-cap');
  var pop = document.getElementById('vd-pop'), hop = document.getElementById('vd-hop'), khung = document.getElementById('vd-khung');
  var D = null, chon = '', tr = null;
  var DT = matchMedia('(max-width:600px)'), MOT_LAN = 20, HIEN = MOT_LAN;   // điện thoại: 20 video một lần
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tap(t) { var m = /T[ẬậAa]P\s*(\d+)/i.exec(t); return m ? +m[1] : null; }
  // Từ viết tắt / tên riêng giữ nguyên khi hạ chữ hoa tiêu đề viết HOA toàn bộ
  var GIU = ['VN-Index', 'VN30', 'HNX', 'HOSE', 'UPCoM', 'USD', 'VND', 'GDP', 'CPI', 'PMI', 'FED', 'ETF', 'P/E', 'P/B', 'ROE', 'ROA', 'EPS', 'T+2', 'NHNN', 'BCTC', 'CTCK', 'FDI', 'IPO', 'Mỹ', 'Trump'];
  var GIU_CUM = ['Việt Nam', 'Trung Quốc', 'Hà Nội'];
  function giu(w) { var k = w.toLocaleUpperCase('vi'); for (var i = 0; i < GIU.length; i++) if (GIU[i].toLocaleUpperCase('vi') === k) return GIU[i]; return null; }
  function gon(t) {
    t = t.replace(/#\S+/g, '').replace(/\|\s*[^|]*·\s*Tập\s*\d+/i, '')
      .replace(/[:\-–]?\s*T[ẬậAa]P\s*\d+\s*[\-–:]/i, ':').replace(/\s+([?!:,.])/g, '$1').replace(/:\s*:/g, ':').replace(/([?!]):/g, '$1').replace(/\s{2,}/g, ' ').trim().replace(/[|\-–:.]\s*$/, '').trim();
    var chu = t.replace(/[^A-Za-zÀ-ỹ]/g, ''), hoa = chu.replace(/[^A-ZÀ-ÝĂĐĨŨƠƯẠ-Ỹ]/g, '');
    if (chu.length > 8 && hoa.length / chu.length > 0.8) {
      t = t.split(/(\s+)/).map(function (w) {
        var m = /^([("“]*)(.*?)([)"”?!:,.;]*)$/.exec(w), g = m && m[2] && giu(m[2]);
        return g ? m[1] + g + m[3] : w.toLocaleLowerCase('vi');
      }).join('');
      GIU_CUM.forEach(function (c) { t = t.replace(new RegExp(c.toLocaleLowerCase('vi'), 'g'), c); });
      // viết hoa chữ đầu câu: đầu tiêu đề và sau ? ! .
      t = t.replace(/(^|[?!.]\s+)([a-zà-ỹđ])/g, function (a, b, c) { return b + c.toLocaleUpperCase('vi'); });
    }
    return t;
  }
  function ngay(s) { var p = (s || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
  function the(v) {
    var n = tap(v.tieu_de), ten = gon(v.tieu_de);
    return '<button type="button" class="vd-the' + (v.short === false ? ' ngang' : '') + '" data-id="' + esc(v.id) + '" data-ten="' + esc(ten) + '" data-short="' + (v.short === false ? '0' : '1') + '">' +
      '<span class="vd-anh"><img loading="lazy" decoding="async" alt="" src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg">' +
      (n ? '<span class="vd-tap">Tập ' + n + '</span>' : '') +
      '<span class="vd-phat" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#FFFFFF"/></svg></span></span>' +
      '<span class="vd-ten">' + esc(ten) + '</span><span class="vd-ngay">' + ngay(v.ngay) + '</span></button>';
  }
  function ve(tiep) {
    if (!tiep) HIEN = MOT_LAN;
    var q = (loc.value || '').trim().toLocaleLowerCase('vi'), h = '', tong = 0, con = DT.matches ? HIEN : 1e9, sau = 0;
    D.nhom.forEach(function (g) {
      if (chon && g.ten !== chon) return;
      var vs = g.video.filter(function (v) { return !q || gon(v.tieu_de).toLocaleLowerCase('vi').indexOf(q) >= 0; });
      if (!vs.length) return; tong += vs.length;
      var co = vs.slice(0, con); con -= co.length; sau += vs.length - co.length; if (!co.length) return;
      h += '<div class="vd-nhom"><h2>' + esc(g.ten) + '</h2><p class="sub">' + esc(gon(g.ten_playlist || '')) + ' · ' + g.video.length + ' video</p><div class="vd-luoi">' + co.map(the).join('') + '</div></div>';
    });
    ds.innerHTML = tong ? h + (sau ? '<button type="button" class="vd-them">Xem thêm ' + Math.min(MOT_LAN, sau) + ' video</button>' : '') : '<p class="vd-rong">Không có video khớp “' + esc(loc.value) + '”.</p>';
  }
  function mo(b) {
    var id = b.getAttribute('data-id'), ngang = b.getAttribute('data-short') === '0';
    hop.classList.toggle('ngang', ngang);
    khung.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&playsinline=1" title="' + esc(b.getAttribute('data-ten')) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    document.getElementById('vd-pop-ten').textContent = b.getAttribute('data-ten');
    document.getElementById('vd-pop-yt').href = (ngang ? 'https://www.youtube.com/watch?v=' : 'https://www.youtube.com/shorts/') + encodeURIComponent(id);
    tr = b; pop.hidden = false; document.body.classList.add('vd-mo'); pop.querySelector('.vd-x').focus();
  }
  function dong() { if (pop.hidden) return; khung.innerHTML = ''; pop.hidden = true; document.body.classList.remove('vd-mo'); if (tr) tr.focus(); }
  ds.addEventListener('click', function (e) {
    var b = e.target.closest('.vd-the'); if (b) { mo(b); return; }
    if (e.target.closest('.vd-them')) { var tu = HIEN; HIEN += MOT_LAN; ve(true); var m = ds.querySelectorAll('.vd-the')[tu]; if (m) m.focus({ preventScroll: true }); }
  });
  if (DT.addEventListener) DT.addEventListener('change', function () { if (D) ve(true); });
  pop.querySelectorAll('[data-dong]').forEach(function (x) { x.addEventListener('click', dong); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dong(); });
  loc.addEventListener('input', function () { if (D) ve(); });
  document.querySelector('.vd-cong').addEventListener('click', function (e) {
    var c = e.target.closest('.vd-chip'); if (!c || !D) return;
    chon = c.getAttribute('data-nhom');
    document.querySelectorAll('.vd-chip').forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
    ve();
  });
  fetch('assets/data/video.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    D = d;
    chips.outerHTML = d.nhom.map(function (g) { return '<button type="button" class="vd-chip" data-nhom="' + esc(g.ten) + '" aria-pressed="false">' + esc(g.ten) + '</button>'; }).join('');
    if (d.kenh) document.getElementById('vd-kenh').href = d.kenh;
    cap.textContent = 'Danh sách tự cập nhật mỗi tối từ YouTube · lần gần nhất ' + (d.cap_nhat || '');
    ve();
  }).catch(function () { ds.innerHTML = '<p class="vd-rong">Chưa tải được danh sách video. Xem trực tiếp trên <a href="https://www.youtube.com/channel/UCeU4mzvqDOBzXIj2BfPUPyw" target="_blank" rel="noopener">kênh YouTube</a>.</p>'; });
})();
