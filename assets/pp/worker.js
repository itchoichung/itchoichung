/* itchoichung — Web Worker trang "Tự thiết kế phương pháp" (dac-ta/tu-thiet-ke-phuong-phap.md mục 7.2, 7.3).
   Tải gói giá (Supabase Storage bucket goi-gia, riêng tư: chỉ admin, URL ký tạm), giải nén, giữ ở IndexedDB, chạy động cơ.
   Bản gốc ở kho công cụ build/pp/worker.js; build.py chép sang assets/pp/worker.js và gắn ?v= của dong-co.js. */
/* global ITCC_PP */
'use strict';
var q = new URL(self.location.href).searchParams;
importScripts('dong-co.js?v=' + (q.get('d') || '0'));
var PP = self.ITCC_PP, GOI = null, BUCKET = 'goi-gia', TEP = 'goi-gia.bin.gz', DB = 'itcc_pp', KHO = 'goi';

function bao(o) { self.postMessage(o); }
function moDb() {
  return new Promise(function (ok, loi) {
    var r = indexedDB.open(DB, 1);
    r.onupgradeneeded = function () { r.result.createObjectStore(KHO); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = function () { loi(r.error); };
  });
}
function dbLay(k) {
  return moDb().then(function (db) { return new Promise(function (ok) {
    var t = db.transaction(KHO, 'readonly').objectStore(KHO).get(k); t.onsuccess = function () { ok(t.result || null); }; t.onerror = function () { ok(null); };
  }); }).catch(function () { return null; });
}
function dbGhi(k, v) {
  return moDb().then(function (db) { return new Promise(function (ok) {
    var tx = db.transaction(KHO, 'readwrite'); tx.objectStore(KHO).put(v, k); tx.oncomplete = function () { ok(true); }; tx.onerror = function () { ok(false); };
  }); }).catch(function () { return false; });
}
function api(cfg, duong, tuy) {
  tuy = tuy || {};
  return fetch(cfg.SB + duong, { method: tuy.method || 'GET', body: tuy.body,
    headers: { apikey: cfg.SBK, Authorization: 'Bearer ' + cfg.token, 'Content-Type': 'application/json' } })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
}
function giaiNen(buf) {
  if (typeof DecompressionStream === 'undefined') throw new Error('Trình duyệt này chưa hỗ trợ giải nén. Hãy dùng Chrome, Edge, Safari hoặc Firefox bản mới.');
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
function taiVe(url, ten) {
  return fetch(url).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var tong = +r.headers.get('Content-Length') || 0;
    if (!r.body || !r.body.getReader) return r.arrayBuffer();
    var rd = r.body.getReader(), phan = [], co = 0;
    function doc() {
      return rd.read().then(function (x) {
        if (x.done) { var u = new Uint8Array(co), p = 0; phan.forEach(function (a) { u.set(a, p); p += a.length; }); return u.buffer; }
        phan.push(x.value); co += x.value.length;
        bao({ loai: 'tien_do', chu: ten + (tong ? ' ' + Math.round(co / tong * 100) + '%' : ' ' + (co / 1048576).toFixed(1).replace('.', ',') + ' MB') });
        return doc();
      });
    }
    return doc();
  });
}

function nap(cfg) {
  bao({ loai: 'tien_do', chu: 'Đang kiểm tra dữ liệu giá…' });
  // Phiên bản gói = thời điểm sửa của tệp trên Storage; trùng bản đang giữ thì dùng lại, khỏi tải.
  return api(cfg, '/storage/v1/object/list/' + BUCKET, { method: 'POST', body: JSON.stringify({ prefix: '', limit: 20 }) })
    .then(function (ds) {
      var t = (ds || []).filter(function (x) { return x.name === TEP; })[0];
      if (!t) throw new Error('Chưa có gói dữ liệu giá trên máy chủ.');
      var ban = t.updated_at || t.created_at || '';
      return dbLay('goi').then(function (c) {
        if (c && c.ban === ban && c.du_lieu) return c.du_lieu;
        return api(cfg, '/storage/v1/object/sign/' + BUCKET + '/' + TEP, { method: 'POST', body: JSON.stringify({ expiresIn: 600 }) })
          .then(function (s) {
            var u = s.signedURL || s.signedUrl; if (!u) throw new Error('Không tạo được đường tải.');
            return taiVe(cfg.SB + '/storage/v1' + u, 'Đang tải dữ liệu giá');
          })
          .then(function (gz) { bao({ loai: 'tien_do', chu: 'Đang giải nén…' }); return giaiNen(gz); })
          .then(function (raw) { return dbGhi('goi', { ban: ban, du_lieu: raw }).then(function () { return raw; }); });
      });
    })
    .then(function (raw) {
      GOI = PP.giai_goi(new Uint8Array(raw));
      bao({ loai: 'san_sang', ngay_cuoi: GOI.ngay_cuoi, nganh: GOI.nganh, so_ma: GOI.ma.length,
        ma: GOI.ma.map(function (m) { return [m.ma, m.nganh]; }), dong_co: PP.PHIEN_BAN });
    });
}

self.onmessage = function (e) {
  var d = e.data || {};
  if (d.lenh === 'nap') {
    nap(d.cfg).catch(function (x) { bao({ loai: 'loi_nap', chu: String(x && x.message || x) }); });
  } else if (d.lenh === 'chay') {
    if (!GOI) { bao({ loai: 'loi', id: d.id, chu: 'Chưa có dữ liệu giá.' }); return; }
    try {
      var t0 = Date.now();
      var kq = PP.chay(GOI, d.luat, { K: d.K, kiem_tra: true, meta: d.meta });
      kq.ms = Date.now() - t0;
      bao({ loai: 'kq', id: d.id, kq: kq });
    } catch (x) { bao({ loai: 'loi', id: d.id, chu: String(x && x.message || x) }); }
  }
};
