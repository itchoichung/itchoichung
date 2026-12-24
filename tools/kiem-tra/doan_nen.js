// Tự kiểm hàm chọn câu và chấm điểm của trò chơi Đoán nến (assets/doan-nen.js). Không cần trình duyệt.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/doan_nen.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const D = require(path.join(process.cwd(), 'assets/doan-nen.js'));
const bars = m => JSON.parse(fs.readFileSync(`assets/data/${m.toLowerCase()}.json`, 'utf8')).bars;
const ma = fs.readFileSync('assets/data/symbols.txt', 'utf8').split(/\s+/).filter(Boolean);

// 1) Dữ liệu thật: mỗi câu dựng ra phải khớp file giá khi tính lại từ ngày
let n = 0, coMa = 0;
for (const m of ma) {
  const b = bars(m), vt = new Map(b.map((x, i) => [x[0], i]));
  let co = false;
  for (const h of [1, -1]) for (const r of [0, 0.37, 0.999]) {
    const c = D.taoCau(m, b, h, () => r); if (!c) continue;
    co = true; n++;
    const i = vt.get(c.tu), j = vt.get(c.den), doi = b[j][4] / b[i - 1][4] - 1;
    assert.equal(j - i, 9, m + ': phải đúng 10 phiên đáp án');
    assert.ok(Math.abs(doi - c.doi) < 1e-12 && doi * h >= 0.02, m + ': mức thay đổi sai');
    assert.equal(c.nen.length, 70); assert.ok(Math.abs(c.nen[0].dong - 100) < 1e-9);
    const ma20 = k => b.slice(k - 19, k + 1).reduce((s, x) => s + x[4], 0) / 20 * 100 / b[i - 60][4];
    for (const k of [0, 30, 69]) assert.ok(Math.abs(c.nen[k].ma20 - ma20(i - 60 + k)) < 1e-6, m + ': MA20 sai');
    const doan = b.slice(i - 60 - 19, j + 1);
    assert.ok(doan.every(x => x[5] > 0), m + ': có phiên không khối lượng');
    for (let k = 1; k < doan.length; k++) assert.ok(Math.abs(doan[k][4] / doan[k - 1][4] - 1) <= 0.16, m + ': có phiên nhảy giá');
  }
  if (co) coMa++;
}
assert.ok(coMa > ma.length * 0.9, 'quá ít mã ra được câu: ' + coMa);

// 2) Dữ liệu dựng: đoạn xấu phải bị loại
const gia = (sl, f) => Array.from({ length: sl }, (_, i) => { const p = f(i); return [new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), p, p + 1, p - 1, p, 1000]; });
const tang = i => 1000 + i * 5;
assert.equal(D.viTri(gia(88, tang), 1).length, 0, 'mã 88 phiên phải bị bỏ');
assert.deepEqual(D.viTri(gia(89, tang), 1), [19]);
assert.equal(D.viTri(gia(89, tang), -1).length, 0);
assert.equal(D.viTri(gia(89, i => 1000 + i * 0.5), 1).length, 0, 'thay đổi dưới 2% phải bị bỏ');
const sua = f => { const b = gia(89, tang); f(b); return D.viTri(b, 1).length; };
assert.equal(sua(b => { b[40][5] = 0; }), 0, 'phiên không khối lượng');
assert.equal(sua(b => { for (let i = 41; i < 45; i++) b[i][4] = b[40][4]; }), 0, 'đứng giá 5 phiên');
assert.equal(sua(b => { for (let i = 41; i < 44; i++) b[i][4] = b[40][4]; }), 1, 'đứng giá 4 phiên vẫn dùng được');
assert.equal(sua(b => { for (let i = 50; i < 89; i++) for (let k = 1; k < 5; k++) b[i][k] *= 1.3; }), 0, 'nhảy giá');
assert.equal(sua(b => { for (let i = 50; i < 89; i++) b[i][0] = new Date(Date.parse(b[i][0]) + 13 * 864e5).toISOString().slice(0, 10); }), 0, 'nghỉ dài');

// 3) Chấm điểm
assert.equal(D.chuoiDai([1, 1, 0, 1, 1, 1, 0]), 3); assert.equal(D.chuoiDai([]), 0);
assert.equal(D.xsDongXu(0, 10), 1); assert.equal(D.xsDongXu(10, 10), 1 / 1024); assert.equal(D.xsDongXu(7, 10), 176 / 1024);
assert.deepEqual(D.congVan(null, [true, false, true]), { van: 1, cao: 2, chuoi: 1, dung: 2, cau: 3 });
assert.deepEqual(D.congVan({ van: 2, cao: 9, chuoi: 1, dung: 12, cau: 20 }, [true, true]), { van: 3, cao: 9, chuoi: 2, dung: 14, cau: 22 });
console.log(`Đoán nến: đạt (${n} câu thử từ ${coMa}/${ma.length} mã).`);
