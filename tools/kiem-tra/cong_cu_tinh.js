// Tự kiểm công thức trang Công cụ tính (assets/cong-cu-tinh.js) bằng ví dụ tính tay. Không cần trình duyệt.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/cong_cu_tinh.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const C = require(path.join(process.cwd(), 'assets/cong-cu-tinh.js'));
let n = 0;
const bang = (a, b, t) => { n++; assert.deepStrictEqual(a, b, `${t}: ra ${JSON.stringify(a)}, phải là ${JSON.stringify(b)}`); };
const gan = (a, b, t, s = 0.05) => { n++; assert.ok(Math.abs(a - b) <= s, `${t}: ra ${a}, phải là ${b}`); };
const ts = (tc, s) => { const r = C.tranSan(tc, s); return [r.tran, r.san]; };

// 1) Giá vốn: (1.000 × 30.000 + 500 × 27.000) ÷ 1.500 = 29.000; × 1,0015 = 29.043,5
let r = C.giaVon([[1000, 30000], [500, 27000]], 0.15);
bang([r.kl, r.tien, r.bq], [1500, 43500000, 29000], 'giá vốn'); gan(r.von, 29043.5, 'giá vốn gồm phí'); gan(r.phi, 65250, 'phí mua');

// 2) Lãi ròng: 33.000.000 − 49.500 − 33.000 − 30.000.000 − 45.000 = 2.872.500 (ví dụ bài Kiến thức 1.10). Hòa vốn 30.045 ÷ 0,9975 = 30.120,3
r = C.laiLo(30000, 33000, 1000, 0.15);
gan(r.lai, 2872500, 'lãi ròng'); gan(r.phi, 94500, 'phí'); gan(r.thue, 33000, 'thuế'); gan(r.hoa, 30120.3, 'hòa vốn');
bang([C.len(r.hoa, 'HOSE'), C.len(r.hoa, 'HNX')], [30150, 30200], 'đặt lệnh hòa vốn');
gan(C.laiLo(30000, r.hoa, 1000, 0.15).lai, 0, 'bán ở giá hòa vốn thì lãi 0', 0.01);
gan(C.laiLo(30000, 30000, 1000, 0.15).lai, -120000, 'mua bán cùng giá mất phí và thuế');

// 3) Số cổ phiếu: 2.000.000 ÷ 4.000 = 500 (ví dụ bài Kiến thức về cắt lỗ)
r = C.khoiLuong(1e8, 2, 50000, 46000, 0.15);
bang([r.kl, r.tien, r.lo, r.hetVon], [500, 25000000, 2000000, false], 'số cổ phiếu'); gan(r.loRong, 2000000 + 37500 + 34500 + 23000, 'lỗ kể cả phí thuế');
bang(C.khoiLuong(1e8, 2, 50000, 46100, 0.15).kl, 500, '512,8 làm tròn xuống lô 100');
r = C.khoiLuong(1e8, 5, 50000, 49000, 0.15); bang([r.kl, r.hetVon], [2000, true], '5.000 theo mức lỗ nhưng vốn chỉ đủ 2.000');
bang(C.khoiLuong(1e7, 1, 50000, 46000, 0.15).kl, 0, 'không đủ một lô');

// 4) Bước giá, trần, sàn
bang([9990, 10000, 49950, 50000].map(g => C.buocGia(g, 'HOSE')), [10, 50, 50, 100], 'bước giá HOSE');
bang([C.buocGia(9000, 'HNX'), C.buocGia(9000, 'UPCOM')], [100, 100], 'bước giá HNX, UPCoM');
bang(ts(48300, 'HOSE'), [51600, 44950], '51.681 và 44.919');
bang(ts(10000, 'HOSE'), [10700, 9300], 'hai đầu mốc 10.000');
bang(ts(10500, 'HOSE'), [11200, 9770], '11.235 bước 50; 9.765 bước 10');
bang(ts(9500, 'HOSE'), [10150, 8840], '10.165 bước 50; 8.835 bước 10');
bang(ts(53800, 'HOSE'), [57500, 50100], '57.566 và 50.034, bước 100');
bang(ts(53700, 'HOSE'), [57400, 49950], '57.459 bước 100; 49.941 bước 50');
bang(ts(15300, 'HNX'), [16800, 13800], '16.830 và 13.770');
bang(ts(15200, 'UPCOM'), [17400, 13000], '17.480 và 12.920');
bang(ts(500, 'UPCOM'), [600, 400], '575 và 425 làm tròn về 500 nên cộng trừ một bước');
bang(ts(100, 'UPCOM'), [200, 100], 'tham chiếu đúng một bước giá');
bang(ts(100, 'HOSE'), [110, 90], 'giá rất thấp trên HOSE');
// Số sàn công bố ngày 24/12/2026: DHC, CMG, BMI (HOSE), ACV, ABB (UPCoM)
[[29100, 31100, 27100, 'HOSE'], [21850, 23350, 20350, 'HOSE'], [11300, 12050, 10550, 'HOSE'], [33500, 38500, 28500, 'UPCOM'], [15200, 17400, 13000, 'UPCOM']]
  .forEach(x => bang(ts(x[0], x[3]), [x[1], x[2]], 'số sàn công bố, tham chiếu ' + x[0]));
