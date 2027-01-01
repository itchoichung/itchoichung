/* itchoichung — Biểu đồ tín hiệu & kịch bản giao dịch (trang Tín hiệu, chỉ admin).
   Chỉ đọc bảng kich_ban (các mức do máy chủ tính sẵn mỗi tối) và vẽ; không chứa cách tính.
   Gọi: ITCC_KB(phanTu, api, token). Trạng thái lưu trên địa chỉ trang: #ma=STB&pp=BOT&k=6T */
(function () {
  var MAU = { mua1: '#B85C00', mua2: '#1F5FBF', chot: '#0B7A35', cat: '#A50F15', UP: '#0B7A35', DN: '#D71920' };
  // Màu trên biểu đồ (dac-ta/tin-hieu.md mục 19): nến, khối lượng, MA, EMA, RSI, MACD trùng biểu đồ trang mã (bieu-do-ve.js). TOI: bản sáng hơn cho nền đen.
  var TOI = { '#B85C00': '#FF9F2E', '#1F5FBF': '#5AA9FF', '#0B7A35': '#26D980', '#A50F15': '#FF4D5A', '#D71920': '#FF4D5A', '#C62828': '#FF4D5A', '#111111': '#EDEDED', '#7B1FA2': '#C77DFF', '#8D6E63': '#D7A98C', '#C79A00': '#FFD600', '#5E9418': '#9BE15D' };
  var TANG = 'var(--tang)', GIAM = 'var(--giam)', VANG = 'var(--tham-chieu)';   // màu chữ trong HTML (màu nét biểu đồ vẫn lấy từ MAU)
  function toi() { return !!(window.itccToi && itccToi()); }
  function M(h) { return toi() && TOI[h] || h; }
  function MH(h) { return 'var(--kb-mau,' + M(h) + ')'; }   // màu ghi trong HTML: bọc var() để bộ đổi màu tối của trang không đổi thêm lần nữa
  // Phương pháp: thêm phương pháp mới ở máy nhà (kich_ban.py) là tự hiện trong danh sách, kể cả chưa có tên ở đây (hiện mã phương pháp)
  var PP = { BOT: 'Bot 3 lớp', MR: 'MACD + RSI', TANG: 'Tăng trưởng', GCMA: 'Giao cắt MA20 / MA50 · đang thử', SW: 'Sideway · đang thử', R2: 'Bắt nhịp hồi RSI(2) · đang thử', ST: 'Supertrend + ngành · đang thử', GX: 'MA50 cắt MA200 + ngành · đang thử', SEPA: 'SEPA · đang thử', EMA: 'EMA9 cắt EMA26 · đang thử', ICHI: 'Ichimoku · đang thử', P3: 'Hồi sau 3 phiên giảm · đã dừng', IBS: 'IBS thấp trong xu hướng tăng · đã dừng', GS: 'Giảm sâu 5 phiên · đang thử', DAY: 'Dò đáy · đang thử', XA: 'Xả đáy khối lượng lớn · đang thử', MA: 'Hồi về MA20 / MA50', NEN: 'Nền giá', FIBO: 'Fibonacci', RSI: 'RSI hồi' };
  var THAM_KHAO = ['MA', 'NEN', 'FIBO', 'RSI'];   // phương pháp tham khảo: cuối danh sách, nhóm riêng
  var DANG_THU = ['GCMA', 'SW', 'R2', 'ST', 'GX', 'SEPA', 'EMA', 'ICHI', 'P3', 'IBS', 'GS', 'DAY', 'XA'];
  var AN = window.ITCC_PP_AN || [];   // phương pháp ẩn khỏi bộ chọn (khai báo một chỗ ở auth.js); dữ liệu cũ của nó vẫn đọc được   // phương pháp đang chạy thử (vai trò Theo dõi): nhóm riêng trước Tham khảo
  var PP_NGAN = { BOT: 'Bot', GCMA: 'GC MA thử', MR: 'MACD RSI', SW: 'Sideway thử', TANG: 'Tăng trưởng', R2: 'RSI(2) thử', ST: 'Supertrend thử', GX: 'MA50/200 thử', SEPA: 'SEPA thử', EMA: 'EMA thử', ICHI: 'Ichimoku thử', P3: '3 phiên giảm', IBS: 'IBS', GS: 'Giảm sâu thử', DAY: 'Dò đáy thử', XA: 'Xả đáy thử', MA: 'MA', NEN: 'Nền', FIBO: 'Fibo', RSI: 'RSI' };
  var PP_MO = { BOT: 'Theo bộ lọc của bot', GCMA: 'MA20 so với MA50', MR: 'Giá so với MA50', SW: 'Theo bộ lọc của bot', TANG: 'Giá so với MA50', R2: 'Giá so với MA200', ST: 'Hướng Supertrend', GX: 'MA50 so với MA200', SEPA: 'Trend Template (8 điều kiện)', EMA: 'EMA9 so với EMA26', ICHI: 'Giá so với mây', P3: 'Giá so với MA200', IBS: 'Giá so với MA50, MA200', GS: 'Giá so với MA200', DAY: 'Giá so với MA200', XA: 'Nhịp bán tháo của thị trường', MA: 'Theo MA50', NEN: 'Theo MA50, MA200', FIBO: 'Theo MA50, MA200', RSI: 'Theo MA50, MA200' };
  // Nhóm tín hiệu của bảng lọc theo từng phương pháp (thứ tự = thứ tự tab). Phương pháp không có ở đây dùng NHOM.
  var NHOM_PP = { GCMA: [['MUA_SOM', 'Mua sớm'], ['MUA_GIA_TANG', 'Mua gia tăng'], ['DANG_GIU', 'Đang giữ'], ['CHO_GIAO_CAT', 'Chờ giao cắt'], ['BAN_SOM', 'Bán sớm'], ['BAN', 'Bán']],
    MR: [['MUA_SOM', 'Mua sớm'], ['MUA_GIA_TANG', 'Mua gia tăng'], ['DANG_GIU', 'Đang giữ'], ['BAN', 'Bán hết']],
    SW: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['BAN', 'Bán']],
    TANG: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['BAN', 'Bán']],
    R2: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['BAN', 'Bán']],
    P3: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['SAP_MUA', 'Sắp có'], ['BAN', 'Bán']],
    IBS: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['BAN', 'Bán']],
    GS: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['SAP_MUA', 'Sắp có'], ['BAN', 'Bán']],
    DAY: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['BAN', 'Bán']], XA: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['BAN', 'Bán']],
    ST: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['BAN', 'Bán']],
    GX: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['BAN', 'Bán']],
    SEPA: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['SAP_MUA', 'Gần pivot'], ['BAN', 'Bán']],
    EMA: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['SAP_MUA', 'Sắp cắt'], ['BAN', 'Bán']],
    ICHI: [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['SAP_MUA', 'Sắp cắt'], ['BAN', 'Bán']] };
  var MO_PP = {};   // giải thích luật: lấy từ them.luat do máy nhà ghi (chỉ admin đọc), không viết luật vào file công khai này
  var TT = {
    MUA: ['pos', 'Tín hiệu mua'], DANG_GIU: ['pos', 'Đang giữ'], CHO: ['mid', 'Chờ về vùng mua'],
    KHONG_DU_BIEN: ['mid', 'Không đủ biên lời'], THUNG_CAT_LO: ['neg', 'Đã thủng mức cắt lỗ'], BAN: ['neg', 'Tín hiệu bán'],
    KHONG_XU_HUONG: ['xam', 'Chưa có xu hướng tăng'], CHO_VUOT: ['mid', 'Chờ vượt nền'], KHONG_TIN_HIEU: ['xam', 'Không có tín hiệu'], THANH_KHOAN_THAP: ['xam', 'Thanh khoản thấp'],
    MUA_SOM: ['pos', 'Mua sớm'], MUA_GIA_TANG: ['pos', 'Mua gia tăng'], BAN_SOM: ['neg', 'Bán sớm (cảnh báo)'], CHO_GIAO_CAT: ['mid', 'Chờ giao cắt'],
    MUA_LAI: ['pos', 'Mua lại'], CHO_MUA_LAI: ['mid', 'Chờ mua lại'], BAN_MOT_PHAN: ['neg', 'Bán bớt'], SAP_MUA: ['mid', 'Sắp có tín hiệu mua']
  };
  var NHOM = [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['CHO', 'Chờ về vùng mua'], ['CHO_VUOT', 'Chờ vượt nền'], ['BAN', 'Tín hiệu bán']];
  var LOP = { UP: 'Uptrend', SIDE2: 'Sideway' };
  var KHUNG = { '3M': 63, '6M': 126, '1Y': 260 };
  // Chỉ báo kỹ thuật (công thức ở assets/chi-bao.js). loai: tb = đường trên biểu đồ giá, muc = mức ngang, phu = khung phụ bên dưới
  var CB_NHOM = [['tb', 'Đường trung bình'], ['muc', 'Dải và mức giá'], ['phu', 'Khung phụ (bên dưới biểu đồ)']];
  var CB = [
    { k: 'MA5', loai: 'tb', ten: 'MA5', mau: '#C79A00', n: 5, mo: 'Trung bình 5 phiên, bám giá rất sát' },
    { k: 'MA10', loai: 'tb', ten: 'MA10', mau: '#22AB94', n: 10, mo: 'Trung bình 10 phiên, xu hướng rất ngắn' },
    { k: 'MA20', loai: 'tb', ten: 'MA20', mau: '#E08A00', n: 20, mo: 'Trung bình 20 phiên (~1 tháng)' },
    { k: 'MA50', loai: 'tb', ten: 'MA50', mau: '#2962FF', n: 50, mo: 'Trung bình 50 phiên (~1 quý), xu hướng trung hạn' },
    { k: 'MA100', loai: 'tb', ten: 'MA100', mau: '#787B86', n: 100, mo: 'Trung bình 100 phiên (~nửa năm)' },
    { k: 'MA150', loai: 'tb', ten: 'MA150', mau: '#5E9418', n: 150, mo: 'Trung bình 150 phiên (~7 tháng), SEPA dùng' },
    { k: 'MA200', loai: 'tb', ten: 'MA200', mau: '#9C27B0', n: 200, mo: 'Trung bình 200 phiên (~1 năm), xu hướng dài hạn' },
    { k: 'EMA9', loai: 'tb', ten: 'EMA9', mau: '#22AB94', n: 9, ema: true, mo: 'Trung bình hàm mũ 9 phiên, bám giá nhanh (bot dùng)' },
    { k: 'EMA26', loai: 'tb', ten: 'EMA26', mau: '#EC407A', n: 26, ema: true, mo: 'Trung bình hàm mũ 26 phiên (bot dùng)' },
    { k: 'BB', loai: 'muc', ten: 'Bollinger (20, 2)', mau: '#8E8E93', mo: 'MA20 ± 2 độ lệch chuẩn: dải hẹp lại thường báo trước một nhịp biến động mạnh' },
    { k: 'ST', loai: 'muc', ten: 'Supertrend (10, 3)', mau: '#0B7A35', mo: 'Đường xanh dưới giá là xu hướng tăng, đường đỏ trên giá là xu hướng giảm' },
    { k: 'ICHI', loai: 'muc', ten: 'Ichimoku (9, 26, 52)', mau: '#2962FF', mo: 'Giá trên mây là xu hướng tăng, dưới mây là xu hướng giảm; hai mép mây vẽ nét đứt, là vùng hỗ trợ và kháng cự' },
    { k: 'D52', loai: 'muc', ten: 'Đỉnh, đáy 52 tuần', mau: '#8D6E63', mo: 'Giá cao nhất và thấp nhất 250 phiên gần nhất' },
    { k: 'HTKC', loai: 'muc', ten: 'Hỗ trợ, kháng cự', mau: '#0B7A35', mo: 'Tự tìm từ các đỉnh, đáy cũ gần nhau (±1,5%): 2 vùng gần nhất trên và dưới giá' },
    { k: 'FIB', loai: 'muc', ten: 'Fibonacci', mau: '#7B1FA2', mo: 'Các mức hồi 23,6% – 78,6% của đợt sóng lớn nhất 6 tháng' },
    { k: 'RSI', loai: 'phu', ten: 'RSI (14)', mau: '#7E57C2', mo: 'Sức mạnh giá: trên 70 là quá mua, dưới 30 là quá bán' },
    { k: 'RSI2', loai: 'phu', ten: 'RSI (2)', mau: '#7E57C2', mo: 'RSI rất ngắn: dưới 10 là quá bán, trên 90 là quá mua' },
    { k: 'MACD', loai: 'phu', ten: 'MACD (12, 26, 9)', mau: '#2962FF', mo: 'Động lượng: MACD cắt lên đường tín hiệu là động lượng tăng' },
    { k: 'STO', loai: 'phu', ten: 'Stochastic (14, 3, 3)', mo: 'Vị trí giá trong biên 14 phiên: trên 80 quá mua, dưới 20 quá bán' },
    { k: 'ADX', loai: 'phu', ten: 'ADX (14)', mo: 'Độ mạnh xu hướng: ADX trên 20–25 là có xu hướng; +DI trên −DI là xu hướng tăng' },
    { k: 'OBV', loai: 'phu', ten: 'OBV', mo: 'Dòng tiền theo khối lượng: OBV đi lên cùng giá là xu hướng được xác nhận' },
    { k: 'MFI', loai: 'phu', ten: 'MFI (14)', mo: 'RSI có tính khối lượng: trên 80 quá mua, dưới 20 quá bán' }
  ];
  var CB_K = {}; CB.forEach(function (c) { CB_K[c.k] = c; });
  try {   // màu người xem đã tự chọn ở biểu đồ trang mã (cùng máy) thì dùng luôn ở đây
    (JSON.parse(localStorage.getItem('itcc_bd_chi_bao')).ds || []).forEach(function (x) {
      var c = CB_K[x.loai.toUpperCase() + (x.ky || '')]; if (c && /^#[0-9a-f]{6}$/i.test(x.mau)) c.mau = x.mau;
    });
  } catch (e) {}
  CB_K.RSI2.mau = CB_K.RSI.mau;
  // Chỉ báo của từng phương pháp: chọn phương pháp nào thì chỉ hiện đúng nhóm này (Hưng 24/12/2026); bật thêm bằng nút Chỉ báo, đổi phương pháp thì về lại nhóm
  var CB_PP = { BOT: ['EMA9', 'EMA26'], GCMA: ['MA20', 'MA50'], MR: ['MA50', 'RSI', 'MACD'], SW: ['EMA9'], TANG: ['MA50', 'MA200'], R2: ['MA5', 'MA200', 'RSI2'], P3: ['MA5', 'MA200'], IBS: ['MA50', 'MA200'], GS: ['MA5', 'MA200'], DAY: ['MA20', 'MA50', 'RSI'], XA: ['MA20'], ST: ['MA50', 'ST'], GX: ['MA50', 'MA200'], SEPA: ['MA50', 'MA150', 'MA200'], EMA: ['EMA9', 'EMA26', 'MA50'], ICHI: ['ICHI'], MA: ['MA20', 'MA50'], NEN: ['MA20', 'MA50'], FIBO: ['MA50', 'FIB'], RSI: ['MA50', 'RSI'] };
  // Mã penny (dưới 10.000 đ) đã bị loại ngay khi ghi bảng, trừ vài mã lớn, thanh khoản tốt bị kéo xuống do thị trường: bảng hiện mọi dòng có trong dữ liệu
  // Các mức kịch bản (mã cột, tên, màu, kiểu nét). 'gv' = giá vốn bình quân của vị thế đang giữ (them.vt.gia_von), không phải cột của bảng.
  var MUC = [['chot_loi', 'Chốt lời', MAU.chot, 0], ['gv', 'Giá vốn', '#111111', 1], ['mua1', 'Mua 1', MAU.mua1, 0], ['mua2', 'Mua 2', MAU.mua2, 0], ['cat_loi1', 'Cắt lỗ 1', MAU.cat, 0], ['cat_loi2', 'Cắt lỗ 2', MAU.cat, 2],
    ['pivot', 'Pivot (đỉnh nền)', '#7B1FA2', 2], ['day_nen', 'Đáy nền', '#8D6E63', 2], ['cao_truoc', 'Cao phiên trước (mức bán)', MAU.chot, 2]];   // pivot, day_nen: chỉ SEPA (them.pivot, them.day_nen); cao_truoc: chỉ IBS (them.cao_truoc)
  var TT_VACH = { MUA_SOM: 'Mua sớm', MUA_GIA_TANG: 'Mua thêm', MUA_LAI: 'Mua lại', BAN_SOM: 'Cảnh báo', BAN_MOT_PHAN: 'Bán bớt', CHO_MUA_LAI: 'Đã bán một nửa' };   // chữ ngắn trên nến
  function vtCua(r) { return r && r.them && r.them.vt && r.them.vt.gia_von ? r.them.vt : null; }
  // Lệnh vừa bán / chờ bán (them.lenh_ban, máy nhà gắn cho dòng BAN): loại bán, giá mua, giá bán, lãi/lỗ, câu giải thích
  function banCua(r) { return r && r.trang_thai === 'BAN' && r.them && r.them.lenh_ban && r.them.lenh_ban.gia_mua ? r.them.lenh_ban : null; }
  function ttCua(r) {   // nhãn trạng thái: dòng bán ghi theo lý do (Cắt lỗ / Chốt lời / Bán theo tín hiệu…) thay cho "Tín hiệu bán"
    var b = banCua(r); if (b && b.ten) return [b.loai === 'chot_loi' ? 'pos' : 'neg', b.ten];
    return TT[r.trang_thai] || ['xam', r.trang_thai];
  }
  function soLanMua(v) { var m = v && /^(\d+) lần mua/.exec(v.ty_trong || ''); return m ? +m[1] : 1; }
  // Giá của từng mức cho một dòng kịch bản. Giá vốn chỉ vẽ riêng khi khác Mua 1 (mua nhiều lần, hoặc Mua 1 là điểm mua thêm hôm nay).
  function giaMuc(r, k) {
    if (!r) return null;
    if (k === 'cao_truoc') return r.phuong_phap === 'IBS' && r.them && r.them.cao_truoc != null ? +r.them.cao_truoc : null;
    if (k === 'pivot' || k === 'day_nen') return r.phuong_phap === 'SEPA' && r.them && r.them[k] != null ? +r.them[k] : null;
    if (k === 'gv') { var v = vtCua(r), m1 = giaMuc(r, 'mua1'); return v && !(m1 != null && Math.abs(v.gia_von / m1 - 1) < 0.002) ? +v.gia_von : null; }
    var b = banCua(r);   // dòng bán: vẽ mức của lệnh vừa bán (giá mua, Đỉnh 1 của Sideway, mức cắt lỗ)
    if (b && r[k] == null) {
      if (k === 'mua1') return +b.gia_mua;
      if (k === 'cat_loi1' && b.cat) return +b.cat;
      if (k === 'chot_loi' && r.phuong_phap === 'SW' && r.them.sw) return +r.them.sw.dinh1;
    }
    return r[k] == null ? null : +r[k];
  }
  function tenMuc(r, k) {
    var v = vtCua(r);
    if (banCua(r) && r[k] == null) { if (k === 'mua1') return 'Giá mua'; if (k === 'chot_loi' && r.phuong_phap === 'SW') return 'Đỉnh 1 (chốt lời)'; }
    if (k === 'mua1' && v) return giaMuc(r, 'gv') == null ? 'Giá mua' : (r.ngay_tin_hieu && r.ngay_tin_hieu > v.ngay_mua && /^MUA/.test(r.trang_thai) ? 'Mua thêm' : 'Mua lần đầu');
    if (k === 'cat_loi1' && r.cat_loi2 == null) return 'Cắt lỗ';
    return (MUC.find(function (m) { return m[0] === k; }) || [0, k])[1];
  }
  var nf = new Intl.NumberFormat('vi-VN');
  function so(x) { return x == null || isNaN(x) ? '—' : nf.format(Math.round(x)); }
  function pt(x, n) { return (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(n == null ? 1 : n).replace('.', ',') + '%'; }
  function ngay(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ngayGon(s, moc) { return s ? ngay(s).slice(0, s.slice(0, 4) === String(moc).slice(0, 4) ? 5 : 10) : ''; }   // bỏ năm khi cùng năm với phiên đang xem
  function tStr(t) { return typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); }
  function phienSau(s, n) {   // n phiên giao dịch (bỏ thứ 7, chủ nhật) sau ngày s
    var d = new Date(s + 'T00:00:00Z'), o = [];
    while (o.length < n) { d.setUTCDate(d.getUTCDate() + 1); var w = d.getUTCDay(); if (w && w < 6) o.push(d.toISOString().slice(0, 10)); }
    return o;
  }

  // Khung vừa một màn hình: --kb-tru là phần đã bị chiếm phía trên .kb-dk (đầu trang, tab…), trang đặt lại được; 89px là .kb-dk và thanh vẽ; --kb-tb-cao, --kb-song-cao là hàng cảnh báo và dòng giá trong phiên khi có;
  // khung chỉ báo phụ (--kb-so-phu khung) lấy chỗ từ biểu đồ giá, biểu đồ giá không thấp hơn 340px.
  var CSS = '.kb{--kb-tru-that:var(--kb-tru,182px);position:relative;display:flex;flex-direction:column;gap:8px}' +
    '.kb-dk{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.kb-tim{flex:0 1 160px;min-width:0;height:40px;box-sizing:border-box;border:1px solid var(--vien-dam);border-radius:var(--bo-o);padding:0 12px;font:inherit;font-weight:700;text-transform:uppercase;background:var(--mat);color:var(--chu)}' +
    '.kb-tim:focus{outline:2px solid var(--muc);outline-offset:1px}' +
    '.kb-seg{display:inline-flex;box-sizing:border-box;border:1px solid var(--vien-dam);border-radius:var(--bo-o);overflow:hidden;height:40px}' +
    '.kb-seg button{border:0;background:var(--mat);font:inherit;font-size:var(--co-14);font-weight:600;color:var(--chu-phu);padding:0 12px;cursor:pointer;min-width:44px}' +
    '.kb-seg button+button{border-left:1px solid var(--vien)}.kb-seg button[aria-pressed="true"]{background:var(--nhan);color:var(--nhan-chu)}.kb-seg button:focus-visible{outline-offset:-3px}.kb-seg button[aria-pressed="true"]:focus-visible{outline-color:var(--nhan-chu)}' +
    '.kb-bat{display:inline-flex;align-items:center;gap:6px;height:40px;box-sizing:border-box;padding:0 10px;border:1px solid var(--vien-dam);border-radius:var(--bo-o);background:var(--mat);color:var(--chu);font:inherit;font-size:var(--co-14);font-weight:600;cursor:pointer;user-select:none;white-space:nowrap}.kb-bat input{width:16px;height:16px;margin:0;accent-color:var(--muc);flex:none}' +
    '.kb-bat:hover{border-color:var(--chu-phu)}.kb-vni{font-weight:700}' +
    '.kb-co{display:flex;overflow-x:auto;scrollbar-width:none;padding:2px}.kb-co::-webkit-scrollbar{display:none}' +
    '.kb-nhom{display:flex;align-items:center;gap:8px;flex:none}.kb-nhom>span{font-size:var(--co-12);font-weight:600;color:var(--chu-phu);white-space:nowrap}' +
    '.kb-nhom>div{display:flex;gap:6px}' +
    '.kb-chip{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px;border:1px solid var(--vien-dam);border-radius:var(--bo-tron);background:var(--mat);color:var(--chu);font:inherit;font-size:var(--co-14);font-weight:700;cursor:pointer;white-space:nowrap}' +
    '.kb-chip small{font-weight:500;color:var(--chu-phu);font-size:var(--co-12)}.kb-chip:hover{border-color:var(--chu-phu)}.kb-chip[aria-pressed="true"]{border-color:var(--nhan);background:var(--nhan);color:var(--nhan-chu)}.kb-chip[aria-pressed="true"] small{color:inherit}' +
    '.kb-cham{width:8px;height:8px;border-radius:50%;flex:none}' +
    '.kb-the{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--vien);border:1px solid var(--vien);border-radius:var(--bo-the);overflow:hidden}' +
    '.kb-the>div{background:var(--mat);padding:7px 10px;display:flex;flex-direction:column;gap:1px;min-width:0}.kb-the>div:last-child:nth-child(odd){grid-column:1/-1}' +
    '.kb-the>.kb-sepa{position:relative;grid-column:1/-1}.kb-sepa ul{list-style:none;margin:4px 0 0;padding:0;display:grid;gap:3px;font-size:var(--co-13);color:var(--chu)}' +
    '.kb-sepa li i{font-style:normal;font-weight:700;display:inline-block;width:16px}.kb-sepa li.dat i{color:var(--tang)}.kb-sepa li.chua{color:var(--giam)}.kb-sepa .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    '.kb-the span{font-size:var(--co-12);color:var(--chu-phu);line-height:1.35}.kb-the b{font-size:var(--co-15);line-height:1.35;font-variant-numeric:tabular-nums}.kb-the small{font-size:var(--co-12);line-height:1.35;color:var(--chu-phu)}.kb-the small:empty{display:none}' +
    '.kb-dau{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.kb-dau h3{margin:0;font-size:var(--co-20);line-height:1.3;font-weight:700}.kb-dau .sub{margin:0;font-size:var(--co-13)}' +
    '.kb-ghi{font-size:var(--co-12);line-height:1.45;color:var(--chu-phu);margin:0}' +
    '.kb-moi{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:var(--co-12);line-height:1.35;color:var(--chu-phu)}.kb-chep{flex:none;height:32px;padding:0 12px;border:1px solid var(--muc);border-radius:var(--bo-tron);background:var(--mat);color:var(--chu);font:inherit;font-size:var(--co-13);font-weight:700;cursor:pointer}.kb-chep:hover{background:var(--mat-2)}.kb-chep.xong{background:var(--xanh-nen);border-color:var(--tang);color:var(--xanh-dam)}' +
    '.kb-ttt{margin:0;font-size:var(--co-14);color:var(--chu)}.kb-ttt b{padding:1px 8px;border-radius:var(--bo-tron);font-weight:600}.kb-ttt .tt-M{background:var(--xanh-nen);color:var(--xanh-dam)}.kb-ttt .tt-N{background:var(--cam-nen);color:var(--tham-chieu)}.kb-ttt .tt-Y{background:var(--do-nen-2);color:var(--do-dam)}.kb-ttt span{color:var(--chu-phu);font-size:var(--co-13)}' +
    '.kb-bd{position:relative;box-sizing:border-box;--kb-tru-phu:calc(var(--kb-so-phu,0)*110px + min(var(--kb-so-phu,0),1)*26px);' +
      'height:clamp(340px,calc(100vh - var(--kb-tru-that) - 89px - var(--kb-tb-cao,0px) - var(--kb-song-cao,0px) - var(--kb-tru-phu)),820px);height:clamp(340px,calc(100dvh - var(--kb-tru-that) - 89px - var(--kb-tb-cao,0px) - var(--kb-song-cao,0px) - var(--kb-tru-phu)),820px);border:1px solid var(--vien);border-radius:var(--bo-the);overflow:hidden}' +
    '.kb-cg{position:absolute;left:10px;top:8px;z-index:3;font-size:var(--co-12);line-height:1.5;color:var(--chu);background:color-mix(in srgb,var(--trang) 85%,transparent);padding:4px 8px;border-radius:6px;pointer-events:none;font-variant-numeric:tabular-nums;max-width:calc(100% - 90px)}' +
    '.kb-cg b{font-size:var(--co-13)}.kb-cg i{font-style:normal;display:inline-block;width:10px;height:2px;vertical-align:middle;margin:0 4px 0 8px}' +
    '.kb-vung{position:absolute;pointer-events:none;background:rgba(232,117,10,.12);border-top:1px dashed rgba(232,117,10,.6);border-bottom:1px dashed rgba(31,95,191,.6);display:none;z-index:2}' +
    '.kb-thang{display:flex;flex-direction:column;border:1px solid var(--vien);border-radius:var(--bo-the);overflow:hidden;flex:none;font-size:var(--co-14)}' +
    '.kb-thang>div{display:grid;grid-template-columns:minmax(0,1fr) auto 68px;gap:6px;align-items:center;padding:5px 10px;border-top:1px solid var(--vien);line-height:1.35;font-variant-numeric:tabular-nums}' +
    '.kb-thang>div:first-child{border-top:0}.kb-thang .gia-ht{background:var(--mat-2)}' +
    '.kb-thang .ten{display:flex;align-items:center;gap:8px;min-width:0}.kb-thang .ten>span:last-child{min-width:0}.kb-thang .ten small{margin-left:6px;font-size:var(--co-12);color:var(--chu-phu)}' +
    '.kb-thang .gia{font-weight:700;text-align:right}.kb-thang .kc{text-align:right;font-weight:600;color:var(--chu-phu);white-space:nowrap}' +
    '.kb-thang>div.kb-th-dau{background:var(--nen-dau-bang);padding-top:4px;padding-bottom:4px;font-size:var(--co-12);font-weight:600;color:var(--chu-phu);line-height:1.25}.kb-th-dau span:not(:first-child){text-align:right}' +
    '.kb-vach{width:14px;height:3px;border-radius:2px;flex:none}' +
    '.tag.xam{background:var(--vien-nhat-2);color:var(--chu-4)}' +
    '.kb-ve{position:absolute;right:88px;bottom:36px;z-index:4;display:none;height:32px;padding:0 12px;border:1px solid var(--nhan);border-radius:var(--bo-tron);background:var(--nhan);color:var(--nhan-chu);font:inherit;font-size:var(--co-13);font-weight:600;cursor:pointer;box-shadow:var(--bong-noi)}' +
    '.kb-cb{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:var(--bo-o);font-size:var(--co-13);font-weight:600}' +
    '.kb-cb.chot,.kb-cb.vuot{background:var(--xanh-nen);color:var(--xanh-dam)}.kb-cb.cat{background:var(--do-nen-2);color:var(--do-dam)}.kb-cb.vung{background:var(--cam-nen);color:var(--tham-chieu)}' +
    '.kb-song{margin:0;font-size:var(--co-12);line-height:16px;color:var(--chu-phu)}.kb-song b{color:var(--tang)}' +
    '.kb-cbn[aria-expanded="true"],.kb-ss[aria-expanded="true"],.kb-dv[aria-pressed="true"]{border-color:var(--muc);box-shadow:inset 0 0 0 1px var(--muc)}' +
    '.kb-ss .kb-dem:empty{display:none}.kb-ssbao{margin:0;font-size:var(--co-13);color:var(--chu-phu)}.kb-ssbao[hidden]{display:none}.kb-trai>.dv-bang{margin-top:8px}' +
    '.kb-dem{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:20px;height:20px;padding:0 5px;border-radius:var(--bo-tron);background:var(--nhan);color:var(--nhan-chu);font-size:var(--co-12)}' +
    '.kb-cbm{position:fixed;z-index:70;box-sizing:border-box;width:360px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;background:var(--mat);color:var(--chu);border:1px solid var(--vien-dam);border-radius:var(--bo-the);box-shadow:var(--bong-noi);padding:14px;display:flex;flex-direction:column;gap:12px}' +
    '.kb-cbm[hidden]{display:none}.kb-cbm h4{margin:0 0 6px;font-size:var(--co-12);font-weight:700;color:var(--chu-phu)}' +
    '.kb-cbm .o{display:grid;grid-template-columns:1fr 1fr;gap:2px 10px}.kb-cbm .o.mot{grid-template-columns:1fr}' +
    '.kb-cbm label{display:flex;align-items:center;gap:8px;min-height:34px;font-size:var(--co-14);cursor:pointer;border-radius:var(--bo-o);padding:0 6px}.kb-cbm label:hover{background:var(--mat-2)}.kb-cbm .mot label{align-items:flex-start;padding:6px}.kb-cbm .mot input{margin-top:2px}.kb-cbm label small{display:block;font-size:var(--co-12);color:var(--chu-phu);line-height:1.35;margin-top:1px}' +
    '.kb-cbm input{width:16px;height:16px;accent-color:var(--muc);flex:none}.kb-cbm .v{width:14px;height:3px;border-radius:2px;flex:none}' +
    '.kb-cbm .cuoi{display:flex;gap:8px;position:sticky;bottom:-14px;margin-bottom:-14px;background:var(--mat);border-top:1px solid var(--vien);padding:10px 0 14px}.kb-cbm .cuoi button{flex:1;min-height:36px;border:1px solid var(--vien-dam);border-radius:var(--bo-o);background:var(--mat);color:var(--chu);font:inherit;font-size:var(--co-13);font-weight:600;cursor:pointer}' +
    '.kb-cbm .cuoi button:hover{border-color:var(--muc)}.kb-cbm p{margin:0;font-size:var(--co-12);color:var(--chu-phu)}' +
    '.kb-phu{display:flex;flex-direction:column;border:1px solid var(--vien);border-top:0;border-radius:0 0 var(--bo-the) var(--bo-the);overflow:hidden}.kb-phu:empty{display:none}' +
    '.kb .kb-bd.co-phu{border-radius:var(--bo-the) var(--bo-the) 0 0}.kb .vl-thanh+.kb-ssct+.kb-bd,.kb .vl-thanh+.kb-bd{border-radius:0 0 var(--bo-the) var(--bo-the)}.kb .vl-thanh~.kb-bd.co-phu{border-radius:0}' +
    '.kb-nm{position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden}.kb-nm span{position:absolute;transform:translateY(-100%);font-size:var(--co-12);font-weight:600;line-height:14px;padding:0 4px;background:color-mix(in srgb,var(--trang) 85%,transparent);border-radius:3px;white-space:nowrap}' +
    '.kb-nhan{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden}.kb-nhan span{position:absolute;height:18px;line-height:18px;font-size:var(--co-12);font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}' +
    '.kb-nhan .t{padding:0 5px;background:color-mix(in srgb,var(--trang) 90%,transparent);border-radius:3px}.kb-nhan .g{right:0;box-sizing:border-box;padding:0 6px;text-align:left;border-radius:2px 0 0 2px}' +
    '.kb-khung{display:grid;grid-template-columns:minmax(0,1fr) 312px;gap:12px;scroll-margin-top:calc(var(--cao-dau) + 104px)}.kb-trai{display:flex;flex-direction:column;min-width:0;align-self:start}' +
    // máy tính: thẻ cao đúng bằng cột biểu đồ (height:0 + min-height:100%), dài hơn thì cuộn trong thẻ, dòng Chép tóm tắt ghim đáy
    '.kb .kb-phai{display:flex;flex-direction:column;gap:8px;min-width:0;position:static;height:0;min-height:100%;overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain}.kb-phai>*{flex:none}' +
    '.kb-tom,.kb-cuoi{display:flex;flex-direction:column;gap:8px}.kb-tom .sub{margin:0}.kb-cuoi:empty{display:none}.kb-cuoi{display:contents}.kb-cuoi .kb-moi{position:sticky;bottom:0;margin-top:auto;padding:6px 0 2px;background:var(--trang)}.kb-phai.con .kb-moi{border-top:1px solid var(--vien);box-shadow:0 -14px 12px -10px color-mix(in srgb,var(--chu) 22%,transparent)}.kb-o:empty,.kb-the:empty,.kb-bve{display:none}' +
    '.kb-khong{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;background:var(--trang);color:var(--chu-phu);font-size:var(--co-15);text-align:center}.kb-khong[hidden]{display:none}.kb-khong p{margin:0}' +
    '.kb-cac{border:1px solid var(--vien);border-radius:var(--bo-the);overflow:hidden}.kb-cac button{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:32px;border:0;background:var(--mat);padding:3px 6px 3px 10px;font:inherit;font-size:var(--co-13);color:var(--chu);text-align:left;cursor:pointer}.kb-cac button+button{border-top:1px solid var(--vien)}.kb-cac button:hover{background:var(--mat-2)}.kb-cac button b{min-width:0;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kb-cac button[aria-pressed=true]{background:var(--mat-2);box-shadow:inset 3px 0 0 var(--muc)}.kb-cac button[aria-pressed=true] b{font-weight:700}.kb-cac button:focus-visible{outline:2px solid var(--muc);outline-offset:-2px}.kb-cac .tag{font-size:var(--co-12);flex:none}' +
    '.kb-kp{position:relative;box-sizing:border-box;height:110px;border-top:1px solid var(--vien)}.kb-kp:first-child{border-top:0}.kb-kp.cuoi{height:136px}' +
    '.kb-kp .kb-cg{top:4px;padding:2px 6px}.kb-kp .x{position:absolute;right:84px;top:4px;z-index:4;display:flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--chu-phu);cursor:pointer}.kb-kp .x:hover{background:var(--mat-2);color:var(--chu)}' +
    '.kb-ppc{height:40px;border:1px solid var(--vien-dam);border-radius:var(--bo-o);padding:0 34px 0 12px;font:inherit;font-size:var(--co-14);font-weight:700;background:var(--mat);color:var(--chu);max-width:100%}' +
    '.kb-ppc:focus{outline:2px solid var(--muc);outline-offset:1px}' +
    '.kb-loc{display:flex;flex-direction:column;gap:8px;border:1px solid var(--vien);border-radius:var(--bo-the);padding:12px}' +
    '.kb-loc-dau{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}.kb-loc-pp{display:flex;align-items:center;gap:8px;font-size:var(--co-13);font-weight:600;color:var(--chu-phu);min-width:0;max-width:100%}.kb-loc-pp span{white-space:nowrap}.kb-loc-pp .kb-ppc{height:36px;font-size:var(--co-13);min-width:0;flex:1 1 auto}' +
    '.kb-loc .mo{font-size:var(--co-12);color:var(--chu-phu);line-height:1.5}.kb-loc .mo summary{cursor:pointer;font-weight:600;color:var(--chu);width:max-content}.kb-loc .mo p{margin:4px 0 0}' +
    '.kb-tab{display:flex;gap:6px;flex-wrap:wrap}.kb-tab button{height:32px;padding:0 12px;border:1px solid var(--vien-dam);border-radius:var(--bo-tron);background:var(--mat);font:inherit;font-size:var(--co-13);font-weight:600;color:var(--chu);cursor:pointer;white-space:nowrap}' +
    '.kb-tab button[aria-pressed="true"]{background:var(--nhan);border-color:var(--nhan);color:var(--nhan-chu)}.kb-tab button:disabled{opacity:.45;cursor:default}.kb-tab i{font-style:normal;margin-left:4px}' +
    '.kb-bang{overflow:auto;max-height:360px;border-top:1px solid var(--vien)}' +
    '.kb-bang table{width:100%;border-collapse:collapse;font-size:var(--co-13);font-variant-numeric:tabular-nums}' +
    '.kb-bang th{position:sticky;top:0;background:var(--nen-dau-bang);text-align:right;font-size:var(--co-12);font-weight:600;color:var(--chu-phu);padding:8px 10px;white-space:nowrap;z-index:1}' +
    '.kb-bang td{padding:8px 10px;border-top:1px solid var(--vien);text-align:right;white-space:nowrap}.kb-bang th:first-child,.kb-bang td:first-child,.kb-bang .tr{text-align:left}' +
    '.kb-bang td.gc{white-space:normal;min-width:220px;color:var(--chu-phu);font-size:var(--co-12);text-align:left}' +
    '.kb-bang tbody tr{cursor:pointer}.kb-bang tbody tr:hover{background:var(--mat-2)}.kb-bang tbody tr[aria-selected="true"]{background:var(--mat-2);box-shadow:inset 3px 0 0 var(--muc)}' +
    '.kb-bang td b{font-size:var(--co-14)}.kb-bang .tag{font-size:var(--co-12)}.kb-rong{padding:16px 4px;font-size:var(--co-13);color:var(--chu-phu);margin:0}' +
    '.kb .kb-vethanh{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.kb .kb-vethanh>*{flex:none}.kb .kb-vethanh .vl-tt{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kb .kb-ssct:not([hidden])~.kb-bd{--kb-tru-that:calc(var(--kb-tru,182px) + 32px)}' +
    '@media (min-width:641px){.kb>.kb-ssbang:not([hidden]){position:absolute;top:48px;left:0;z-index:20;box-shadow:var(--bong-noi)}}' +
    '.kb-co:empty,.kb-song:empty{display:none}.kb-co:not(:empty)~.kb-khung{--kb-tb-cao:44px}.kb-song:not(:empty)~.kb-khung{--kb-song-cao:24px}' +
    '@media (max-width:1023px){.kb-khung{grid-template-columns:minmax(0,1fr)}.kb-bd{max-height:max(340px,55vh)}.kb .kb-phai{height:auto;min-height:0;overflow:visible}.kb-cuoi .kb-moi{position:static}}' +
    '@media (min-width:1024px) and (max-width:1199px){.kb .kb-vethanh .vl-nut{width:28px}}@media (min-width:641px) and (max-width:1199px){.kb .kb-vethanh .vl-tt:not(.loi){display:none}}' +
    '@media (max-width:640px){.kb-dk{gap:8px 4px}.kb-tim{flex:1 1 96px;min-width:96px;padding:0 7px;height:44px;font-size:var(--co-16)}.kb-bat{height:44px}.kb-seg{height:auto}.kb-seg button{height:44px;padding:0 8px;font-size:var(--co-13)}.kb-bat{justify-content:center;padding:0 3px;font-size:var(--co-13);gap:4px}.kb-bve{display:inline-flex;min-width:44px}.kb:not(.ve-mo) .kb-vethanh{display:none}.kb:not(.ve-mo) .vl-thanh+.kb-ssct[hidden]+.kb-bd:not(.co-phu){border-radius:var(--bo-the)}.kb-bve[aria-expanded="true"]{border-color:var(--muc);box-shadow:inset 0 0 0 1px var(--muc)}.kb .kb-vethanh .vl-mau{position:relative;margin:0 11px}.kb .kb-vethanh .vl-mau::after{content:"";position:absolute;inset:-15px}.kb-dk>.kb-bat:not(.kb-vni){flex:1 1 auto;position:relative}.kb-bat .kb-dem{position:absolute;top:-6px;right:-3px;min-width:18px;height:18px;padding:0 4px}' +
    '.kb .kb-vethanh .vl-tt{flex:none}.kb .kb-vethanh .vl-nut{width:44px;height:44px}.kb-chip{height:44px}' +
    '.kb-bd{--kb-tru-phu:0px;height:var(--kb-cao-hep,clamp(340px,44vh,420px))}.kb-kp .x{right:78px;top:0;width:44px;height:44px}.kb-cg{max-width:calc(100% - 70px)}.kb-ohl{display:none}.kb-ve{height:44px}' +
    '.kb-cac button,.kb-cbm label,.kb-cbm .cuoi button{min-height:44px}.kb-chep,.kb-tab button{height:44px}.kb-thang>div{padding:8px 12px}' +
    '.kb-ppc,.kb-loc-pp .kb-ppc{flex:1 1 100%;height:44px;font-size:var(--co-16)}.kb-loc-pp{flex:1 1 100%}.kb-loc-pp .kb-ppc{flex:1 1 0}.kb-loc-dau .kb-tab{flex:1 1 100%}.kb-tab{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px}.kb-bang .gc{display:none}}' +
    '@media (max-width:374px){.kb-dk>.kb-bat:not(.kb-vni){font-size:var(--co-12);padding:0 2px;gap:3px}.kb-bat input{width:14px;height:14px}}' +
    '@media (max-width:359px){.kb-dk{gap:8px 4px}.kb-tim{flex-basis:68px;min-width:68px;padding:0 6px}.kb-bat{font-size:var(--co-12);padding:0 1px;gap:2px}.kb-vni{padding:0 4px}.kb-seg button{min-width:36px;padding:0 5px}.kb-bat input{width:14px;height:14px}}';

  window.ITCC_KB = function (box, api, token) {
    if (!document.getElementById('kb-css')) { var st = document.createElement('style'); st.id = 'kb-css'; st.textContent = window.itccCss ? itccCss(CSS) : CSS; document.head.appendChild(st); }
    var COT = 'ma,phuong_phap,ngay,xu_huong,trang_thai,lop,ngay_tin_hieu,gia,mua1,mua2,chot_loi,nguon_chot,cat_loi1,cat_loi2,ghi_chu,cap_nhat';
    // Tải nhẹ: lúc mở trang chỉ lấy các dòng có tín hiệu (bỏ dòng "Không …") và các số trong them trừ đoạn giải thích luật (lặp ở mọi dòng);
    // dòng còn lại của một mã tải khi chọn mã đó, luật tải khi chọn phương pháp. Thêm số mới vào them mà web cần thì thêm tên vào THEM.
    var THEM = ['vt', 'manh', 'manh_nhan', 'kc_ma', 'ma20', 'ma50', 'doc20', 'doc50', 'da_tang', 'gioi_han', 'diem', 'so_diem', 'rsi', 'macd', 'sig', 'kl_tb10', 'rsi2', 'nganh', 'rs63', 'st', 'st_huong', 'tt_tt', 'tt_ten', 'tt_y', 'rong', 'sap', 'lenh_ban', 'sw', 'vni_duoi_ma50', 'tt', 'tt_dat', 'nen', 'pivot', 'cach_pivot', 'day_nen'];
    function gopThem(r) {
      if (r.them !== undefined) return r;
      var t = null; THEM.forEach(function (k) { if (r['t_' + k] != null) (t = t || {})[k] = r['t_' + k]; delete r['t_' + k]; });
      r.them = t; return r;
    }
    var COT_NHE = COT + ',' + THEM.map(function (k) { return 't_' + k + ':them->' + k; }).join(',');
    box.innerHTML = '<p class="sub">Đang tải biểu đồ…</p>';
    Promise.all([
      api('/rest/v1/kich_ban?select=' + COT_NHE + '&trang_thai=not.like.KHONG*', {}, token),
      api('/rest/v1/kich_ban?select=ma&phuong_phap=eq.BOT', {}, token),
      api('/rest/v1/kich_ban?select=ngay,them&phuong_phap=eq.GCMA&order=ngay.desc&limit=1', {}, token).catch(function () { return []; })   // trạng thái thị trường: có cả khi không mã nào có tín hiệu
    ]).then(function (kq) {
      var conDung = function (r) { return AN.indexOf(r.phuong_phap) < 0; }, ds = kq[0].filter(conDung).map(gopThem);   // bỏ dòng của phương pháp đã dừng
      if (!kq[1] || !kq[1].length) { box.innerHTML = '<p class="sub">Chưa có kịch bản. Script chạy hằng tối sẽ ghi vào đây.</p>'; return; }
      var theo = {}; kq[1].forEach(function (r) { theo[r.ma] = {}; }); ds.forEach(function (r) { (theo[r.ma] = theo[r.ma] || {})[r.phuong_phap] = r; });
      var mas = Object.keys(theo).sort(), daNap = {}, luatPP = {};
      // VN-Index trên biểu đồ này (dac-ta/vnindex-trong-bieu-do.md đợt 2): một "mã" không có dòng kịch bản nào. Không nằm trong mas (bảng lọc, cảnh báo trong phiên).
      // Nến đọc assets/data/vnindex.json (điểm nhân 1.000, cùng thang với giá đồng của mã); số trên trục, chú giải chia lại 1.000.
      var CS = 'VNINDEX'; theo[CS] = {}; daNap[CS] = true;
      function soG(x) { return tt.ma !== CS ? so(x) : x == null || isNaN(x) ? '—' : (x / 1000).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
      var phien = ds.reduce(function (a, r) { return r.ngay > a ? r.ngay : a; }, '');

      // Danh sách phương pháp: các phương pháp đã biết (theo thứ tự PP) rồi phương pháp mới có trong dữ liệu
      var DS_PP = Object.keys(PP).filter(function (k) { return AN.indexOf(k) < 0; });   // phương pháp đã biết luôn có trong danh sách (kể cả phiên này chưa mã nào có tín hiệu)
      ds.forEach(function (r) { if (DS_PP.indexOf(r.phuong_phap) < 0) DS_PP.push(r.phuong_phap); });
      DS_PP.sort(function (a, b) { var n = function (k) { return THAM_KHAO.indexOf(k) >= 0 ? 2 : DANG_THU.indexOf(k) >= 0 ? 1 : 0; }; return n(a) - n(b); });   // nhóm Đang thử rồi Tham khảo xuống cuối (sort ổn định giữ thứ tự còn lại)
      function tenPP(k) { return PP[k] || k; }
      function nhomPP(pp) {
        if (NHOM_PP[pp]) return NHOM_PP[pp];
        if (PP[pp]) return NHOM;
        var bo = ['KHONG_TIN_HIEU', 'KHONG_XU_HUONG', 'KHONG_DU_BIEN', 'THANH_KHOAN_THAP', 'THUNG_CAT_LO'], o = [];   // phương pháp mới: lấy trạng thái có trong dữ liệu
        ds.forEach(function (r) { if (r.phuong_phap === pp && bo.indexOf(r.trang_thai) < 0 && !o.some(function (x) { return x[0] === r.trang_thai; })) o.push([r.trang_thai, (TT[r.trang_thai] || [0, r.trang_thai])[1]]); });
        return o;
      }
      function dongPP(pp, nhom) {   // các dòng có tín hiệu của một phương pháp, mới nhất trước
        var k = nhomPP(pp).map(function (x) { return x[0]; });
        return mas.map(function (m) { return theo[m][pp]; }).filter(function (r) { return r && (nhom ? r.trang_thai === nhom : k.indexOf(r.trang_thai) >= 0); })
          .sort(function (a, b) { return k.indexOf(a.trang_thai) - k.indexOf(b.trang_thai) || (((b.them || {}).manh || 0) - ((a.them || {}).manh || 0)) || String(b.ngay_tin_hieu || '').localeCompare(String(a.ngay_tin_hieu || '')) || (a.ma < b.ma ? -1 : 1); });
      }
      var chamMau = { MUA: MAU.UP, DANG_GIU: MAU.mua2, CHO: MAU.mua1, CHO_VUOT: '#8A4A00', BAN: MAU.DN };
      var CBAO = { chot: ['Chạm chốt lời', MAU.chot], cat: ['Thủng cắt lỗ', MAU.cat], vung: ['Vào vùng mua', MAU.mua1], vuot: ['Vượt đỉnh nền', MAU.UP] };

      var hienTK = false;   // nhóm Tham khảo gập sau mục "Thêm…" của ô chọn
      function opsPP() {
        var cur = typeof tt === 'object' && tt ? tt.pp : '', op = function (k) { return '<option value="' + esc(k) + '">' + esc(tenPP(k)) + ' (' + dongPP(k).length + ')</option>'; };
        var co = function (k) { return AN.indexOf(k) < 0 || k === cur; }, la = function (ds, k) { return ds.indexOf(k) >= 0; };
        var chinh = DS_PP.filter(function (k) { return co(k) && !la(THAM_KHAO, k) && !la(DANG_THU, k); }), th = DS_PP.filter(function (k) { return co(k) && la(DANG_THU, k); }), tk = DS_PP.filter(function (k) { return co(k) && la(THAM_KHAO, k); });
        return chinh.map(op).join('') + (th.length ? '<optgroup label="Chạy thử (theo dõi)">' + th.map(op).join('') + '</optgroup>' : '') +
          (!tk.length ? '' : hienTK || la(tk, cur) ? '<optgroup label="Tham khảo (backtest lãi thấp)">' + tk.map(op).join('') + '</optgroup>' : '<option value="__TK">Thêm: ' + tk.length + ' phương pháp tham khảo…</option>');
      }
      var ppOpts = opsPP();   // dùng cho cả ô chọn ở Biểu đồ và ở bảng lọc (cùng một trạng thái tt.pp)
      box.innerHTML = '<div class="kb">' +
        '<div class="kb-dk">' +
        '<input class="kb-tim" list="kb-ds" placeholder="Nhập mã…" aria-label="Mã cổ phiếu" autocomplete="off" spellcheck="false"><datalist id="kb-ds">' + mas.concat([CS]).map(function (m) { return '<option value="' + m + '">'; }).join('') + '</datalist>' +
        '<select class="kb-ppc" aria-label="Phương pháp">' + ppOpts + '</select>' +
        '<button type="button" class="kb-bat kb-vni" title="Xem biểu đồ VN-Index (gõ VNI)">VNINDEX</button>' +
        '<span class="kb-seg kb-k" role="group" aria-label="Khung thời gian">' + Object.keys(KHUNG).map(function (k) { return '<button type="button" data-v="' + k + '">' + k + '</button>'; }).join('') + '</span>' +
        '<button type="button" class="kb-bat kb-cbn" aria-expanded="false" aria-haspopup="dialog">Chỉ báo <span class="kb-dem">0</span></button>' +
        '<button type="button" class="kb-bat kb-ss" aria-expanded="false" title="Chồng VN-Index, chỉ số ngành hoặc mã khác lên biểu đồ, trục đổi sang %">So sánh <span class="kb-dem"></span></button>' +
        '<button type="button" class="kb-bat kb-dv" aria-pressed="false" title="Chọn một khoảng thời gian trên biểu đồ để xem giá đổi bao nhiêu, so với VN-Index và ngành">Đọc vùng</button>' +
        '<label class="kb-bat"><input type="checkbox" class="kb-kb" checked> Kịch bản</label>' +
        '<button type="button" class="kb-bat kb-bve" aria-expanded="false" aria-label="Thanh công cụ vẽ">Vẽ</button></div>' +
        '<div class="kb-cbm" role="dialog" aria-label="Chọn chỉ báo kỹ thuật" hidden>' +
        CB_NHOM.map(function (g) {
          return '<div><h4>' + g[1] + '</h4><div class="o' + (g[0] === 'tb' ? '' : ' mot') + '">' + CB.filter(function (c) { return c.loai === g[0]; }).map(function (c) {
            return '<label title="' + esc(c.mo) + '"><input type="checkbox" value="' + c.k + '">' + (c.mau ? '<span class="v"></span>' : '') + '<span>' + c.ten + (c.loai === 'tb' ? '' : '<small>' + esc(c.mo) + '</small>') + '</span></label>';
          }).join('') + '</div></div>';
        }).join('') +
        '<div class="cuoi"><button type="button" data-act="pp">Theo phương pháp</button><button type="button" data-act="xoa">Bỏ hết</button><button type="button" data-act="dong">Xong</button></div></div>' +
        '<div class="kb-ssbang" role="group" aria-label="So sánh trên biểu đồ" hidden></div><p class="kb-ssbao" role="status" hidden></p>' +
        '<p class="kb-ttt" role="note"></p>' +
        '<div class="kb-co" aria-label="Cảnh báo trong phiên"></div>' +
        '<div class="kb-loc"><div class="kb-loc-dau"><label class="kb-loc-pp"><span>Phương pháp</span><select class="kb-ppc" aria-label="Phương pháp của bảng lọc">' + ppOpts + '</select></label><div class="kb-tab" role="group" aria-label="Lọc theo tín hiệu"></div></div><details class="mo"><summary>Luật của phương pháp</summary><p></p></details><div class="kb-bang"></div></div><p class="kb-song" role="status"></p>' +
        '<div class="kb-khung"><div class="kb-trai">' +
        '<div class="kb-vethanh"></div><div class="kb-ssct" hidden></div><div class="kb-bd"><div class="kb-cg"></div><div class="kb-nm"></div><div class="kb-nhan" aria-hidden="true"></div><div class="kb-vung"></div><button type="button" class="kb-ve">Về giá hiện tại →</button><div class="kb-khong" role="status" hidden></div></div>' +
        '<div class="kb-phu"></div><div class="kb-dvbang" hidden></div></div>' +
        '<aside class="kb-phai" aria-label="Thông tin kịch bản"><div class="kb-tom"></div><div class="kb-thang"></div><div class="kb-o"></div><div class="kb-cuoi"></div></aside></div>' +
        '</div>';

      var $ = function (s) { return box.querySelector(s); };
      // trạng thái thị trường (Giao cắt MA bản 5): lấy từ một dòng GCMA bất kỳ của phiên cuối
      (function () {
        var g = kq[2].filter(function (r) { return r.them && r.them.tt_ten; })[0], el = $('.kb-ttt');
        if (!g) { el.style.display = 'none'; return; }
        var Y = g.them.tt_y || '';
        el.innerHTML = 'Thị trường (không Vingroup): <b class="tt-' + esc(g.them.tt_tt) + '">' + esc(g.them.tt_ten) + '</b>' + (g.them.rong != null ? ' · ' + Math.round(g.them.rong * 100) + '% mã trên MA50' : '') +
          ' (' + ngay(g.ngay) + ')' + (Y ? '<span> · Giao cắt MA đang: ' + esc(Y) + '</span>' : '');
      })();
      var elTim = $('.kb-tim'), elBD = $('.kb-bd'), elVung = $('.kb-vung'), elCG = $('.kb-cg');
      var tt = { ma: null, pp: 'BOT', k: window.innerWidth < 600 ? '3M' : '6M' }, nhomChon = '', nenCache = {}, TP = {}, bars = [], hien = null, batDau = null, elVe = $('.kb-ve');
      // đọc trạng thái trên địa chỉ trang
      function GM(s) { try { return decodeURIComponent(s); } catch (e) { return ''; } }   // địa chỉ gõ tay có thể hỏng mã %
      location.hash.replace(/^#/, '').split('&').forEach(function (kv) { var a = kv.split('='); if (a[0] in tt && a[1]) tt[a[0]] = GM(a[1]).toUpperCase(); });
      function veOpsPP() { var h = opsPP(); box.querySelectorAll('.kb-ppc').forEach(function (s) { s.innerHTML = h; s.value = tt.pp; }); }
      if (DS_PP.indexOf(tt.pp) < 0) tt.pp = DS_PP.indexOf('BOT') >= 0 ? 'BOT' : DS_PP[0];
      veOpsPP();
      if (!theo[tt.ma]) tt.ma = (dongPP(tt.pp)[0] || {}).ma || mas[0];
      if (!KHUNG[tt.k]) tt.k = '6M';
      var chon = (CB_PP[tt.pp] || []).slice();

      var ssTruc = null;   // đang So sánh: hàm đổi giá thành % cho chữ trên trục giá
      function giaTruc(p) { return ssTruc ? ssTruc(p) : soG(p); }
      var RONG_TRUC = 78;   // trục giá mọi khung cùng độ rộng để các nến thẳng hàng
      var chart = LightweightCharts.createChart(elBD, {
        autoSize: true,
        layout: { background: { color: '#FFFFFF' }, textColor: '#555555', fontFamily: getComputedStyle(document.body).fontFamily, fontSize: 12 },
        grid: { vertLines: { visible: false }, horzLines: { color: '#F2F2F2' } },
        rightPriceScale: { borderColor: '#E5E5E5', scaleMargins: { top: window.innerWidth < 600 ? 0.24 : 0.12, bottom: 0.22 }, minimumWidth: RONG_TRUC },
        timeScale: { borderColor: '#E5E5E5', rightOffset: 2, tickMarkFormatter: function (t, k) { var s = typeof t === 'number' ? new Date(t * 1000).toISOString().slice(0, 10) : typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); return k === 0 ? s.slice(0, 4) : k === 1 ? 'Tháng ' + (+s.slice(5, 7)) : s.slice(8, 10) + '/' + s.slice(5, 7); } }, crosshair: { mode: 0 },
        localization: { locale: 'vi-VN', priceFormatter: giaTruc, timeFormatter: function (t) { return ngay(tStr(t)); } },
        handleScroll: { vertTouchDrag: false }
      });
      if (window.itccBD) itccBD(chart, function () { if (bars && bars.length) { datNen(); dauNen.setMarkers(vachNen(hien)); veMuc(); veChiBao(); chuGiai(null); } });   // chế độ tối: đổi nền thì tô lại mọi màu
      var nen = chart.addSeries(LightweightCharts.CandlestickSeries, { upColor: MAU.UP, downColor: MAU.DN, borderUpColor: MAU.UP, borderDownColor: MAU.DN, wickUpColor: MAU.UP, wickDownColor: MAU.DN,
        lastValueVisible: false, priceLineVisible: false,
        // khung giá giãn để thấy các mức, trừ mức xa giá hiện tại trên 25% để nến không bị dẹt
        autoscaleInfoProvider: function (goc) {
          var a = goc(); if (!a || !a.priceRange || !hien || !$('.kb-kb').checked || !hien.gia) return a;
          MUC.forEach(function (m) {
            var g = giaMuc(hien, m[0]); if (!g || Math.abs(g / hien.gia - 1) > 0.25) return;
            a.priceRange.minValue = Math.min(a.priceRange.minValue, g); a.priceRange.maxValue = Math.max(a.priceRange.maxValue, g);
          });
          return a;
        } });
      var dauNen = LightweightCharts.createSeriesMarkers(nen, []);   // mũi tên mua/bán (Lightweight Charts 5: plugin markers thay nen.setMarkers)
      var kl = chart.addSeries(LightweightCharts.HistogramSeries, { priceScaleId: 'kl', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      chart.priceScale('kl').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 }, visible: false });
      var tuongLai = chart.addSeries(LightweightCharts.LineSeries, { visible: false, lastValueVisible: false, priceLineVisible: false });
      // Công cụ vẽ như trang mã (Hưng 15/12/2026), hình lưu chung bảng hinh_ve với trang mã: assets/ve-lop.js
      var ve = window.ITCC_VE_LOP ? ITCC_VE_LOP({ chart: chart, nen: nen, vung: elBD, thanh: $('.kb-vethanh'), ma: tt.ma, bars: function () { return bars; } }) : null;
      if (!ve) $('.kb-vethanh').remove();
      var nhe = { lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false };
      var mucS = {};
      MUC.forEach(function (m) { mucS[m[0]] = chart.addSeries(LightweightCharts.LineSeries, { color: m[2], lineWidth: 2, lineStyle: m[3], priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, autoscaleInfoProvider: function () { return null; } }); });

      // Nhãn các mức trên trục giá (tự vẽ): giá ghi trên trục, tên ngay bên trái trục. Mức gần nhau thì dồn nhãn ra (cách nhau ≥ 18px)
      // thay vì che nhau; mức nằm ngoài khung nhìn thì ghim ở mép trên/dưới kèm mũi tên.
      function nhanTruc() {
        var el = $('.kb-nhan'); if (!el) return;
        var ds2 = [], H = 18, cao = elBD.clientHeight - (chart.options().timeScale.visible ? chart.timeScale().height() : 0), rongTruc = chart.priceScale('right').width();
        if (bars.length) { var gc = bars[bars.length - 1].close; ds2.push({ ten: 'Hiện tại', gia: gc, mau: M('#111111'), y: nen.priceToCoordinate(gc) }); }
        if (hien && $('.kb-kb').checked && batDau) MUC.forEach(function (m) {
          var g = giaMuc(hien, m[0]); if (g == null) return;
          ds2.push({ ten: tenMuc(hien, m[0]), gia: g, mau: M(m[2]), y: mucS[m[0]].priceToCoordinate(g) });
        });
        ds2 = ds2.filter(function (x) { return x.y != null && isFinite(x.y); });
        ds2.forEach(function (x) { x.ngoai = x.y < 0 ? '↑ ' : x.y > cao ? '↓ ' : ''; x.y0 = x.y; x.y = Math.max(H / 2, Math.min(cao - H / 2, x.y)); });
        ds2.sort(function (a, b) { return a.y - b.y; });
        for (var i = 1; i < ds2.length; i++) ds2[i].y = Math.max(ds2[i].y, ds2[i - 1].y + H);
        if (ds2.length && ds2[ds2.length - 1].y > cao - H / 2) { ds2[ds2.length - 1].y = cao - H / 2; for (i = ds2.length - 2; i >= 0; i--) ds2[i].y = Math.min(ds2[i].y, ds2[i + 1].y - H); }
        el.innerHTML = ds2.map(function (x) {
          var top = Math.round(x.y - H / 2), lech = Math.abs(x.y - x.y0) > 2 && !x.ngoai;
          return '<span class="t" style="top:' + top + 'px;right:' + (rongTruc + 4) + 'px;color:' + MH(x.mau) + '">' + esc(x.ten) + '</span>' +
            '<span class="g" style="top:' + top + 'px;width:' + rongTruc + 'px;background:' + MH(x.mau) + ';color:' + (toi() ? MH('#101012') : MH('#FFFFFF')) + '"' + (lech ? ' title="Nhãn dời cho khỏi chồng, giá thật ' + soG(x.gia) + '"' : '') + '>' + x.ngoai + soG(x.gia) + '</span>';
        }).join('');
      }
      function veVung() {
        elVung.style.display = 'none';
        var r = hien; if (!r || !$('.kb-kb').checked || !r.mua1 || !batDau) return;
        var y1 = nen.priceToCoordinate(+r.mua1), y2 = nen.priceToCoordinate(+(r.mua2 || r.mua1 * 0.99));
        var x = chart.timeScale().timeToCoordinate(batDau);
        if (y1 == null || y2 == null) return;
        var rong = elBD.clientWidth - chart.priceScale('right').width();
        x = x == null ? 0 : Math.max(0, x);
        elVung.style.left = x + 'px'; elVung.style.width = Math.max(0, rong - x) + 'px';
        elVung.style.top = Math.min(y1, y2) + 'px'; elVung.style.height = Math.max(3, Math.abs(y2 - y1)) + 'px';
        elVung.style.display = 'block';
      }
      // chữ cho các mức ngang của chỉ báo (Fibonacci, hỗ trợ/kháng cự, đỉnh/đáy 52 tuần): đặt ở mép trái, ngay trên đường
      var mucNhan = [];
      function veNhanMuc() {
        var el = $('.kb-nm'), cg = elCG.offsetHeight + 12, cgR = elCG.offsetWidth + 24, truoc = -99, h = '';
        mucNhan.map(function (m) { return { m: m, y: nen.priceToCoordinate(m.gia) }; }).filter(function (x) { return x.y != null && x.y > 14 && x.y < elBD.clientHeight - 4; })
          .sort(function (a, b) { return a.y - b.y; }).forEach(function (x) {
            if (x.y - truoc < 14) return; truoc = x.y;
            h += '<span style="top:' + Math.round(x.y) + 'px;left:' + (x.y < cg ? cgR : 8) + 'px;color:' + MH(x.m.mau) + '">' + esc(x.m.ten) + ' · ' + so(Math.round(x.m.gia / 10) * 10) + '</span>';
          });
        el.innerHTML = h;
      }
      function lamMoi() { requestAnimationFrame(function () { nhanTruc(); veVung(); veNhanMuc(); if (dvB) ITCC_DOC_VUNG.ve(); }); }
      // nút "Về giá hiện tại" hiện khi phiên mới nhất bị kéo ra khỏi khung nhìn
      function kiemNutVe() {
        var r = chart.timeScale().getVisibleLogicalRange(), n = bars.length;
        elVe.style.display = r && n && (r.to < n - 1 || r.from > n - 1) ? 'block' : 'none';
      }
      chart.timeScale().subscribeVisibleLogicalRangeChange(function () { lamMoi(); kiemNutVe(); dongBoKhung(chart); });
      // ===== So sánh (dac-ta/so-sanh-bieu-do.md mục 8) và Đọc vùng giá (dac-ta/doc-vung-gia.md mục 9): hai file ngoài, chỉ nạp khi dùng =====
      var SS_V = '4f758085', DV_V = '9ef936da', ss = null, ssCho = null, tepCho = {}, dvB = null, dvCho = null, dvNguon = null, dvMang = [], henBao = 0, elDV = $('.kb-dvbang');   // doc-vung.js đổi tên lớp của khung bảng nên giữ sẵn phần tử
      function napTep(u) { return tepCho[u] || (tepCho[u] = new Promise(function (ok, loi) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { delete tepCho[u]; s.remove(); loi(); }; document.head.appendChild(s); })); }
      function baoSS(chu) { var e = $('.kb-ssbao'); e.textContent = chu; e.hidden = false; clearTimeout(henBao); henBao = setTimeout(function () { e.hidden = true; }, 5000); }
      function ssNap() {
        return ssCho || (ssCho = napTep('assets/so-sanh-bd.js?v=' + SS_V).then(function () {
          ss = ITCC_SS_BD({ chart: chart, nen: nen, bars: function () { return bars; }, ma: function () { return tt.ma; }, nut: $('.kb-ss'), bang: $('.kb-ssbang'), ct: $('.kb-ssct'), bao: baoSS,
            truc: function (f) { ssTruc = f; chart.applyOptions({ localization: { priceFormatter: giaTruc } }); }, veLai: lamMoi });
          if (bars.length) ss.cap();
          return ss;
        }, function () { ssCho = null; baoSS('Chưa tải được phần So sánh, thử lại sau'); throw 0; }));
      }
      $('.kb-ss').addEventListener('click', function () { if (!ss) ssNap().then(function (x) { x.mo(); }, function () {}); });   // lần bấm đầu; các lần sau file So sánh tự xử lý
      try { if (((JSON.parse(localStorage.getItem('itcc_bd_so_sanh') || 'null') || {}).ds || []).length) ssNap().catch(function () {}); } catch (e) {}   // đã chọn từ trước (cả ở trang mã): vẽ lại ngay
      function dvNen() { if (dvNguon !== bars) { dvNguon = bars; dvMang = bars.map(function (b) { return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, vol: b.value }; }); } return dvMang; }
      function dvNap() {
        return dvCho || (dvCho = Promise.all([napTep('assets/so-sanh-bd.js?v=' + SS_V), napTep('assets/doc-vung.js?v=' + DV_V)]).then(function () { return ITCC_SS_BD.nganh(); }).then(function (NG) {
          var B = { vung: elBD, bars: dvNen, ngay: dvNen,
            xL: function (l) { return chart.timeScale().logicalToCoordinate(l); }, lX: function (x) { return chart.timeScale().coordinateToLogical(x); },
            rong: function () { return elBD.clientWidth - chart.priceScale('right').width(); }, day: function () { return elBD.clientHeight - chart.timeScale().height(); } };
          Object.defineProperty(B, 'ma', { get: function () { return tt.ma; } });
          Object.defineProperty(B, 'nganh', { get: function () { return (NG[tt.ma] || [])[0] || ''; } });
          Object.defineProperty(B, 'nganhTen', { get: function () { return (NG[tt.ma] || [])[1] || ''; } });
          return (dvB = B);
        }, function () { dvCho = null; baoSS('Chưa tải được phần Đọc vùng giá, thử lại sau'); throw 0; }));
      }
      $('.kb-dv').addEventListener('click', function () { dvNap().then(function (B) { if (bars.length) ITCC_DOC_VUNG.bat(B, $('.kb-dv'), elDV); }, function () {}); });
      elVe.addEventListener('click', function () { veGiaHienTai(); });
      // Tab đang ẩn thì khung rộng 0, thư viện ép nến về cỡ nhỏ nhất và giữ nguyên khi hiện lại (nến dồn một góc): vừa có bề rộng thì đặt lại khung nhìn
      var rongCu = elBD.clientWidth;
      if (window.ResizeObserver) new ResizeObserver(function () { var w = elBD.clientWidth; if (!rongCu && w) requestAnimationFrame(datKhung); rongCu = w; lamMoi(); }).observe(elBD);
      ['pointerup', 'wheel'].forEach(function (ev) { elBD.addEventListener(ev, function () { setTimeout(lamMoi, 30); }, { passive: true }); });   // kéo/thu phóng trục giá: vẽ lại nhãn
      elBD.addEventListener('pointermove', function (e) { if (e.buttons) lamMoi(); }, { passive: true });

      var mocNen = [];
      function hep() { return elBD.clientWidth < 600; }
      // Màn hẹp: mốc mua/bán gần phiên đang chạm (nến chỉ rộng 1–2 px nên lấy trong vòng 3 phiên)
      function chuMoc(i) {
        if (!hep() || i < 0) return '';
        return mocNen.filter(function (m) { var k = bars.findIndex(function (b) { return b.time === m.time; }); return k >= 0 && Math.abs(k - i) <= 3; })
          .map(function (m) { return '<br><b style="color:' + MH(m.color) + '">' + (m.ban ? '▼ ' : '▲ ') + esc(m.text) + '</b> ' + ngay(m.time); }).join('');
      }
      // Chú giải góc trái: giá của phiên dưới con trỏ (mặc định phiên cuối) và giá trị đường trung bình
      function chuGiai(t) {
        if (!bars.length) { elCG.innerHTML = ''; return; }
        var i = t ? bars.findIndex(function (b) { return b.time === t; }) : bars.length - 1;
        if (i < 0) i = bars.length - 1;
        var b = bars[i], tr = i ? bars[i - 1].close : b.open;
        var dong2 = CB.filter(function (d) { return d.loai === 'tb' && cbGT[d.k]; }).map(function (d) { return '<i style="background:' + MH(d.mau) + '"></i>' + d.ten + ' ' + soG(cbGT[d.k][i]); });
        if (cbGT.BB) dong2.push('<i style="background:' + MH(CB_K.BB.mau) + '"></i>BB ' + soG(cbGT.BB.duoi[i]) + ' – ' + soG(cbGT.BB.tren[i]));
        if (cbGT.ICHI) dong2.push('<i style="background:' + MH(ICHI_MAU[0]) + '"></i>Tenkan ' + soG(cbGT.ICHI.t[i]), '<i style="background:' + MH(ICHI_MAU[1]) + '"></i>Kijun ' + soG(cbGT.ICHI.k[i]),
          '<i style="background:' + MH(ICHI_MAU[2]) + '"></i>Mây ' + (cbGT.ICHI.a[i] == null || cbGT.ICHI.b[i] == null ? '—' : soG(Math.min(cbGT.ICHI.a[i], cbGT.ICHI.b[i])) + ' – ' + soG(Math.max(cbGT.ICHI.a[i], cbGT.ICHI.b[i]))));
        if (cbGT.ST) dong2.push('<i style="background:' + MH(cbGT.ST.huong[i] < 0 ? MAU.DN : MAU.UP) + '"></i>Supertrend ' + soG(cbGT.ST.gia[i]));
        elCG.innerHTML = '<b>' + tt.ma + '</b> ' + ngay(b.time) + '<span class="kb-ohl"> · Mở ' + soG(b.open) + ' Cao ' + soG(b.high) + ' Thấp ' + soG(b.low) + '</span> · Đóng <b style="color:' + (b.close >= tr ? TANG : GIAM) + '">' + soG(b.close) + ' ' + pt(b.close / tr - 1) + '</b>' +
          (dong2.length ? '<br>' + dong2.join('') : '') + (t ? chuMoc(i) : '');
        if (ss) ss.chu(t);
      }
      chart.subscribeCrosshairMove(function (p) { var t = p && p.time ? tStr(p.time) : null; if (troChuot(chart, t)) chuGiai(t); });
      chart.subscribeClick(function (p) { if (hep() && p && p.time) chuGiai(tStr(p.time)); });   // chạm trên điện thoại: chú giải theo nến vừa chạm (kèm mốc mua/bán gần đó)
      var hepCu = null;
      if (window.ResizeObserver) new ResizeObserver(function () { if (hep() !== hepCu) { hepCu = hep(); if (bars.length) dauNen.setMarkers(vachNen(hien)); } }).observe(elBD);   // xoay máy / đổi cỡ: bật tắt chữ trên mũi tên

      function gioTP(x) { return new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16); }
      function giaHienTai(r) {
        var x = TP[r.ma];
        return x ? { gia: +x.gia, nhan: 'Trong phiên ' + gioTP(x), song: true } : { gia: +r.gia, nhan: 'Đóng cửa ' + ngay(r.ngay) };
      }
      // Cảnh báo trong phiên: chỉ so giá với các mức đã tính sẵn tối qua
      function canhBao(r) {
        var x = r && TP[r.ma]; if (!x || !r.mua1) return null;
        var g = +x.gia, catThap = r.trang_thai === 'DANG_GIU' ? +r.cat_loi1 : +(r.cat_loi2 || r.cat_loi1);
        var giu = ['DANG_GIU', 'MUA', 'CHO', 'MUA_SOM', 'MUA_GIA_TANG', 'BAN_SOM', 'MUA_LAI', 'CHO_MUA_LAI', 'BAN_MOT_PHAN'].indexOf(r.trang_thai) >= 0;
        if (r.trang_thai === 'CHO_VUOT') return g > +r.mua1 ? 'vuot' : null;
        if (r.chot_loi && (+x.cao || g) >= +r.chot_loi && giu) return 'chot';
        if (catThap && g <= catThap && giu) return 'cat';
        if ((r.trang_thai === 'MUA' || r.trang_thai === 'CHO') && g <= +r.mua1 * 1.005 && g > catThap) return 'vung';
        return null;
      }
      function chip(r, cham, phu) {
        return '<button type="button" class="kb-chip" data-ma="' + r.ma + '" data-pp="' + r.phuong_phap + '"><span class="kb-cham" style="background:' + cham + '"></span>' + r.ma + ' <small>' + (PP_NGAN[r.phuong_phap] || r.phuong_phap) + (phu ? ' · ' + phu : '') + '</small></button>';
      }
      function veCo() {
        var cb = [], luc = '';
        DS_PP.forEach(function (pp) { mas.forEach(function (m) { var r = theo[m][pp], k = canhBao(r); if (k) { cb.push([r, k]); luc = gioTP(TP[m]); } }); });
        cb.sort(function (a, b) { return 'chot,cat,vuot,vung'.indexOf(a[1]) - 'chot,cat,vuot,vung'.indexOf(b[1]); });
        var h = cb.length ? '<div class="kb-nhom"><span>Trong phiên ' + luc + ' (' + cb.length + ')</span><div>' + cb.map(function (x) { return chip(x[0], CBAO[x[1]][1], CBAO[x[1]][0].toLowerCase()); }).join('') + '</div></div>' : '';
        $('.kb-co').innerHTML = h; $('.kb-co').style.display = h ? '' : 'none';
        veLoc();
        var dsTP = Object.keys(TP);
        $('.kb-song').innerHTML = dsTP.length ? '<b>●</b> Giá trong phiên lúc ' + gioTP(TP[dsTP[0]]) + ' cho ' + dsTP.length + ' mã. Các mức vẫn là số tính tối qua.' : ''; $('.kb-song').title = 'Giá tự cập nhật khoảng 5 phút/lần';
        nutBam();
      }

      function dmanh(r) {   // độ mạnh 0–100 do máy nhà tính
        var t = r.them || {}; if (t.manh == null) return '—';
        var m = t.manh >= 70 ? TANG : t.manh >= 45 ? VANG : 'var(--chu-phu)';
        return '<b style="color:' + m + ';font-size:var(--co-13)">' + t.manh + '</b> <small style="color:' + m + '">' + esc(t.manh_nhan || '') + '</small>';
      }
      // Bảng lọc: các mã có tín hiệu theo phương pháp đang chọn, chia tab theo nhóm tín hiệu
      function veLoc() {
        var nh = nhomPP(tt.pp), tat = dongPP(tt.pp);
        if (nhomChon && !nh.some(function (x) { return x[0] === nhomChon; })) nhomChon = '';
        $('.kb-tab').innerHTML = '<button type="button" data-n="">Tất cả<i>' + tat.length + '</i></button>' + nh.map(function (x) {
          var n = tat.filter(function (r) { return r.trang_thai === x[0]; }).length;
          return '<button type="button" data-n="' + x[0] + '"' + (n ? '' : ' disabled') + '>' + esc(x[1]) + '<i>' + n + '</i></button>';
        }).join('');
        box.querySelectorAll('.kb-tab button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-n') === nhomChon); });
        var mo = MO_PP[tt.pp] || luatPP[tt.pp]; $('.kb-loc .mo p').textContent = mo || ''; $('.kb-loc .mo').style.display = mo ? '' : 'none';
        if (!mo && !(tt.pp in luatPP)) {   // luật của phương pháp: tải một lần khi cần
          var pp0 = tt.pp; luatPP[pp0] = '';
          phienTK().then(function (p) { return api('/rest/v1/kich_ban?select=luat:them->>luat&phuong_phap=eq.' + encodeURIComponent(pp0) + '&them->>luat=not.is.null&limit=1', {}, p ? p.access_token : token); })
            .then(function (a) { luatPP[pp0] = (a[0] || {}).luat || ''; if (luatPP[pp0] && tt.pp === pp0) veLoc(); }).catch(function () {});
        }
        var dong = nhomChon ? tat.filter(function (r) { return r.trang_thai === nhomChon; }) : tat;
        if (!dong.length) { $('.kb-bang').innerHTML = '<p class="kb-rong">Phiên ' + ngay(phien) + ' chưa có mã nào có tín hiệu theo ' + esc(tenPP(tt.pp)) + '.</p>'; return; }
        var coKC = dong.some(function (r) { return r.them && r.them.kc_ma != null; }), coDM = dong.some(function (r) { return r.them && r.them.manh != null; }), coDT = dong.some(function (r) { return r.them && r.them.da_tang != null; });
        var h = '<table><thead><tr><th>Mã</th><th class="tr">Tín hiệu</th><th>Ngày tín hiệu</th><th>Điểm mua / bán</th><th>Giá hiện tại</th><th>So với điểm</th>' + (coDM ? '<th title="MA20 dốc lên, MA50 càng ngang hoặc đi lên, hai đường càng gần thì càng mạnh">Độ mạnh</th>' : '') + (coKC ? '<th>MA20 so MA50</th>' : '') + (coDT ? '<th title="Giá đã tăng từ đáy 60 phiên. Vượt ngưỡng (20% khi xu hướng tăng, 10% khi đi ngang) thì không mua thêm">Từ đáy 60P</th>' : '') + '<th class="tr gc">Ghi chú</th></tr></thead><tbody>';
        dong.forEach(function (r) {
          var t = ttCua(r), g = giaHienTai(r).gia, d = (r.them && r.them.diem) || r.mua1, x = d ? g / d - 1 : null;
          h += '<tr data-ma="' + r.ma + '" tabindex="0" aria-selected="' + (r.ma === tt.ma) + '"><td><b>' + r.ma + '</b></td><td class="tr"><span class="tag ' + t[0] + '">' + esc(t[1]) + '</span></td>' +
            '<td>' + (r.ngay_tin_hieu ? ngay(r.ngay_tin_hieu).slice(0, 5) : '—') + '</td><td>' + so(d) + '</td><td>' + so(g) + (TP[r.ma] ? ' <small style="color:var(--tang)">●</small>' : '') + '</td>' +
            '<td style="color:' + (x == null ? 'var(--chu-phu)' : x >= 0 ? TANG : GIAM) + '">' + (x == null ? '—' : pt(x)) + '</td>' +
            (coDM ? '<td>' + dmanh(r) + '</td>' : '') +
            (coKC ? '<td>' + (r.them && r.them.kc_ma != null ? pt(r.them.kc_ma / 100) : '—') + '</td>' : '') +
            (coDT ? '<td' + (r.them && r.them.da_tang > r.them.gioi_han ? ' style="color:var(--tham-chieu);font-weight:700" title="Đã tăng quá ngưỡng: hạn chế mua thêm"' : '') + '>' + (r.them && r.them.da_tang != null ? pt(r.them.da_tang / 100) : '—') + '</td>' : '') +
            '<td class="gc">' + esc(r.ghi_chu || '') + '</td></tr>';
        });
        $('.kb-bang').innerHTML = h + '</tbody></table>';
      }

      function sepaO(r) {   // SEPA: 8 điều kiện Trend Template, nền tích lũy, pivot (số do máy nhà ghi trong them)
        var t = r.them, n = t.nen || {}, vn1 = function (x) { return x == null ? '—' : String(x).replace('.', ',') + '%'; };
        var giu = !!vtCua(r) || /^MUA/.test(r.trang_thai);
        return '<div class="kb-sepa"><span>Trend Template</span><b>' + t.tt_dat + '/8 điều kiện</b><ul>' + t.tt.map(function (c) { return '<li class="' + (c[1] ? 'dat' : 'chua') + '"><i aria-hidden="true">' + (c[1] ? '✓' : '✗') + '</i>' + esc(c[0]) + '<span class="sr"> (' + (c[1] ? 'đạt' : 'chưa') + ')</span></li>'; }).join('') + '</ul></div>' +
          (vtCua(r) ? '' : '<div><span>Nền tích lũy ' + (n.phien || 60) + ' phiên</span><b>' + (n.dat ? 'Đạt' : giu ? 'Đã vượt' : 'Chưa đạt') + '</b><small>Biên 3 nhịp ' + (n.nhip || []).map(vn1).join(' → ') + ' (' + (n.co >= 3 ? 'co hẹp dần' : 'co ' + n.co + '/3 nhịp') + ') · 10 phiên cuối ' + vn1(n.bien10) + (n.kl_thap ? ', KL dưới TB50' : ', KL chưa dưới TB50') + '</small></div>') +
          (t.pivot ? '<div><span>Pivot (đỉnh 10 phiên cuối)</span><b>' + so(t.pivot) + '</b><small>' + (t.cach_pivot == null ? 'Pivot lúc mua · đáy nền ' + so(t.day_nen) : t.cach_pivot > 0 ? 'Giá cần tăng ' + vn1(t.cach_pivot) + ' để chạm pivot · đáy nền ' + so(t.day_nen) : 'Giá trên pivot ' + vn1(-t.cach_pivot) + ' · đáy nền ' + so(t.day_nen)) + '</small></div>' : '');
      }

      // Tóm tắt cho khách (Hưng duyệt 11/12/2026): chỉ giá, trạng thái, các mức; không tên nguồn, không chi tiết thuật toán
      var kbR = null;
      function tomTat(r) {
        var g = giaHienTai(r), x = TP[r.ma], v = vtCua(r), lb = banCua(r), t = ttCua(r), L = [];
        L.push(r.ma + ': giá ' + so(g.gia) + ' (' + (x ? 'lúc ' + gioTP(x) + ' ngày ' + ngay(x.phien || r.ngay) : 'đóng cửa ' + ngay(r.ngay)) + ')');
        L.push('Phương pháp: ' + tenPP(r.phuong_phap) + ' · Trạng thái: ' + t[1]);
        if (v) L.push('Giá vốn: ' + so(v.gia_von) + ' (mua ' + ngay(v.ngay_mua) + '), ' + (g.gia >= v.gia_von ? 'lãi ' : 'lỗ ') + pt(g.gia / v.gia_von - 1).replace(/^[+\u2212]/, ''));
        else if (lb && lb.gia_mua) L.push('Giá mua: ' + so(lb.gia_mua) + ' (' + ngay(lb.ngay_mua) + ')');
        else if (/^MUA/.test(r.trang_thai) && r.mua1) L.push('Giá mua: ' + so(r.mua1) + (r.ngay_tin_hieu ? ' (' + ngay(r.ngay_tin_hieu) + ')' : ''));
        if (lb && lb.da_khop) L.push('Đã bán: ' + so(lb.gia_ban) + ' (' + ngay(lb.ngay_ban) + ')');
        var cat = lb && lb.cat ? lb.cat : r.cat_loi1, coMuc = v || /^MUA/.test(r.trang_thai) || r.trang_thai === 'CHO';
        if (coMuc) L.push('Cắt lỗ: ' + (cat ? so(cat) + ' (' + pt(cat / g.gia - 1) + ' so với giá hiện tại)' : 'không đặt mức cố định, bán khi có tín hiệu bán'));
        if (coMuc && r.chot_loi) L.push('Chốt lời tham khảo: ' + so(r.chot_loi) + ' (' + pt(r.chot_loi / g.gia - 1) + ' so với giá hiện tại)');
        L.push('Thông tin tham khảo, không phải khuyến nghị đầu tư.');
        return L.join('\n');
      }
      function chepTomTat(r, nut) {
        var s = tomTat(r), xong = function () { nut.textContent = 'Đã chép'; nut.classList.add('xong'); setTimeout(function () { nut.textContent = 'Chép tóm tắt'; nut.classList.remove('xong'); }, 2000); };
        var cu = function () { var a = document.createElement('textarea'); a.value = s; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); if (ok) xong(); else window.prompt('Chép đoạn sau:', s); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(xong, cu); else cu();
      }
      window.ITCC_TOM_TAT = function () { return kbR ? tomTat(kbR) : ''; };   // để kiểm thử
      function veTom(r) {
        $('.kb-cuoi').innerHTML = $('.kb-o').innerHTML = '';
        if (!r && tt.ma === CS) { $('.kb-tom').innerHTML = '<div class="kb-dau"><h3>VNINDEX</h3><span class="tag xam">Chỉ số</span></div><p class="sub">Chỉ số không có tín hiệu: các phương pháp chỉ tính cho cổ phiếu. Biểu đồ VN-Index để xem xu hướng chung và đặt cảnh báo theo điểm (chuột phải, điện thoại nhấn giữ lên biểu đồ).</p>'; return; }
        if (!r) { $('.kb-tom').innerHTML = '<div class="kb-dau"><h3>' + tt.ma + '</h3><span class="tag xam">Ngoài phạm vi</span><span class="sub">' + esc(tenPP(tt.pp)) + '</span></div><p class="sub">' + tt.ma + ' không có dòng theo phương pháp này (ngoài phạm vi của phương pháp).</p>'; return; }
        var g = giaHienTai(r), t = ttCua(r), lb = banCua(r), sw = r.phuong_phap === 'SW' && r.them && r.them.sw;
        var rr = r.mua1 && r.chot_loi && r.cat_loi1 && +r.mua1 > +r.cat_loi1 ? (r.chot_loi - r.mua1) / (r.mua1 - r.cat_loi1) : null;
        var o = '<div class="kb-dau"><h3>' + r.ma + '</h3><span class="tag ' + t[0] + '">' + t[1] + '</span><span class="sub">' + esc(tenPP(r.phuong_phap)) + (r.lop ? ' · ' + (LOP[r.lop] || r.lop) : '') + '</span>' + (window.ITCC_SAO ? window.ITCC_SAO(r.ma) : '') + '</div>';
        var o2 = '<div class="kb-the">' +
          (r.phuong_phap === 'SW' ? swO(r) : !r.xu_huong || r.xu_huong === '—' ? '' : '<div title="' + esc(PP_MO[r.phuong_phap] || '') + '"><span>Xu hướng</span><b>' + esc(r.xu_huong) + '</b></div>');
        if (lb) {   // lệnh bán: mua, bán, lãi/lỗ (khớp ở đâu, khi nào)
          var coVT = !!vtCua(r);   // chờ bán: ô Lãi/lỗ vị thế đã có giá vốn, ngày mua → chỉ thêm ô Bán phiên tới
          if (!coVT) o2 += '<div><span>Lệnh mua</span><b>' + so(lb.gia_mua) + '</b><small>' + ngay(lb.ngay_mua) + '</small></div>';
          o2 +=
            '<div><span>' + (lb.da_khop ? 'Đã bán' : 'Bán phiên tới') + '</span><b>' + (lb.da_khop ? so(lb.gia_ban) : 'Giá mở cửa') + '</b><small>' +
              (lb.da_khop ? ngay(lb.ngay_ban) + (lb.ngay_tin_hieu === lb.ngay_ban ? ' · chạm cắt lỗ' : '') : 'Tín hiệu ' + ngayGon(lb.ngay_tin_hieu, r.ngay)) + '</small></div>' +
            (coVT ? '' : '<div><span>Lãi/lỗ</span><b style="color:' + (lb.lai >= 0 ? TANG : GIAM) + '">' + pt(lb.lai) + '</b><small>' + (lb.da_khop ? 'Đã trừ phí, thuế' : 'Tạm tính') + '</small></div>');
          if (lb.cat && !coVT) o2 += '<div><span>Mức cắt lỗ</span><b style="color:' + GIAM + '">' + so(lb.cat) + '</b><small>' + pt(lb.cat / lb.gia_mua - 1) + ' từ giá mua</small></div>';
        }
        var vt = vtCua(r);
        if (vt) o2 += '<div><span>Lãi/lỗ vị thế</span><b style="color:' + (g.gia >= vt.gia_von ? TANG : GIAM) + '">' + pt(g.gia / vt.gia_von - 1) + '</b><small>' + [soLanMua(vt) > 1 ? soLanMua(vt) + ' lần mua' : '', vt.so_phien != null ? 'giữ ' + vt.so_phien + ' phiên' : ''].filter(Boolean).join(' · ') + '</small></div>';
        if (r.mua1 && r.phuong_phap === 'GCMA') {}
        else if (r.mua1 && !r.chot_loi && r.cat_loi1) {}
        else if (r.mua1 && !r.chot_loi && !r.cat_loi1 && vt) o2 += '<div><span>Cắt lỗ</span><b>Không có</b><small>Bán khi có tín hiệu</small></div>';
        else if (r.mua1) {
          o2 += '<div title="Tính từ Mua 1"><span>Lãi tới chốt lời</span><b style="color:' + TANG + '">' + (r.chot_loi ? pt(r.chot_loi / r.mua1 - 1) : '—') + '</b></div>' +
            '<div title="Lãi tới chốt lời / lỗ tới cắt lỗ 1"><span>Lời/lỗ kỳ vọng</span><b>' + (rr != null ? rr.toFixed(1).replace('.', ',') + ' : 1' : '—') + '</b></div>';
        }
        if (r.them && r.them.manh != null) o2 += '<div title="Thang 0–100; dốc MA20 trong 5 phiên, dốc MA50 trong 10 phiên"><span>Sức xu hướng</span><b>' + dmanh(r) + '</b><small>Dốc MA20 ' + pt((r.them.doc20 || 0) / 100) + ' · MA50 ' + pt((r.them.doc50 || 0) / 100) + '</small></div>';
        if (r.them && r.them.da_tang != null) o2 += '<div><span>Đã tăng từ đáy 60 phiên</span><b' + (r.them.da_tang > r.them.gioi_han ? ' style="color:var(--tham-chieu)"' : '') + '>' + pt(r.them.da_tang / 100) + '</b><small>' + (r.them.da_tang > r.them.gioi_han ? 'Quá ' + r.them.gioi_han + '%: không mua thêm' : 'Ngưỡng ' + r.them.gioi_han + '%') + '</small></div>';
        if (r.them && r.them.st != null) o2 += '<div><span>Supertrend (10, 3)</span><b>' + so(r.them.st) + '</b><small>' + (r.them.st_huong === 1 ? 'Đang tăng' : 'Đang giảm') + ' · Ngành ' + (r.them.nganh != null ? Math.round(r.them.nganh * 100) + '%' : '—') + '</small></div>';
        else if (r.them && r.them.nganh != null && r.them.rsi2 == null && r.phuong_phap === 'GX') o2 += '<div><span>Ngành</span><b>' + Math.round(r.them.nganh * 100) + '%</b><small>Cần từ 50%</small></div>';
        if (r.phuong_phap === 'SEPA' && r.them && r.them.tt) o2 += sepaO(r);
        if (r.them && r.them.rsi2 != null) o2 += '<div title="Ngành, RS 63 phiên: xếp hạng, 100% = mạnh nhất"><span>RSI (2)</span><b>' + String(r.them.rsi2).replace('.', ',') + '</b><small>' + (r.them.nganh != null ? 'Ngành ' + Math.round(r.them.nganh * 100) + '%' : 'Ngành —') + ' · RS ' + (r.them.rs63 != null ? Math.round(r.them.rs63 * 100) + '%' : '—') + '</small></div>';
        if (r.them && r.them.rsi != null) o2 += '<div><span>RSI (14)</span><b>' + String(r.them.rsi).replace('.', ',') + '</b><small>MACD ' + (r.them.macd > r.them.sig ? 'trên' : 'dưới') + ' tín hiệu' + (r.them.kl_tb10 != null ? ' · KL ' + String(r.them.kl_tb10).replace('.', ',') + '× TB10' : '') + '</small></div>';
        if (r.them && r.them.tt_ten) o2 += '<div><span>Thị trường (không Vingroup)</span><b>' + esc(r.them.tt_ten) + '</b><small>' + (r.them.rong != null ? Math.round(r.them.rong * 100) + '% mã trên MA50' : '') + '</small></div>';
        if (r.them && r.them.kc_ma != null) o2 += '<div><span>MA20 so với MA50</span><b>' + pt(r.them.kc_ma / 100) + '</b><small>MA20 ' + so(r.them.ma20) + ' · MA50 ' + so(r.them.ma50) + '</small></div>';
        if (r.them && r.them.sap) o2 += '<div><span>Sắp có tín hiệu mua</span><b>' + Math.round(r.them.sap.gan * 100) + '/100</b><small>' + esc(r.them.sap.cau) + '</small></div>';
        if (r.ngay_tin_hieu && !lb) o2 += '<div><span>' + (r.trang_thai === 'BAN_SOM' ? 'Ngày cảnh báo' : r.trang_thai === 'BAN_MOT_PHAN' ? 'Ngày bán bớt' : r.trang_thai === 'BAN' ? 'Ngày tín hiệu bán' : /^MUA/.test(r.trang_thai) ? 'Ngày tín hiệu mua' : 'Ngày tín hiệu') + '</span><b>' + ngay(r.ngay_tin_hieu) + '</b><small>' +
          (r.trang_thai === 'BAN_SOM' ? 'Theo luật chưa bán' : '') + '</small></div>';
        o2 += '</div>';
        var k = canhBao(r), bn = k ? '<div class="kb-cb ' + k + '">' + CBAO[k][0] + ' lúc ' + gioTP(TP[r.ma]) + ' · giá ' + so(g.gia) + '</div>' : '';
        if (!k && vt && r.chot_loi && g.gia >= +r.chot_loi) bn = '<div class="kb-cb chot">Giá ' + so(g.gia) + ' đã vượt mức chốt lời ' + so(r.chot_loi) + '</div>';
        else if (!k && vt && r.cat_loi1 && g.gia <= +r.cat_loi1) bn = '<div class="kb-cb cat">Giá ' + so(g.gia) + ' đã chạm mức cắt lỗ ' + so(r.cat_loi1) + '</div>';
        // các phương pháp đang báo mã này (có tín hiệu hoặc vị thế): bấm để chuyển
        var KHONG = ['KHONG_TIN_HIEU', 'KHONG_XU_HUONG', 'KHONG_DU_BIEN', 'THANH_KHOAN_THAP'], cac = DS_PP.filter(function (k) { var x = theo[r.ma] && theo[r.ma][k]; return x && (k === r.phuong_phap || KHONG.indexOf(x.trang_thai) < 0 || vtCua(x)); });
        var chip = cac.length > 1 ? '<div class="kb-cac" role="group" aria-label="Phương pháp đang báo ' + r.ma + '">' + cac.map(function (k) { var x = theo[r.ma][k], t2 = ttCua(x);
          return '<button type="button" data-cpp="' + esc(k) + '" title="' + esc(tenPP(k)) + '" aria-pressed="' + (k === r.phuong_phap) + '"><b>' + esc(tenPP(k).replace(/ · đang thử$/, '')) + '</b><span class="tag ' + t2[0] + '">' + esc(t2[1]) + '</span></button>'; }).join('') + '</div>' : '';
        kbR = r;
        var cn = r.cap_nhat ? new Date(Date.parse(r.cap_nhat) + 7 * 36e5).toISOString() : '';   // giờ Việt Nam
        var moi = '<div class="kb-moi"><span>Số tính đến phiên ' + ngay(r.ngay).slice(0, 5) + (cn ? ' · cập nhật ' + cn.slice(11, 16) + (cn.slice(0, 10) !== r.ngay ? ' ngày ' + ngay(cn.slice(0, 10)).slice(0, 5) : '') : '') + '</span><button type="button" class="kb-chep">Chép tóm tắt</button></div>';
        $('.kb-tom').innerHTML = o + chip + bn; $('.kb-o').innerHTML = o2;   // các mức giá (.kb-thang) đứng trên các ô số: cần xem trước
        $('.kb-cuoi').innerHTML = (lb && lb.cau ? '<p class="kb-ghi"><b>' + esc(lb.ten) + ':</b> ' + esc(lb.cau) + '</p>' : r.ghi_chu ? '<p class="kb-ghi">' + esc(r.ghi_chu) + '</p>' : '') + moi;
      }

      // Bảng các mức xếp theo giá: khoảng cách so với giá hiện tại; dòng phụ ghi mức đó tính từ đâu (số % lấy từ chính các mức trong bảng)
      function swO(r) {   // Sideway: thay "Xu hướng · Theo bộ lọc của bot" bằng cấu trúc giá và điều kiện VN-Index
        var s2 = r.them && r.them.sw, vn = r.them && r.them.vni_duoi_ma50;
        var vnC = vn == null ? '' : 'VN-Index ' + (vn ? 'đang dưới' : 'đang trên') + ' MA50' + (vn ? '' : ': Sideway không mua mới');
        if (!s2) return '<div><span>Đi ngang</span><b>' + esc(r.xu_huong || '—') + '</b><small>' + esc(vnC || 'Chưa có cấu trúc Đáy 1 – Đỉnh 1 – Đáy 2') + '</small></div>';
        return '<div><span>Đỉnh 1 (chốt lời)</span><b style="color:' + TANG + '">' + so(s2.dinh1) + '</b><small>Đáy 1 ' + so(s2.day1) + ' · Đáy 2 ' + so(s2.day2) + (vnC ? ' · ' + esc(vnC) : '') + '</small></div>';
      }
      function cachCat(r) {   // dòng giải thích mức cắt lỗ (chữ hiển thị; số do máy nhà tính)
        if (r.phuong_phap === 'GCMA') return catMA50(r) ? 'MA50: thị trường chưa mạnh nên đóng cửa dưới MA50 là bán hết' : 'đáy 20 phiên tính đến lần mua gần nhất, không xa quá 10%';
        if (r.phuong_phap === 'MR') return 'đáy 10 phiên tính đến lần mua gần nhất, không xa quá 8%';
        var m1 = r.mua1 != null ? +r.mua1 : null; return m1 && r.cat_loi1 ? 'thấp hơn ' + tenMuc(r, 'mua1').toLowerCase() + ' ' + pt(1 - r.cat_loi1 / m1).replace('+', '') : 'mức của phương pháp';
      }
      function sepaPv(r) { return r && r.phuong_phap === 'SEPA' && r.them && r.them.pivot != null; }   // SEPA Gần pivot: không có Mua 1 nhưng vẫn kẻ pivot, đáy nền
      function catMA50(r) { var t = r.them || {}; return r.phuong_phap === 'GCMA' && t.ma50 && r.cat_loi1 && Math.abs(r.cat_loi1 / t.ma50 - 1) < 0.006; }
      function veThang(r) {
        var el = $('.kb-thang'), v = vtCua(r);
        if (!r || (!r.mua1 && !v && !sepaPv(r))) { el.style.display = 'none'; return; }
        el.style.display = '';
        var g = giaHienTai(r).gia, m1 = r.mua1 != null ? +r.mua1 : null;
        function duoi(muc, goc, ten) { return muc && goc ? 'thấp hơn ' + ten + ' ' + pt(1 - muc / goc).replace('+', '') : ''; }
        var can = {
          chot_loi: (r.nguon_chot || '') + (r.chot_loi && m1 ? (r.nguon_chot ? ' · ' : '') + pt(r.chot_loi / m1 - 1) + ' từ ' + tenMuc(r, 'mua1') : ''),
          gv: v ? 'Bình quân ' + (soLanMua(v) > 1 ? soLanMua(v) + ' lần mua' : '') + (v.ngay_mua ? ', mua từ ' + ngay(v.ngay_mua) : '') : '',
          mua1: r.phuong_phap === 'MA' ? 'MA20' : v ? (giaMuc(r, 'gv') == null ? 'Giá vốn, mua ' + ngay(v.ngay_mua) : (tenMuc(r, 'mua1') === 'Mua thêm' ? 'Phiên tín hiệu ' + ngay(r.ngay_tin_hieu) : 'Lần mua đầu ' + ngay(v.ngay_mua))) : 'Giá tín hiệu',
          mua2: r.phuong_phap === 'MA' ? 'MA50' : 'Vùng hỗ trợ',
          cat_loi1: duoi(r.cat_loi1, m1, tenMuc(r, 'mua1')), cat_loi2: duoi(r.cat_loi2, r.mua2, 'Mua 2')
        };
        var CAN_MOI = { NEN: ['Đỉnh nền', 'Giữa nền'], FIBO: ['Mức hồi 38,2%', 'Mức hồi 61,8%'], RSI: ['Giá phiên tín hiệu', 'Đáy nhịp chỉnh'], SW: [null, 'Đáy 2'] }[r.phuong_phap];
        if (CAN_MOI && !v) can.mua1 = CAN_MOI[0] || can.mua1;
        if (CAN_MOI && CAN_MOI[1]) can.mua2 = CAN_MOI[1];
        if (r.phuong_phap === 'GCMA' && r.cat_loi1) can.cat_loi1 = catMA50(r) ? 'MA50: thị trường chưa mạnh, đóng cửa dưới đây là bán hết' : 'Đáy 20 phiên tính đến lần mua gần nhất, không xa quá 10%';
        if (r.phuong_phap === 'MR' && r.cat_loi1) can.cat_loi1 = 'Đáy 10 phiên tính đến lần mua gần nhất, không xa quá 8%';
        if (r.chot_loi && +r.chot_loi <= g) can.chot_loi += (can.chot_loi ? '; ' : '') + 'giá hiện tại đã vượt mức này';
        if (r.cat_loi1 && v && +r.cat_loi1 >= +v.gia_von) can.cat_loi1 += (can.cat_loi1 ? '; ' : '') + 'đã cao hơn giá vốn (giữ lãi)';
        // chữ ngắn cạnh tên mức; câu đầy đủ (can) để ở title
        var ngan = { chot_loi: r.nguon_chot, gv: v && (soLanMua(v) > 1 ? soLanMua(v) + ' lần mua' : ngayGon(v.ngay_mua, r.ngay)),
          mua1: v && r.phuong_phap !== 'MA' ? ngayGon(tenMuc(r, 'mua1') === 'Mua thêm' ? r.ngay_tin_hieu : v.ngay_mua, r.ngay) : can.mua1.replace('Mức hồi', 'hồi'), mua2: can.mua2.replace('Mức hồi', 'hồi'),
          cat_loi1: r.phuong_phap === 'GCMA' ? (catMA50(r) ? 'MA50' : 'đáy 20 phiên') : r.phuong_phap === 'MR' ? 'đáy 10 phiên' : '' };
        var dong = MUC.filter(function (m) { return giaMuc(r, m[0]) != null; }).map(function (m) {
          var x = giaMuc(r, m[0]), von = v && (m[0] === 'gv' || (m[0] === 'mua1' && giaMuc(r, 'gv') == null));   // dòng giá vốn: ghi lãi/lỗ vị thế, không ghi khoảng cách
          return { gia: x, html: '<div title="' + esc(can[m[0]] || '') + '"><span class="ten"><span class="kb-vach" style="background:' + MH(m[2]) + '"></span><span>' + esc(tenMuc(r, m[0])) + '<small>' + esc(ngan[m[0]] || '') + '</small></span></span><span class="gia">' + so(x) + '</span>' + (von ? '<span class="kc" title="Lãi/lỗ của vị thế: giá hiện tại so với giá vốn" style="color:' + (g >= x ? TANG : GIAM) + '">' + (g >= x ? 'lãi ' : 'lỗ ') + pt(g / x - 1).slice(1) + '</span>' :
            '<span class="kc" title="' + so(x) + (x >= g ? ' cao hơn' : ' thấp hơn') + ' giá hiện tại ' + pt(x / g - 1).replace(/^[+−-]/, '') + '">' + pt(x / g - 1) + '</span>') + '</div>' };   // Hưng 14/12/2026: số đỏ ở đây làm tưởng đang lỗ → màu trung tính, có tiêu đề cột
        });
        if (r.phuong_phap === 'GCMA' && r.them && r.them.ma50 && !catMA50(r)) dong.push({ gia: +r.them.ma50, html: '<div title="Đóng cửa dưới đây là xu hướng trung hạn yếu đi, không phải lệnh bán"><span class="ten"><span class="kb-vach" style="background:' + MH(CB_K.MA50.mau) + '"></span><span>MA50<small>theo dõi</small></span></span><span class="gia">' + so(r.them.ma50) + '</span><span class="kc">' + pt(r.them.ma50 / g - 1) + '</span></div>' });
        dong.push({ gia: g, html: '<div class="gia-ht"><span class="ten"><span class="kb-vach" style="background:' + MH('#111111') + '"></span><span><b>Hiện tại</b><small>' + esc(giaHienTai(r).song ? gioTP(TP[r.ma]) : ngayGon(r.ngay, r.ngay)) + '</small></span></span><span class="gia">' + so(g) + '</span><span class="kc">—</span></div>' });
        el.innerHTML = '<div class="kb-th-dau"><span>Mức</span><span>Giá</span><span title="So với giá hiện tại">Chênh lệch</span></div>' + dong.sort(function (a, b) { return b.gia - a.gia; }).map(function (d) { return d.html; }).join('');
      }

      // thẻ còn nội dung bên dưới thì dòng ghim đáy có bóng
      function bongDay() { var e = $('.kb-phai'); e.classList.toggle('con', e.scrollHeight - e.scrollTop - e.clientHeight > 4); }
      $('.kb-phai').addEventListener('scroll', bongDay, { passive: true }); window.addEventListener('resize', bongDay);
      // Mã chưa có nến hoặc tải lỗi: nói rõ giữa khung biểu đồ, che nến của mã trước
      function khongVe(chu, thu) {
        var e = $('.kb-khong'); e.hidden = !chu; e.innerHTML = chu ? '<p>' + esc(chu) + '</p>' + (thu ? '<button type="button" class="kb-bat">Thử lại</button>' : '') : '';
        if (thu) e.querySelector('button').onclick = function () { khongVe('Đang tải…'); hienThi(true); };
      }
      $('.kb-bve').addEventListener('click', function () {   // điện thoại: thanh vẽ ẩn sau nút Vẽ để nhường chỗ cho biểu đồ
        var on = $('.kb').classList.toggle('ve-mo'); this.setAttribute('aria-expanded', String(on));
        if (!on) { var t = $('.kb-vethanh [data-cc="tro"]'); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); }
      });

      function veMuc() {
        var r = hien, bat = $('.kb-kb').checked;
        MUC.forEach(function (m) { mucS[m[0]].setData([]); mucS[m[0]].applyOptions({ color: M(m[2]) }); });
        batDau = null;
        var v = vtCua(r);
        var lb = banCua(r);
        if (r && (r.mua1 || v || lb || sepaPv(r)) && bat && bars.length) {
          var n = bars.length, coNgay = function (d) { return d && bars.some(function (b) { return b.time === d; }); };
          // đang giữ: kẻ từ ngày mua thật; còn lại: từ ngày tín hiệu (hoặc 20 phiên gần nhất)
          var dau = lb && coNgay(lb.ngay_mua) ? lb.ngay_mua : v && coNgay(v.ngay_mua) && (!r.ngay_tin_hieu || v.ngay_mua < r.ngay_tin_hieu) ? v.ngay_mua : r.ngay_tin_hieu;
          batDau = r.phuong_phap !== 'MA' && coNgay(dau) ? dau : bars[Math.max(0, n - 20)].time;
          var het = phienSau(bars[n - 1].time, 10).pop();
          MUC.forEach(function (m) { var g = giaMuc(r, m[0]); if (g != null) mucS[m[0]].setData([{ time: batDau, value: g }, { time: het, value: g }]); });
        }
        veTom(r); veThang(r); $('.kb-phai').scrollTop = 0; bongDay(); lamMoi(); setTimeout(lamMoi, 150);
      }

      function datKhung() {
        var n = bars.length, k = KHUNG[tt.k];
        // chừa bên phải đủ chỗ cho tên các mức (~75px) để không đè lên nến mới nhất
        var w = elBD.clientWidth - RONG_TRUC, le = w > 150 ? Math.max(10, Math.ceil(k * 75 / (w - 75))) : 10;
        if (n) chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - k), to: n + le });
      }

      function nutBam() {
        box.querySelectorAll('.kb-ppc').forEach(function (s) { s.value = tt.pp; });
        document.querySelectorAll('.kb-ten-pp').forEach(function (e) { e.textContent = tenPP(tt.pp); });
        box.querySelectorAll('.kb-bang tbody tr').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-ma') === tt.ma); });
        box.querySelectorAll('.kb-k button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === tt.k); });
        box.querySelectorAll('.kb-chip').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ma') === tt.ma && b.getAttribute('data-pp') === tt.pp); });
        elTim.value = tt.ma;
        var nv = $('.kb-vni'); if (nv) { var laCS = tt.ma === CS; nv.textContent = laCS ? maVe() : CS; nv.title = laCS ? 'Quay lại ' + maVe() : 'Xem biểu đồ VN-Index (gõ VNI)'; }
        var dau = location.hash.replace(/^#/, '').split('&')[0]; dau = dau && dau.indexOf('=') < 0 ? dau + '&' : '';   // giữ tab của trang (#hom-nay / #bieu-do)
        history.replaceState(history.state, '', location.pathname + location.search + '#' + dau + 'ma=' + tt.ma + '&pp=' + tt.pp + '&k=' + tt.k);
        if (ITCC_KB.khiDoi) ITCC_KB.khiDoi(tt.ma, tt.pp);
      }

      // ===== Chỉ báo kỹ thuật: đường trên biểu đồ giá, mức ngang và các khung phụ đồng bộ với biểu đồ chính =====
      var C = window.ITCC_CB, cbGT = {}, cbS = {}, dongMuc = [], phu = {}, timeIdx = {}, elPhu = $('.kb-phu'), elCBM = $('.kb-cbm'), elCBN = $('.kb-cbn');
      function bat(k) { return chon.indexOf(k) >= 0; }
      function duLieu(v) { return bars.map(function (b, i) { return v[i] == null ? { time: b.time } : { time: b.time, value: v[i] }; }); }
      function mot(x) { return x == null || isNaN(x) ? '—' : x.toFixed(1).replace('.', ','); }
      function gon(x) {
        if (x == null || isNaN(x)) return '—';
        var a = Math.abs(x), dau = x < 0 ? '−' : '';
        return a >= 1e9 ? dau + (a / 1e9).toFixed(2).replace('.', ',') + ' tỷ' : a >= 1e6 ? dau + (a / 1e6).toFixed(1).replace('.', ',') + ' tr' : dau + nf.format(Math.round(a));
      }
      var khongCo = function () { return null; };
      function duongTB(k, mau, kieu) {
        if (!cbS[k]) cbS[k] = chart.addSeries(LightweightCharts.LineSeries, { lineWidth: kieu ? 1 : 2, lineStyle: kieu || 0, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, autoscaleInfoProvider: khongCo });
        cbS[k].applyOptions({ color: M(mau) }); return cbS[k];
      }
      var ICHI_MAU = ['#2962FF', '#C62828', '#0B7A35', '#E08A00'];   // chuyển đổi, cơ sở, mép mây A, mép mây B
      function ichimoku(b, n1, n2, n3) {   // như bieu-do-ve.js: điểm giữa giá cao nhất và thấp nhất n phiên; mây dời tới trước (n2 − 1) phiên
        function giua(n) {
          return b.map(function (x, i) {
            if (i < n - 1) return null;
            for (var h = -Infinity, l = Infinity, j = i - n + 1; j <= i; j++) { if (b[j].high > h) h = b[j].high; if (b[j].low < l) l = b[j].low; }
            return (h + l) / 2;
          });
        }
        var t = giua(n1), k = giua(n2), s = giua(n3), d = n2 - 1;
        function doi(v) { return v.map(function (x, i) { return i < d ? null : v[i - d]; }); }
        return { t: t, k: k, a: doi(t.map(function (x, i) { return x === null || k[i] === null ? null : (x + k[i]) / 2; })), b: doi(s) };
      }
      function veChiBao() {
        cbGT = {}; timeIdx = {}; bars.forEach(function (b, i) { timeIdx[b.time] = i; });
        var c = C.cot(bars, 'close'), co = bars.length > 0;
        CB.forEach(function (d) {
          if (d.loai !== 'tb') return;
          if (co && bat(d.k)) { cbGT[d.k] = d.ema ? C.ema(c, d.n) : C.sma(c, d.n); duongTB(d.k, d.mau).setData(duLieu(cbGT[d.k])); }
          else if (cbS[d.k]) cbS[d.k].setData([]);
        });
        if (co && bat('BB')) {
          var bb = cbGT.BB = C.bollinger(bars, 20, 2);
          duongTB('BBt', CB_K.BB.mau, 0).setData(duLieu(bb.tren)); duongTB('BBd', CB_K.BB.mau, 0).setData(duLieu(bb.duoi)); duongTB('BBg', CB_K.BB.mau, 2).setData(duLieu(bb.giua));
          ['BBt', 'BBd', 'BBg'].forEach(function (k) { cbS[k].applyOptions({ lineWidth: 1 }); });
        } else ['BBt', 'BBd', 'BBg'].forEach(function (k) { if (cbS[k]) cbS[k].setData([]); });
        if (co && bat('ST')) {
          var st = cbGT.ST = C.supertrend(bars, 10, 3);
          duongTB('ST', CB_K.ST.mau).setData(duLieu(st.gia).map(function (p, i) { return p.value == null ? p : { time: p.time, value: p.value, color: M(st.huong[i] < 0 ? MAU.DN : MAU.UP) }; }));
        } else if (cbS.ST) cbS.ST.setData([]);
        if (co && bat('ICHI')) {   // đường chuyển đổi, đường cơ sở và hai mép mây đang nằm ở từng phiên (mây đã dời tới trước 25 phiên); phần mây tương lai xem ở trang mã
          var ic = cbGT.ICHI = ichimoku(bars, 9, 26, 52);
          duongTB('ICt', ICHI_MAU[0]).setData(duLieu(ic.t)); duongTB('ICk', ICHI_MAU[1]).setData(duLieu(ic.k));
          duongTB('ICa', ICHI_MAU[2], 2).setData(duLieu(ic.a)); duongTB('ICb', ICHI_MAU[3], 2).setData(duLieu(ic.b));
          ['ICt', 'ICk'].forEach(function (k) { cbS[k].applyOptions({ lineWidth: 1 }); });
        } else ['ICt', 'ICk', 'ICa', 'ICb'].forEach(function (k) { if (cbS[k]) cbS[k].setData([]); });
        // mức ngang: kẻ trên chuỗi nến, chỉ có chữ trong biểu đồ (không chiếm nhãn trục giá của kịch bản)
        dongMuc.forEach(function (l) { nen.removePriceLine(l); }); dongMuc = []; mucNhan = [];
        function ke(gia, mau, ten, kieu) { dongMuc.push(nen.createPriceLine({ price: gia, color: M(mau), lineWidth: 1, lineStyle: kieu, axisLabelVisible: false, title: '' })); mucNhan.push({ gia: gia, mau: mau, ten: ten }); }
        var gia = co ? bars[bars.length - 1].close : 0;
        if (co && bat('D52')) { var dd = C.dinhDay52(bars); ke(dd.dinh.gia, CB_K.D52.mau, 'Đỉnh 52 tuần', 1); ke(dd.day.gia, CB_K.D52.mau, 'Đáy 52 tuần', 1); }
        if (co && bat('HTKC')) {
          var h = C.hoTroKhangCu(bars, gia);
          h.khangCu.forEach(function (v) { ke(v.gia, '#C62828', 'Kháng cự' + (v.lan > 1 ? ' (' + v.lan + ' lần chạm)' : ''), 2); });
          h.hoTro.forEach(function (v) { ke(v.gia, '#0B7A35', 'Hỗ trợ' + (v.lan > 1 ? ' (' + v.lan + ' lần chạm)' : ''), 2); });
        }
        if (co && bat('FIB')) {
          var f = C.fibonacci(bars, 126);
          if (f) f.muc.forEach(function (m) { ke(m.gia, CB_K.FIB.mau, 'Fibo ' + (m.r * 100).toFixed(1).replace(/\.0$/, '').replace('.', ',') + '%', m.r === 0 || m.r === 1 ? 0 : 3); });
        }
        vePhu(); lamMoi();
        elCBN.querySelector('.kb-dem').textContent = chon.length;
        elBD.setAttribute('aria-label', 'Biểu đồ giá ' + tt.ma + (chon.length ? ', chỉ báo: ' + chon.map(function (k) { return CB_K[k].ten; }).join(', ') : ''));
      }

      // Khung phụ: mỗi chỉ báo một biểu đồ riêng, cùng mốc thời gian với biểu đồ chính nên cuộn/thu phóng khớp nhau
      var XAM = '#8E8E93', PF_RSI = { type: 'custom', minMove: 1, formatter: so, tickmarksFormatter: function (a) { return a.map(function () { return ''; }); } };   // trục RSI chỉ ghi các vạch và giá trị hiện tại, như trang mã
      function kieuRSI(k, n, nguong, thap, cao) { return { rsi: [thap, cao], nguong: nguong, dang: mot, ve: function (p) { p.duong('RSI', C.rsi(bars, n), CB_K[k].mau); } }; }
      var PHU = {
        RSI: kieuRSI('RSI', 14, [70, 50, 30], 22, 78), RSI2: kieuRSI('RSI2', 2, [90, 50, 10], 2, 98),
        MACD: { nguong: [0], dang: so, ve: function (p) {
          var m = C.macd(bars, 12, 26, 9);
          p.cot('Histogram', m.hist, function (v) { return M(v >= 0 ? MAU.UP : MAU.DN); });
          p.duong('MACD', m.macd, CB_K.MACD.mau); p.duong('Tín hiệu', m.tin, '#FF9800');
        } },
        STO: { mien: [0, 100], nguong: [80, 20], dang: mot, ve: function (p) { var s = C.stochastic(bars, 14, 3, 3); p.duong('%K', s.k, '#2962FF'); p.duong('%D', s.d, '#FF9800'); } },
        ADX: { nguong: [20], dang: mot, ve: function (p) { var a = C.adx(bars, 14); p.duong('ADX', a.adx, '#111111'); p.duong('+DI', a.pdi, '#0B7A35', 1); p.duong('−DI', a.mdi, '#D71920', 1); } },
        OBV: { dang: gon, ve: function (p) { var o = C.obv(bars); p.duong('OBV', o, '#2962FF'); p.duong('MA20', C.sma(o, 20), '#FF9800', 1); } },
        MFI: { mien: [0, 100], nguong: [80, 20], dang: mot, ve: function (p) { p.duong('MFI', C.mfi(bars, 14), '#22AB94'); } }
      };
      function taoPhu(k) {
        var dn = PHU[k], el = document.createElement('div'); el.className = 'kb-kp';
        el.innerHTML = '<div class="kb-cg"></div><button type="button" class="x" aria-label="Tắt ' + CB_K[k].ten + '" title="Tắt"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg></button>';
        elPhu.appendChild(el);
        var ch = LightweightCharts.createChart(el, {
          autoSize: true,
          layout: { attributionLogo: false, background: { color: '#FFFFFF' }, textColor: '#555555', fontFamily: getComputedStyle(document.body).fontFamily, fontSize: 11 },
          grid: { vertLines: { visible: false }, horzLines: { visible: false } },
          rightPriceScale: { borderColor: '#E5E5E5', minimumWidth: RONG_TRUC, scaleMargins: { top: 0.22, bottom: 0.06 } },
          timeScale: { borderColor: '#E5E5E5', rightOffset: 2, visible: false, tickMarkFormatter: function (t, k) { var s = typeof t === 'number' ? new Date(t * 1000).toISOString().slice(0, 10) : typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); return k === 0 ? s.slice(0, 4) : k === 1 ? 'Tháng ' + (+s.slice(5, 7)) : s.slice(8, 10) + '/' + s.slice(5, 7); } }, crosshair: { mode: 0 },
          localization: { locale: 'vi-VN', priceFormatter: dn.rsi ? undefined : dn.dang, timeFormatter: function (t) { return ngay(tStr(t)); } },
          handleScroll: { vertTouchDrag: false }
        });
        var p = { k: k, el: el, cg: el.querySelector('.kb-cg'), chart: ch, ss: {}, gt: [], moc: ch.addSeries(LightweightCharts.LineSeries, Object.assign({ visible: false, lastValueVisible: false, priceLineVisible: false }, dn.rsi ? { priceFormat: PF_RSI } : {})) };
        var tuyChon = { priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false };
        if (dn.mien) tuyChon.autoscaleInfoProvider = function () { return { priceRange: { minValue: dn.mien[0], maxValue: dn.mien[1] } }; };
        if (dn.rsi) { tuyChon.priceFormat = PF_RSI; tuyChon.autoscaleInfoProvider = function (goc) { var a = goc(), g = a && a.priceRange; if (g) { g.minValue = Math.min(g.minValue, dn.rsi[0]); g.maxValue = Math.max(g.maxValue, dn.rsi[1]); } return a; }; }
        p.duong = function (ten, v, mau, mong) {
          var s = p.ss[ten] || (p.ss[ten] = ch.addSeries(LightweightCharts.LineSeries, Object.assign({}, tuyChon, { lineWidth: mong ? 1 : 2, lastValueVisible: !p.gt.some(function (g) { return g[0] !== 'Histogram'; }) })));
          s.applyOptions({ color: M(mau) }); s.setData(duLieu(v)); p.gt.push([ten, v, mau, s]);
        };
        p.cot = function (ten, v, mauFn) {
          var s = p.ss[ten] || (p.ss[ten] = ch.addSeries(LightweightCharts.HistogramSeries, Object.assign({}, tuyChon, { lastValueVisible: false })));
          s.setData(bars.map(function (b, i) { return v[i] == null ? { time: b.time } : { time: b.time, value: v[i], color: mauFn(v[i], i) }; })); p.gt.push([ten, v, '#999999', s]);
        };
        ch.subscribeCrosshairMove(function (e) { var t = e && e.time ? tStr(e.time) : null; if (troChuot(ch, t)) cgPhu(p, t); });
        // khung phụ chỉ kéo theo biểu đồ chính; chỉ khi người dùng kéo/thu phóng ngay trên khung phụ thì mới đẩy ngược lại
        ['pointerdown', 'wheel', 'touchstart'].forEach(function (ev) { el.addEventListener(ev, function () { p.luc = Date.now(); }, { passive: true }); });
        el.addEventListener('pointermove', function (e) { if (e.buttons) p.luc = Date.now(); }, { passive: true });
        ch.timeScale().subscribeVisibleLogicalRangeChange(function () { if (Date.now() - (p.luc || 0) < 1500) dongBoKhung(ch); else requestAnimationFrame(function () { if (phu[k] === p) dongBoKhung(chart); }); });   // khung phụ tự xê dịch (đổi sang mã có số nến khác): kéo về khớp biểu đồ chính
        el.querySelector('.x').addEventListener('click', function () { chon = chon.filter(function (x) { return x !== k; }); dongMenu(); veChiBao(); });
        return p;
      }
      function dsPhu() { return CB.filter(function (d) { return phu[d.k]; }).map(function (d) { return phu[d.k]; }); }
      function cgPhu(p, t) {
        var i = t != null && timeIdx[t] != null ? timeIdx[t] : bars.length - 1, dn = PHU[p.k], ds = p.gt.filter(function (g) { return g[0] !== 'Histogram' || p.gt.length === 1; });
        p.cg.innerHTML = '<b>' + CB_K[p.k].ten + '</b>' + (ds.length === 1 ? ' ' + dn.dang(ds[0][1][i]) : ds.map(function (g) { return '<i style="background:' + MH(g[2]) + '"></i>' + g[0] + ' ' + dn.dang(g[1][i]); }).join(''));
      }
      function vePhu() {
        CB.forEach(function (d) {
          if (d.loai !== 'phu') return;
          if (bat(d.k) && !phu[d.k] && bars.length) phu[d.k] = taoPhu(d.k);
          else if (!bat(d.k) && phu[d.k]) { phu[d.k].chart.remove(); phu[d.k].el.remove(); delete phu[d.k]; }
        });
        var ds = dsPhu(), tl = bars.length ? phienSau(bars[bars.length - 1].time, 10) : [];
        ds.forEach(function (p, j) {
          elPhu.appendChild(p.el);   // giữ thứ tự theo danh sách chỉ báo
          var cuoi = j === ds.length - 1; p.el.classList.toggle('cuoi', cuoi); p.chart.applyOptions({ timeScale: { visible: cuoi } });
          p.moc.setData(bars.map(function (b) { return { time: b.time }; }).concat(tl.map(function (t) { return { time: t }; })));
          var co = chart.options(); p.chart.applyOptions({ layout: { background: co.layout.background, textColor: co.layout.textColor }, rightPriceScale: { borderColor: co.rightPriceScale.borderColor }, timeScale: { borderColor: co.timeScale.borderColor } });   // nền sáng/tối theo biểu đồ chính
          p.gt = []; PHU[p.k].ve(p);
          if (p.gt.length) {
            var s = p.gt[p.gt.length - 1][3], la = PHU[p.k].rsi; (p.ke || []).forEach(function (l) { s.removePriceLine(l); });
            p.ke = (PHU[p.k].nguong || []).map(function (g) { return s.createPriceLine({ price: g, color: la ? CB_K[p.k].mau : XAM, lineWidth: la ? 2 : 1, lineStyle: 2, axisLabelVisible: !!la, axisLabelColor: toi() ? '#222226' : '#F1F1F1', axisLabelTextColor: toi() ? '#F1F1F1' : '#333333', title: '' }); });
          }
          cgPhu(p, null);
        });
        chart.applyOptions({ timeScale: { visible: !ds.length } }); elBD.classList.toggle('co-phu', ds.length > 0); elBD.style.setProperty('--kb-so-phu', ds.length);
        dongBoKhung(chart);
      }
      // Đồng bộ khung nhìn và con trỏ giữa biểu đồ chính và các khung phụ
      var dangDB = false;
      function dongBoKhung(nguon) {
        if (dangDB) return;
        var r = nguon.timeScale().getVisibleLogicalRange(); if (!r) return;
        dangDB = true;
        [chart].concat(dsPhu().map(function (p) { return p.chart; })).forEach(function (c) {
          if (c === nguon) return;
          var o = c.timeScale().getVisibleLogicalRange();
          if (!o || Math.abs(o.from - r.from) > 1e-3 || Math.abs(o.to - r.to) > 1e-3) c.timeScale().setVisibleLogicalRange({ from: r.from, to: r.to });
        });
        dangDB = false;
      }
      // con trỏ đang ở khung nào thì khung đó dẫn; sự kiện rời khung chỉ có hiệu lực nếu chính khung đó đang dẫn
      var dangTro = null;
      function troChuot(nguon, t) {
        if (t) dangTro = nguon; else if (dangTro && dangTro !== nguon) return false; else dangTro = null;
        var i = t != null ? timeIdx[t] : null;
        if (nguon !== chart) { if (i != null) chart.setCrosshairPosition(bars[i].close, t, nen); else chart.clearCrosshairPosition(); chuGiai(t); }
        dsPhu().forEach(function (p) {
          if (p.chart === nguon) return;
          var g = p.gt.filter(function (x) { return x[0] !== 'Histogram'; })[0] || p.gt[0], v = i != null && g ? g[1][i] : null;
          if (v != null) p.chart.setCrosshairPosition(v, t, g[3]); else p.chart.clearCrosshairPosition();
          cgPhu(p, t);
        });
        return true;
      }

      // Bảng chọn chỉ báo
      var cuonMo = 0;   // bật khung phụ làm trang dài ra, trình duyệt tự dời vài px: chỉ đóng bảng khi người dùng cuộn thật
      function moMenu() {
        var r = elCBN.getBoundingClientRect(), w = Math.min(360, window.innerWidth - 24);
        elCBM.hidden = false; cuonMo = window.pageYOffset; elCBN.setAttribute('aria-expanded', 'true');
        elCBM.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + 'px';
        var tren = r.bottom + 6, cao = elCBM.offsetHeight;
        elCBM.style.top = (tren + cao > window.innerHeight - 12 ? Math.max(12, window.innerHeight - cao - 12) : tren) + 'px';
        elCBM.querySelectorAll('input').forEach(function (x) { x.checked = bat(x.value); var v = x.parentNode.querySelector('.v'); if (v) v.setAttribute('style', 'background:' + MH(CB_K[x.value].mau)); });
      }
      function dongMenu() { elCBM.hidden = true; elCBN.setAttribute('aria-expanded', 'false'); }
      elCBN.addEventListener('click', function (e) { e.stopPropagation(); if (elCBM.hidden) moMenu(); else dongMenu(); });
      document.addEventListener('click', function (e) { if (!elCBM.hidden && !elCBM.contains(e.target) && e.target !== elCBN) dongMenu(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !elCBM.hidden) { dongMenu(); elCBN.focus(); } });
      window.addEventListener('scroll', function () { if (!elCBM.hidden && Math.abs(window.pageYOffset - cuonMo) > 48) dongMenu(); }, { passive: true });
      elCBM.addEventListener('change', function (e) {
        var x = e.target; if (!x.value || !CB_K[x.value]) return;
        chon = chon.filter(function (k) { return k !== x.value; }); if (x.checked) chon.push(x.value);
        veChiBao(); chuGiai(null);
      });
      elCBM.addEventListener('click', function (e) {
        var a = e.target.getAttribute && e.target.getAttribute('data-act'); if (!a) return;
        if (a === 'dong') { dongMenu(); return; }
        chon = a === 'xoa' ? [] : (CB_PP[tt.pp] || []).slice();
        moMenu(); veChiBao(); chuGiai(null);
      });
      // Nến: dữ liệu ngày + nến hôm nay tạm tính từ giá trong phiên (vẽ nhạt hơn)
      function ghepNen(ma) {
        var g = nenCache[ma] || [], x = TP[ma];
        if (!x || !g.length || x.phien <= g[g.length - 1].time) return g;
        var gia = +x.gia, mo = +x.mo || (ma === CS ? g[g.length - 1].close : gia);   // chỉ số: gói trong phiên không có giá mở, lấy đóng cửa phiên trước
        return g.concat([{ time: x.phien, open: mo, high: Math.max(+x.cao || gia, mo, gia), low: Math.min(+x.thap || gia, mo, gia), close: gia, value: +x.kl || 0, tam: true }]);
      }
      var dongHT = null;   // đường giá hiện tại: cố định theo giá mới nhất, không đổi khi kéo biểu đồ
      function datNen() {
        bars = ghepNen(tt.ma);
        if (dongHT) { nen.removePriceLine(dongHT); dongHT = null; }
        var t = toi(), up = M(MAU.UP), dn = M(MAU.DN), klU = t ? 'rgba(38,217,128,' : 'rgba(11,122,53,', klD = t ? 'rgba(255,77,90,' : 'rgba(215,25,32,';   // màu, độ đậm như mauNen() của trang mã
        nen.applyOptions({ upColor: up, downColor: dn, borderUpColor: up, borderDownColor: dn, wickUpColor: up, wickDownColor: dn });
        nen.setData(bars.map(function (b) {
          if (!b.tam) return b;
          var c = b.close >= b.open ? (t ? '#8DEBBE' : '#7CC49A') : (t ? '#FF9EA5' : '#EE8A8E');
          return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, color: c, borderColor: c, wickColor: c };
        }));
        kl.setData(bars.map(function (b, i) { return { time: b.time, value: b.value, color: (i && b.close < bars[i - 1].close ? klD : klU) + (b.tam ? (t ? '.3)' : '.18)') : (t ? '.6)' : '.35)')) }; }));
        tuongLai.setData(bars.length ? phienSau(bars[bars.length - 1].time, 10).map(function (t) { return { time: t }; }) : []);
        if (bars.length) dongHT = nen.createPriceLine({ price: bars[bars.length - 1].close, color: M('#111111'), lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' });
        if (ve) ve.napLai();
        if (ss) ss.cap();
      }
      // Đưa khung nhìn về phiên mới nhất và để trục giá tự co giãn theo giá hiện tại
      function veGiaHienTai() {
        chart.priceScale('right').applyOptions({ autoScale: true });
        datKhung(); lamMoi(); kiemNutVe();
      }

      // Điểm đánh dấu trên nến: ngày tín hiệu và ngày mua thật của vị thế đang giữ (giá vốn), theo thứ tự thời gian
      function vachNen(r) {
        if (!r) return [];
        var co = {}; bars.forEach(function (b) { co[b.time] = 1; });
        var o = [], v = vtCua(r), lb = banCua(r);
        if (lb) {
          if (co[lb.ngay_mua]) o.push({ time: lb.ngay_mua, position: 'belowBar', color: M(MAU.mua2), shape: 'arrowUp', text: 'Mua ' + so(lb.gia_mua) });
          var nb = lb.da_khop ? lb.ngay_ban : lb.ngay_tin_hieu;
          if (co[nb]) o.push({ time: nb, position: 'aboveBar', color: M(MAU.DN), shape: 'arrowDown', text: lb.da_khop ? 'Bán ' + so(lb.gia_ban) : lb.ten });
          if (lb.da_khop && lb.ngay_tin_hieu !== lb.ngay_ban && co[lb.ngay_tin_hieu]) o.push({ time: lb.ngay_tin_hieu, position: 'aboveBar', color: M(MAU.cat), shape: 'circle', text: '' });   // phiên tín hiệu (đóng cửa thủng mức): chỉ chấm, chữ ở thẻ
        }
        if (!lb && v && co[v.ngay_mua]) o.push({ time: v.ngay_mua, position: 'belowBar', color: M(MAU.mua2), shape: 'arrowUp', text: soLanMua(v) > 1 ? 'Mua lần 1' : 'Mua ' + so(v.gia_von) });
        if (!lb && r.ngay_tin_hieu && co[r.ngay_tin_hieu] && !(v && r.ngay_tin_hieu === v.ngay_mua)) {
          var ban = /^BAN/.test(r.trang_thai);
          var chu = TT_VACH[r.trang_thai] || (ban ? 'Bán' : r.phuong_phap === 'FIBO' ? 'Đỉnh sóng' : r.phuong_phap === 'NEN' ? 'Bứt phá' : v ? 'Tín hiệu mua' : 'Mua');
          o.push({ time: r.ngay_tin_hieu, position: ban ? 'aboveBar' : 'belowBar', color: M(ban ? MAU.DN : MAU.mua1), shape: ban ? 'arrowDown' : 'arrowUp', text: chu });
        }
        // Lệnh đã đóng trước đó của phương pháp này (lenh_dong) trong khung nến: mũi tên mua / bán kèm giá (Hưng 10/12: "không thấy lệnh trước mua ở đâu")
        (lenhCache[r.ma] || []).forEach(function (l) {
          if (l.phuong_phap !== r.phuong_phap || (lb && l.ngay_mua === lb.ngay_mua) || (v && l.ngay_mua === v.ngay_mua)) return;
          if (co[l.ngay_mua]) o.push({ time: l.ngay_mua, position: 'belowBar', color: M(MAU.mua2), shape: 'arrowUp', text: 'Mua ' + so(l.gia_von) });
          if (co[l.ngay_ban]) o.push({ time: l.ngay_ban, position: 'aboveBar', color: M(+l.lai >= 0 ? MAU.UP : MAU.DN), shape: 'arrowDown', text: 'Bán ' + so(l.gia_ban) + ' (' + pt(+l.lai) + ')' });
        });
        o.sort(function (a, b) { return a.time < b.time ? -1 : 1; });
        // Màn hẹp (< 600 px): chữ trên mũi tên đè nhãn mức giá, nên chỉ giữ mũi tên; chạm gần mũi tên thì chữ hiện ở dòng chú giải (chuGiai)
        mocNen = o.map(function (m) { return { time: m.time, text: m.text, color: m.color, ban: m.shape === 'arrowDown' }; });
        return hep() ? o.map(function (m) { return Object.assign({}, m, { text: '' }); }) : o;
      }

      // token lúc mở trang hết hạn sau 1 giờ: mỗi lần tải lấy phiên còn hạn (tự làm mới). Kết quả giữ lại (bảng gọi trước khi rê chuột).
      var dangNen = {}, dangMa = {}, lenhCache = {}, dangLenh = {};
      function napLenh(ma) {   // lệnh đã đóng của mã (mọi phương pháp), để vẽ điểm mua/bán cũ; lỗi thì bỏ qua
        if (lenhCache[ma] || ma === CS) return Promise.resolve();
        return dangLenh[ma] || (dangLenh[ma] = phienTK().then(function (p) { return api('/rest/v1/lenh_dong?select=phuong_phap,ngay_mua,ngay_ban,gia_von,gia_ban,lai&ma=eq.' + encodeURIComponent(ma), {}, p ? p.access_token : token); })
          .then(function (a) { lenhCache[ma] = a || []; }, function () { delete dangLenh[ma]; }));
      }
      function napNen(ma) {
        if (nenCache[ma]) return Promise.resolve(nenCache[ma]);
        if (ma === CS) return dangNen[ma] || (dangNen[ma] = fetch('assets/data/vnindex.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
          return (nenCache[ma] = (d.bars || []).map(function (x) { return { time: x[0], open: x[1], high: x[2], low: x[3], close: x[4], value: x[5] }; }));
        }, function (e) { delete dangNen[ma]; throw e; }));
        return dangNen[ma] || (dangNen[ma] = phienTK().then(function (p) { return api('/rest/v1/kich_ban?select=nen&phuong_phap=eq.BOT&ma=eq.' + encodeURIComponent(ma) + '&limit=1', {}, p ? p.access_token : token); }).then(function (a) {
          return (nenCache[ma] = ((a[0] || {}).nen || []).map(function (x) { return { time: x[0], open: x[1], high: x[2], low: x[3], close: x[4], value: x[5] }; }));
        }, function (e) { delete dangNen[ma]; throw e; }));
      }
      function napMa(ma) {   // mọi phương pháp của một mã (gồm dòng "Không có tín hiệu") để xem trạng thái khi đổi phương pháp
        if (daNap[ma]) return Promise.resolve();
        return dangMa[ma] || (dangMa[ma] = phienTK().then(function (p) { return api('/rest/v1/kich_ban?select=' + COT_NHE + '&ma=eq.' + encodeURIComponent(ma), {}, p ? p.access_token : token); }).then(function (a) {
          theo[ma] = theo[ma] || {}; a.filter(conDung).forEach(function (r) { if (!theo[ma][r.phuong_phap]) theo[ma][r.phuong_phap] = gopThem(r); }); daNap[ma] = true;
        }, function () { delete dangMa[ma]; }));
      }
      function giaoTruoc(ma) { if (theo[ma]) { napNen(ma).catch(function () {}); napMa(ma); } }   // rê chuột/chạm vào dòng: tải trước để bấm là có ngay

      function hienThi(doiMa) {
        var ma = tt.ma; hien = (theo[ma] || {})[tt.pp] || null; nutBam();
        var lay = Promise.all([napNen(ma), napMa(ma), napLenh(ma)]);
        lay.then(function () {
          if (ma !== tt.ma) return;   // đã chọn mã khác trong lúc tải
          hien = (theo[ma] || {})[tt.pp] || null;
          khongVe(nenCache[ma] && nenCache[ma].length ? '' : 'Chưa có dữ liệu giá của ' + ma);
          if (doiMa) { if (ve) ve.doiMa(ma); if (dvB) ITCC_DOC_VUNG.tat(); datNen(); }
          veChiBao();
          var r = hien;
          dauNen.setMarkers(vachNen(r));
          veMuc(); chuGiai(null);
          veGiaHienTai();   // mỗi lần đổi mã hoặc phương pháp: về phiên mới nhất, thấy giá hiện tại
        }).catch(function () {
          if (ma !== tt.ma) return;
          khongVe('Không tải được biểu đồ ' + ma, true);
          $('.kb-tom').innerHTML = '<div class="kb-dau"><h3>' + esc(ma) + '</h3></div>'; $('.kb-o').innerHTML = $('.kb-cuoi').innerHTML = ''; $('.kb-thang').style.display = 'none';
        });
      }

      box.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-cpp]'); if (b) chonMa(tt.ma, b.getAttribute('data-cpp'));
        var c = e.target.closest && e.target.closest('.kb-chep'); if (c && kbR) chepTomTat(kbR, c); });
      function chonMa(ma, pp) {
        ma = String(ma || '').trim().toUpperCase(); if (ma === 'VNI' && !theo.VNI) ma = CS;
        if (!theo[ma]) return false;
        var doi = ma !== tt.ma; if (doi && tt.ma && tt.ma !== CS) maTruoc = tt.ma; tt.ma = ma; if (pp && DS_PP.indexOf(pp) >= 0 && pp !== tt.pp) { tt.pp = pp; chon = (CB_PP[pp] || []).slice(); veLoc(); } hienThi(doi); return true;
      }
      // Nút VNINDEX trên thanh điều khiển: sang VN-Index; đang ở VN-Index thì nút ghi mã vừa xem để quay lại
      var maTruoc = '';
      try { var mc = String(localStorage.getItem('itcc_ma_cuoi') || '').toUpperCase(); if (mc !== CS && theo[mc]) maTruoc = mc; } catch (e) {}
      function maVe() { return maTruoc || (dongPP(tt.pp)[0] || {}).ma || mas[0]; }
      $('.kb-vni').addEventListener('click', function () { chonMa(tt.ma === CS ? maVe() : CS); });
      elTim.addEventListener('change', function () { if (!chonMa(elTim.value)) elTim.value = tt.ma; });
      elTim.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (!chonMa(elTim.value)) elTim.value = tt.ma; elTim.blur(); } });
      elTim.addEventListener('focus', function () { elTim.select(); });
      // Gõ mã trên biểu đồ để đổi nhanh (như trang mã, Hưng 15/12/2026): bấm vào biểu đồ rồi gõ mã; đủ 3 ký tự là tự đổi,
      // mã dài hơn thì gõ tiếp rồi Enter. Chỉ máy tính có chuột; đang gõ trong ô nhập thì bỏ qua.
      (function () {
        if (!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches)) return;
        if (!document.getElementById('kb-go-css')) { var st = document.createElement('style'); st.id = 'kb-go-css';
          st.textContent = '.kb-go-gy{position:absolute;top:6px;right:86px;z-index:5;font-size:var(--co-12);color:var(--chu-phu);background:color-mix(in srgb,var(--trang) 90%,transparent);padding:1px 4px;border-radius:4px;pointer-events:none}' +
            '.kb-go-o{position:absolute;top:40%;left:50%;transform:translate(-50%,-50%);z-index:6;font:700 var(--co-34) var(--phong);letter-spacing:2px;color:var(--chu);background:color-mix(in srgb,var(--trang) 95%,transparent);border:1px solid var(--vien);border-radius:var(--bo-the);padding:10px 26px;box-shadow:var(--bong-noi);pointer-events:none}' +
            '.kb-go-o.loi{color:var(--giam);border-color:var(--giam);font-size:var(--co-18);letter-spacing:0}.kb-go-o[hidden],.kb-go-gy[hidden]{display:none}';
          document.head.appendChild(st); }
        var chonBD = false, go = '', hen = 0;
        var o = document.createElement('div'); o.className = 'kb-go-o'; o.hidden = true; o.setAttribute('role', 'status'); o.setAttribute('aria-live', 'polite');
        var gy = document.createElement('div'); gy.className = 'kb-go-gy'; gy.textContent = 'Gõ mã để đổi'; gy.hidden = true;
        elBD.appendChild(gy); elBD.appendChild(o);
        function hienGo(chu, loi) { o.textContent = chu; o.classList.toggle('loi', !!loi); o.hidden = false; clearTimeout(hen); hen = setTimeout(function () { go = ''; o.hidden = true; }, loi ? 1500 : 3000); }
        function moGo(m) { go = ''; if (m === 'VNI' && !theo.VNI) m = CS; if (m === tt.ma || chonMa(m)) { clearTimeout(hen); o.hidden = true; } else hienGo('Không có ' + m + ' trong danh sách tín hiệu', true); }
        document.addEventListener('pointerdown', function (e) {
          chonBD = elBD.contains(e.target) || !!(e.target.closest && e.target.closest('.kb-vethanh'));
          gy.hidden = !chonBD; if (!chonBD) { go = ''; o.hidden = true; }
        }, true);
        window.addEventListener('keydown', function (e) {
          if (!chonBD || e.ctrlKey || e.altKey || e.metaKey) return;
          var t = e.target || {}; if (/INPUT|TEXTAREA|SELECT/.test(t.tagName || '') || t.isContentEditable) return;
          var k = e.key || '';
          if (/^[a-zA-Z0-9]$/.test(k)) {
            if (go.length >= 8) return;
            go += k.toUpperCase(); hienGo(go + (go.length < 3 ? '_' : ''));
            if (go.length === 3) { var dai = mas.some(function (x) { return x.length > 3 && x.indexOf(go) === 0; }); if (theo[go] || !dai) moGo(go); }
          } else if (!go) return;             // chưa gõ gì: Esc, Delete… để công cụ vẽ xử lý
          else if (k === 'Backspace') { go = go.slice(0, -1); if (go) hienGo(go); else { clearTimeout(hen); o.hidden = true; } }
          else if (k === 'Escape') { go = ''; o.hidden = true; }
          else if (k === 'Enter') moGo(go);
          else return;
          e.preventDefault(); e.stopImmediatePropagation();
        }, true);
      })();
      function chonPP(v) {
        if (!v || v === tt.pp || DS_PP.indexOf(v) < 0) return;
        tt.pp = v; chon = (CB_PP[v] || []).slice(); nhomChon = ''; veLoc();
        hienThi(false);   // giữ mã đang xem (Hưng 10/12/2026): mã không có tín hiệu theo phương pháp mới vẫn hiện biểu đồ, thẻ ghi trạng thái
      }
      box.querySelectorAll('.kb-ppc').forEach(function (sel) { sel.addEventListener('change', function () {
        if (this.value === '__TK') { hienTK = true; veOpsPP(); try { if (this.showPicker) this.showPicker(); } catch (e) {} return; }
        chonPP(this.value);
      }); });
      ITCC_KB.chonPP = chonPP;
      $('.kb-tab').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; nhomChon = b.getAttribute('data-n'); veLoc(); nutBam(); });
      function denBieuDo(dau) { var k = $('.kb-khung'), r = k.getBoundingClientRect(); if (dau || r.top > window.innerHeight * 0.55 || r.bottom < 120) k.scrollIntoView({ behavior: 'smooth', block: dau ? 'start' : 'nearest' }); }
      $('.kb-bang').addEventListener('click', function (e) { var tr = e.target.closest('tr[data-ma]'); if (tr && chonMa(tr.getAttribute('data-ma'), tt.pp)) denBieuDo(); });
      $('.kb-bang').addEventListener('keydown', function (e) { var tr = e.target.closest('tr[data-ma]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (chonMa(tr.getAttribute('data-ma'), tt.pp)) denBieuDo(); } });
      ['mouseover', 'focusin', 'touchstart'].forEach(function (ev) { box.addEventListener(ev, function (e) { var x = e.target.closest && e.target.closest('[data-ma]'); if (x) giaoTruoc(x.getAttribute('data-ma')); }, { passive: true }); });
      box.querySelectorAll('.kb-k button').forEach(function (b) { b.addEventListener('click', function () { tt.k = b.getAttribute('data-v'); nutBam(); datKhung(); }); });
      $('.kb-co').addEventListener('click', function (e) { var b = e.target.closest('.kb-chip'); if (b && chonMa(b.getAttribute('data-ma'), b.getAttribute('data-pp'))) denBieuDo(); });
      $('.kb-kb').addEventListener('change', function () { veMuc(); });
      // bấm mã trong bảng vị thế / tín hiệu bên dưới để xem biểu đồ
      ITCC_KB.chonMa = function (ma, pp) { if (chonMa(ma, pp || 'BOT')) denBieuDo(true); };
      ITCC_KB.giaoTruoc = giaoTruoc;

      // Giá trong phiên cho cả danh sách: một lần hỏi gia_hien_tai cho mọi mã, làm mới khi máy nhà báo qua Realtime,
      // dự phòng 5 phút/lần (15 phút nếu Realtime đang nối). Tab ẩn hoặc ngoài giờ thì không hỏi.
      var lanHoi = 0, rt = false, ws = null, loiWS = 0;
      function phienTK() { return window.ITCC_PHIEN ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve({ access_token: token }); }
      function trongGio() { var v = new Date(Date.now() + 7 * 36e5), ph = v.getUTCHours() * 60 + v.getUTCMinutes(), d = v.getUTCDay(); return d > 0 && d < 6 && ph >= 540 && ph <= 920; }
      function layTP() {
        if (document.hidden) return;
        lanHoi = Date.now();
        phienTK().then(function (p) {
          if (!p) return;
          return api('/rest/v1/gia_hien_tai?select=ma,phien,mo,cao,thap,gia,kl,cap_nhat&ma=in.(' + mas.concat([CS]).join(',') + ')', {}, p.access_token).then(function (a) {
            var moi = {}, doi = false;
            (a || []).forEach(function (x) {
              if (x.ma === CS && x.gia) x = { ma: CS, phien: x.phien, gia: +x.gia * 1000, kl: 0, cap_nhat: x.cap_nhat };   // chỉ số: điểm → cùng thang với nến (điểm nhân 1.000)
              if (x.gia && theo[x.ma] && x.phien > phien) moi[x.ma] = x;
            });
            Object.keys(moi).concat(Object.keys(TP)).forEach(function (m) { if (!moi[m] !== !TP[m] || (moi[m] && moi[m].cap_nhat !== TP[m].cap_nhat)) doi = true; });
            if (!doi) return;
            TP = moi; veCo();
            if (bars.length) { var o = elBD.clientWidth && chart.timeScale().getVisibleLogicalRange(); datNen(); veChiBao(); if (o) chart.timeScale().setVisibleLogicalRange(o); veMuc(); chuGiai(null); }
          });
        }).catch(function () {});
      }
      function noiRT() {
        if (ws || !window.WebSocket || !window.ITCC_PHIEN) return;
        phienTK().then(function (p) {
          if (!p || ws) return;
          var TOP = 'realtime:trang-chu-song', ref = 0, t1, t2, SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', K = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
          ws = new WebSocket(SB.replace('https', 'wss') + '/realtime/v1/websocket?apikey=' + K + '&vsn=1.0.0');
          var gui = function (tp, ev, pl) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: tp, event: ev, payload: pl, ref: String(++ref) })); };
          ws.onopen = function () {
            gui(TOP, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: true }, access_token: p.access_token });
            t1 = setInterval(function () { gui('phoenix', 'heartbeat', {}); }, 25000);
            t2 = setInterval(function () { phienTK().then(function (q) { if (q) gui(TOP, 'access_token', { access_token: q.access_token }); }); }, 10 * 6e4);
          };
          ws.onmessage = function (e) {
            var m; try { m = JSON.parse(e.data); } catch (x) { return; }
            if (m.topic !== TOP) return;
            var pl = m.payload || {};
            if (m.event === 'phx_reply') { if (pl.status === 'ok') { rt = true; loiWS = 0; } else ws.close(); }
            else if (m.event === 'broadcast') layTP();
            else if (m.event === 'phx_error' || m.event === 'phx_close' || (m.event === 'system' && pl.status === 'error')) ws.close();
          };
          ws.onclose = function () { clearInterval(t1); clearInterval(t2); ws = null; rt = false; loiWS++; setTimeout(noiRT, Math.min(6e4, 5000 * loiWS)); };
        });
      }
      setInterval(function () { if (!document.hidden && trongGio() && Date.now() - lanHoi >= (rt ? 15 : 5) * 6e4) layTP(); }, 6e4);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) layTP(); });
      veCo(); layTP(); noiRT();
      hienThi(true);
    }).catch(function (e) { if (window.console) console.error(e); box.innerHTML = '<p class="sub">Không tải được kịch bản. Thử tải lại trang.</p>'; });
  };
})();
