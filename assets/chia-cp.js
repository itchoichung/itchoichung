/* itchoichung — hệ số chia cổ phiếu sau ngày dựng trang (30/12/2026). ITCC_CHIA(mã, từ, đến) trả Promise<số cổ phần mới / cũ> của các đợt
   cổ tức cổ phiếu và thưởng có từ < GDKHQ <= đến. Dùng chung cho ngăn Thông tin, thẻ Nhìn nhanh và khối giá mục tiêu, để EPS, BVPS,
   số cổ phần, giá mục tiêu đi cùng giá đã điều chỉnh. Số: assets/data/su-kien-dn-lich-su.json, su-kien-dn.json. Quyền mua không tính. */
(function () {
  if (window.ITCC_CHIA) return;
  var kho = null;
  function doc() {
    return kho || (kho = Promise.all(['su-kien-dn-lich-su', 'su-kien-dn'].map(function (f) {
      return fetch('assets/data/' + f + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    })).then(function (ds) {
      var thay = {}, o = [];
      ds.forEach(function (d) {
        (d && d.lich && d.lich.ds || []).forEach(function (x) {
          if ((x[1] !== 'cp' && x[1] !== 'thuong') || !x[2] || !x[3]) return;
          var k = x[0] + x[3] + Math.round(x[2]); if (!thay[k]) { thay[k] = 1; o.push({ ma: x[0], n: x[3], t: x[2] }); }
        });
      });
      return o;
    }));
  }
  window.ITCC_CHIA = function (ma, tu, den) {
    if (!tu || !den || den <= tu) return Promise.resolve(1);
    return doc().then(function (o) {
      var ng = {}, h = 1;
      o.forEach(function (x) { if (x.ma === ma && x.n > tu && x.n <= den) ng[x.n] = (ng[x.n] || 0) + x.t; });
      for (var n in ng) h *= 1 + ng[n] / 100;
      return h;
    });
  };
  // Số cơ bản của một mã trong thong-tin-ma.json (tính tại ngày gốc d.gia) đưa về ngày den
  window.ITCC_CHIA.quy = function (i, ma, tu, den) {
    return window.ITCC_CHIA(ma, tu, den).then(function (h) {
      if (h === 1 || !i) return i;
      var o = {}; for (var k in i) o[k] = i[k];
      if (o.cp) o.cp *= h; if (typeof o.eps === 'number') o.eps /= h; if (o.bvps) o.bvps /= h; if (o.ct) o.ct /= h;
      return o;
    });
  };
})();