// Mọi mã trong giao-dich.json: trần, sàn sàn công bố phải khớp (chừa 5% cho ngày có biên độ đặc biệt, mã đang chuyển sàn)
const doc = f => JSON.parse(fs.readFileSync('assets/data/' + f, 'utf8')).ma, g = doc('giao-dich.json'), t = doc('thong-tin-ma.json');
let co = 0, khop = 0;
for (const m in g) {
  const x = g[m].g, s = t[m] && t[m].san; if (!x || !['HOSE', 'HNX', 'UPCOM'].includes(s)) continue;
  co++; const k = ts(x[1], s); if (k[0] === x[2] && k[1] === x[3]) khop++; else console.log('  lệch', m, s, x.slice(0, 4), k);
}
console.log(`Trần, sàn khớp ${khop}/${co} mã trong giao-dich.json.`);
assert.ok(khop >= co * 0.95, 'trần, sàn lệch quá nhiều mã');

// 5) Giá sau chốt quyền
const cq = (...a) => C.sauQuyen(...a).gia;
bang(cq(33000, 1000, 10, 0, 0, 'HOSE'), 29100, 'DHC 24/12/2026 thật: 32.000 ÷ 1,1 = 29.090,9 → 29.100');
bang(cq(22550, 0, 10, 0, 0, 'HOSE'), 20500, 'CMG 23/12/2026 thật: 22.550 ÷ 1,1 = 20.500');
bang(cq(30000, 2000, 0, 0, 0, 'HOSE'), 28000, 'cổ tức tiền'); bang(cq(30000, 0, 20, 0, 0, 'HOSE'), 25000, 'thưởng 20%');
bang(cq(30000, 0, 0, 50, 15000, 'HOSE'), 25000, '(30.000 + 7.500) ÷ 1,5');
bang(cq(30000, 1000, 10, 20, 12000, 'HOSE'), 24150, '(29.000 + 2.400) ÷ 1,3 = 24.153,8');
bang(cq(30000, 1000, 10, 20, 12000, 'UPCOM'), 24200, 'cùng số, bước 100');
bang(cq(10200, 500, 0, 0, 0, 'HOSE'), 9700, 'qua mốc 10.000 dùng bước 10');
r = C.sauQuyen(12000, 0, 0, 50, 13000, 'HOSE'); bang([r.gia, r.boQuyen], [12000, true], 'giá phát hành cao hơn thị giá');
r = C.sauQuyen(12000, 1000, 10, 50, 10500, 'HOSE'); bang([r.gia, r.boQuyen], [10000, true], '10.500 cao hơn 11.000 ÷ 1,1 = 10.000');
bang(C.sauQuyen(10000, 10000, 0, 0, 0, 'HOSE'), null, 'cổ tức bằng giá');

// 6) Ký quỹ: nợ 15.000; 15.000 ÷ 0,65 = 23.076,9; 15.000 ÷ 0,7 = 21.428,6
r = C.kyQuy(30000, 50, 35, 30); gan(r.goi, 23076.9, 'giá bị gọi'); gan(r.xuLy, 21428.6, 'giá bị bán'); bang(r.dau, 50, 'tỷ lệ lúc mua');
gan((r.goi - 15000) / r.goi * 100, 35, 'thử lại: ở giá bị gọi, tỷ lệ đúng 35%', 1e-9);
gan(C.kyQuy(20000, 40, 40, 30).goi, 13333.3, '8.000 ÷ 0,6');

// 7) Đọc và viết số
bang(['30.000', '30000', '1.234.567', '1.234,5', '0,15', '7,5'].map(x => C.docSo(x)), [30000, 30000, 1234567, 1234.5, 0.15, 7.5], 'đọc số');
bang(['0.15', '0,15', '0.150', '35'].map(x => C.docSo(x, true)), [0.15, 0.15, 0.15, 35], 'đọc ô phần trăm');
bang(['abc', '-5', '1..2', ''].map(x => isNaN(C.docSo(x))), [true, true, true, true], 'từ chối chữ, số âm');
bang([C.so(1234.5, 1), C.so(-1234567), C.so(0.15, 4), C.so(-0.001, 2), C.so(1000, 2)], ['1.234,5', '−1.234.567', '0,15', '0', '1.000'], 'viết số');
console.log(`Công cụ tính: ${n} phép thử đều đạt.`);
