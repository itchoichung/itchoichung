/* Bộ biểu đồ BCTC quý của tab Phân tích trang mã (dac-ta/phan-tich-tai-chinh.md). SVG tự vẽ, không thư viện.
   ITCC_TC.ve(khung, số, nhóm): khung = phần tử trống, số = build/data/tai_chinh/<ma>.json, nhóm = 'buc-tranh' | 'tang-truong'.
   Hai đại lượng khác đơn vị không vẽ chung một khung hai trục: tỷ lệ nằm ở dải riêng ngay dưới, chung trục quý.
   Xem theo năm (dac-ta/bctc-theo-nam.md): S.nam cùng dạng với số quý; theoNam(S) và boNam(b) đổi số, nhãn rồi dùng lại nguyên phần vẽ. */
(function () {
  'use strict';
  // Màu theo khoản mục, lấy từ biến của build/token_css.py. Chuỗi: [khóa, tên, màu, {d: đường, an: ẩn sẵn, m: nét đứt}]
  var CHU = 'chu', DO = 'do', HONG = 'do-nhat', DUONG = 'duong', VANG = 'vang', XAM = 'chu-mo-3', NHAT = 'xam-dam';
  var LNST = ['lnst', 'LNST công ty mẹ', DUONG, { d: 1 }];
  var THUONG = {
    'buc-tranh': [
      { id: 'tai-san', ten: 'Tài sản', kieu: 'chong', tong: ['ts', 'Tổng tài sản'],
        c: [['tien', 'Tiền, tiền gửi', CHU], ['phai_thu', 'Phải thu', HONG], ['ton_kho', 'Tồn kho', DO], ['dau_tu', 'Đầu tư tài chính', DUONG], ['do_dang', 'Xây dựng dở dang', VANG], ['tscd', 'Tài sản cố định', XAM], ['ts_khac', 'Khác', NHAT]],
        dai: { ten: 'Tiền / tổng tài sản', c: [['r_tien', 'Tiền / tổng tài sản', CHU, { d: 1 }]] } },
      { id: 'nguon-von', ten: 'Nguồn vốn', kieu: 'chong', tong: ['ts', 'Tổng nguồn vốn'],
        c: [['vay', 'Nợ vay', DO], ['no_khac', 'Nợ chiếm dụng', HONG], ['von_dl', 'Vốn điều lệ', CHU], ['giu_lai', 'Lợi nhuận giữ lại, thặng dư, quỹ', XAM], ['kks', 'Cổ đông không kiểm soát', NHAT]],
        dai: { ten: 'Nợ vay / tổng nguồn vốn', c: [['r_vay', 'Nợ vay / tổng nguồn vốn', DO, { d: 1 }]] } },
      { id: 'ket-qua', ten: 'Kết quả kinh doanh', kieu: 'chong', moc: ['dt', 'Doanh thu'],
        c: [['dt', 'Doanh thu thuần', CHU]], dai: { ten: 'LNST công ty mẹ', dv: 'ty', cao: 96, c: [['lnst', 'LNST công ty mẹ', DO]] } },
      { id: 'loi-nhuan', ten: 'Cơ cấu lợi nhuận', kieu: 'chong', tong: ['lntt', 'Lợi nhuận trước thuế'],
        c: [['ln_kd', 'Kinh doanh chính', CHU], ['ln_tc', 'Tài chính ròng', DO], ['ln_ld', 'Liên doanh, liên kết', HONG], ['ln_khac', 'Khác', NHAT], LNST] },
      { id: 'chi-phi', ten: 'Cơ cấu chi phí', kieu: 'chong', tong: [null, 'Tổng chi phí'],
        c: [['gia_von', 'Giá vốn', CHU], ['cp_bh', 'Bán hàng', DO], ['cp_ql', 'Quản lý', HONG], ['lai_vay', 'Lãi vay', DUONG], ['cp_tc', 'Tài chính khác', NHAT]],
        dai: { ten: 'Bán hàng, quản lý / doanh thu', c: [['r_cpbq', 'Bán hàng, quản lý / doanh thu', DO, { d: 1 }]] } },
      { id: 'dong-tien', ten: 'Lưu chuyển tiền tệ', kieu: 'chong', moc: ['lc_kd', 'Tiền từ kinh doanh'],
        c: [['lc_kd', 'Kinh doanh', CHU], ['lc_dt', 'Đầu tư', NHAT], ['lc_tc', 'Tài chính', DO], ['tien_ck', 'Tiền cuối kỳ', DUONG, { d: 1 }]] }],
    'tang-truong': [
      { id: 'tang', ten: 'Tăng trưởng so cùng kỳ', kieu: 'nhom', dv: '%', moc: ['tt_dt', 'Doanh thu'],
        c: [['tt_dt', 'Doanh thu', CHU], ['tt_ln', 'LNST công ty mẹ', DO]], ghi: 'Kỳ có mức cùng kỳ âm, gần 0 hoặc tăng trên 300% để trống vì tỷ lệ không có nghĩa.' },
      { id: 'bien', ten: 'Biên lợi nhuận', dv: '%', moc: ['bg4', 'Biên gộp 12 tháng'],
        c: [['bg4', 'Biên gộp 12 tháng', CHU, { d: 1 }], ['br4', 'Biên ròng 12 tháng', DO, { d: 1 }], ['bg', 'Biên gộp từng quý', DUONG, { d: 1, m: 1 }], ['br', 'Biên ròng từng quý', VANG, { d: 1, m: 1 }]] },
      { id: 'lai-tang', ten: 'Các tầng lợi nhuận', kieu: 'nhom', moc: ['gop', 'Lãi gộp'],
        c: [['gop', 'Lãi gộp', CHU], ['ebitda', 'EBITDA', DO], ['ebit', 'EBIT', HONG, { an: 1 }], ['lntt', 'Lợi nhuận trước thuế', NHAT, { an: 1 }]] },
      { id: 'sinh-loi', ten: 'Hiệu suất sinh lời', dv: '%', moc: ['roe', 'ROE 12 tháng'],
        c: [['roe', 'ROE 12 tháng', DO, { d: 1 }], ['roa', 'ROA 12 tháng', CHU, { d: 1 }]] },
      { id: 'dupont', ten: 'ROE đến từ đâu', bang: 1 },
      { id: 'ton-kho', ten: 'Tồn kho và tiền khách trả trước', kieu: 'nhom', moc: ['ton_kho', 'Tồn kho'],
        c: [['ton_kho', 'Tồn kho', CHU], ['tra_truoc', 'Người mua trả tiền trước', DO]],
        dai: { ten: 'Tồn kho / tổng tài sản', c: [['r_ton', 'Tồn kho / tổng tài sản', CHU, { d: 1 }]] } }],
    'suc-khoe': [
      { id: 'tien-lai', ten: 'Lợi nhuận có thành tiền không', kieu: 'nhom', moc: ['kd4', 'Tiền từ kinh doanh 12 tháng'],
        c: [['ln4', 'LNST công ty mẹ 12 tháng', NHAT], ['kd4', 'Tiền từ kinh doanh 12 tháng', CHU]], ghi: 'Tiền thấp hơn lợi nhuận nhiều kỳ liền: xem phải thu, tồn kho tăng ở biểu đồ vòng quay vốn.' },
      { id: 'no-rong', ten: 'Nợ vay ròng', kieu: 'chong', moc: ['no_rong', 'Nợ vay ròng'],
        c: [['no_rong', 'Nợ vay trừ tiền, tiền gửi', DO]], dai: { ten: 'Nợ vay ròng / EBITDA 12 tháng', dv: 'lần', c: [['no_ebitda', 'Nợ vay ròng / EBITDA 12 tháng', CHU, { d: 1 }]] }, ghi: 'Số âm: tiền và tiền gửi nhiều hơn nợ vay.' },
      { id: 'tra-lai', ten: 'Khả năng trả lãi vay', kieu: 'nhom', moc: ['ebit4', 'EBIT 12 tháng'],
        c: [['ebit4', 'EBIT 12 tháng', CHU], ['lai4', 'Lãi vay 12 tháng', DO]], dai: { ten: 'EBIT / lãi vay', dv: 'lần', c: [['tra_lai', 'EBIT / lãi vay', DUONG, { d: 1 }]] }, ghi: 'Trên 50 lần để trống: lãi vay không đáng kể.' },
      { id: 'vong-quay', ten: 'Vốn nằm ở kho và khách nợ bao lâu', dv: 'ngày', moc: ['ngay_ton', 'Số ngày tồn kho'],
        c: [['ngay_ton', 'Số ngày tồn kho', CHU, { d: 1 }], ['ngay_thu', 'Số ngày phải thu', DO, { d: 1 }]], ghi: 'Tồn kho chia giá vốn, phải thu chia doanh thu 12 tháng, nhân 365. Phải thu gồm cả khoản phải thu ngoài bán hàng. Trên 3.000 ngày để trống.' }]
  };
  var NGAN_HANG = {
    'buc-tranh': [
      { id: 'tai-san', ten: 'Tài sản', kieu: 'chong', tong: ['ts', 'Tổng tài sản'],
        c: [['cho_vay', 'Cho vay khách hàng', CHU], ['ck', 'Chứng khoán', DO], ['tctd', 'Gửi, cho vay ngân hàng khác', HONG], ['tien_nhnn', 'Tiền mặt, gửi NHNN', DUONG], ['ts_khac', 'Khác', NHAT]] },
      { id: 'nguon-von', ten: 'Nguồn vốn', kieu: 'chong', tong: ['ts', 'Tổng nguồn vốn'],
        c: [['tg_kh', 'Tiền gửi khách hàng', CHU], ['gtcg', 'Giấy tờ có giá', HONG], ['vay_tctd', 'Gửi, vay ngân hàng khác', DO], ['no_khac', 'Nợ khác, NHNN', NHAT], ['von', 'Vốn chủ', DUONG]],
        dai: { ten: 'Vốn chủ / tổng tài sản', c: [['r_von', 'Vốn chủ / tổng tài sản', DUONG, { d: 1 }]] } },
      { id: 'ket-qua', ten: 'Kết quả kinh doanh', kieu: 'chong', moc: ['toi', 'Tổng thu nhập'],
        c: [['toi', 'Tổng thu nhập hoạt động', CHU]], dai: { ten: 'LNST công ty mẹ', dv: 'ty', cao: 96, c: [['lnst', 'LNST công ty mẹ', DO]] } },
      { id: 'loi-nhuan', ten: 'Cơ cấu thu nhập', kieu: 'chong', tong: ['toi', 'Tổng thu nhập'],
        c: [['lai_thuan', 'Lãi thuần', CHU], ['dich_vu', 'Dịch vụ', DO], ['ngoai_hoi', 'Ngoại hối, vàng', HONG], ['ln_ck', 'Chứng khoán', DUONG], ['tn_khac', 'Khác', NHAT]] },
      { id: 'chi-phi', ten: 'Thu nhập đi đâu', kieu: 'chong', tong: ['toi', 'Tổng thu nhập'],
        c: [['cp_hd', 'Chi phí hoạt động', CHU], ['du_phong', 'Dự phòng rủi ro', DO], ['lntt', 'Lợi nhuận trước thuế', NHAT]],
        dai: { ten: 'Chi phí / thu nhập (CIR)', c: [['cir', 'Chi phí / thu nhập (CIR)', CHU, { d: 1 }]] } }],
    'tang-truong': [
      { id: 'tang', ten: 'Tăng trưởng so cùng kỳ', kieu: 'nhom', dv: '%', moc: ['tt_dt', 'Tổng thu nhập'],
        c: [['tt_dt', 'Tổng thu nhập', CHU], ['tt_ln', 'LNST công ty mẹ', DO]], ghi: 'Kỳ có mức cùng kỳ âm, gần 0 hoặc tăng trên 300% để trống vì tỷ lệ không có nghĩa.' },
      { id: 'nim', ten: 'Biên lãi (NIM)', dv: '%', moc: ['nim', 'NIM 12 tháng'],
        c: [['nim', 'NIM', DO, { d: 1 }], ['loi_suat', 'Lợi suất tài sản sinh lãi', CHU, { d: 1 }], ['cp_von', 'Chi phí vốn', DUONG, { d: 1 }]] },
      { id: 'no-xau', ten: 'Nợ xấu', kieu: 'chong', dv: '%', tong: ['npl', 'Tỷ lệ nợ xấu'],
        c: [['n3', 'Nhóm 3', HONG], ['n4', 'Nhóm 4', DO], ['n5', 'Nhóm 5', CHU], ['n2', 'Nợ cần chú ý (nhóm 2)', DUONG, { d: 1 }]],
        dai: { ten: 'Dự phòng / nợ xấu', c: [['bao_phu', 'Dự phòng / nợ xấu', CHU, { d: 1 }]] } },
      { id: 'tin-dung', ten: 'Dư nợ cho vay', kieu: 'chong', moc: ['du_no', 'Dư nợ'],
        c: [['du_no', 'Dư nợ khách hàng', CHU]], dai: { ten: 'Tăng so cùng kỳ', c: [['tang_no', 'Tăng so cùng kỳ', DO, { d: 1 }]] } },
      { id: 'casa', ten: 'Tiền gửi và CASA', kieu: 'chong', moc: ['tg_kh', 'Tiền gửi'],
        c: [['tg_kh', 'Tiền gửi khách hàng', CHU]], dai: { ten: 'Tỷ lệ CASA', c: [['casa', 'Tỷ lệ CASA', DO, { d: 1 }]] } },
      { id: 'sinh-loi', ten: 'Hiệu suất sinh lời', dv: '%', moc: ['roe', 'ROE 12 tháng'],
        c: [['roe', 'ROE 12 tháng', DO, { d: 1 }]], dai: { ten: 'ROA 12 tháng', c: [['roa', 'ROA 12 tháng', CHU, { d: 1 }]] } },
      { id: 'phi-du-phong', ten: 'Chi phí dự phòng / dư nợ', dv: '%', moc: ['cp_rr', 'Chi phí dự phòng 12 tháng / dư nợ'],
        c: [['cp_rr', 'Chi phí dự phòng 12 tháng / dư nợ bình quân', DO, { d: 1 }]] }]
  };
  var CHUNG_KHOAN = {
    'buc-tranh': [
      { id: 'tai-san', ten: 'Tài sản', kieu: 'chong', tong: ['ts', 'Tổng tài sản'],
        c: [['cho_vay', 'Cho vay (ký quỹ, ứng trước)', DO], ['fvtpl', 'Tự doanh (FVTPL)', CHU], ['htm', 'Giữ đến đáo hạn, đầu tư dài hạn', HONG], ['afs', 'Sẵn sàng để bán (AFS)', VANG], ['tien', 'Tiền', DUONG], ['phai_thu', 'Phải thu', XAM], ['ts_khac', 'Khác', NHAT]] },
      { id: 'nguon-von', ten: 'Nguồn vốn', kieu: 'chong', tong: ['ts', 'Tổng nguồn vốn'],
        c: [['vay', 'Vay và trái phiếu', DO], ['no_khac', 'Nợ khác', HONG], ['von_dl', 'Vốn điều lệ', CHU], ['giu_lai', 'Lợi nhuận giữ lại, thặng dư, quỹ', XAM], ['kks', 'Cổ đông không kiểm soát', NHAT]],
        dai: { ten: 'Vay và trái phiếu / tổng nguồn vốn', c: [['r_vay', 'Vay và trái phiếu / tổng nguồn vốn', DO, { d: 1 }]] } },
      { id: 'ket-qua', ten: 'Kết quả kinh doanh', kieu: 'chong', moc: ['dt', 'Doanh thu hoạt động'],
        c: [['dt', 'Doanh thu hoạt động', CHU]], dai: { ten: 'LNST công ty mẹ', dv: 'ty', cao: 96, c: [['lnst', 'LNST công ty mẹ', DO]] } },
      { id: 'doanh-thu', ten: 'Cơ cấu doanh thu', kieu: 'chong', tong: ['dt', 'Doanh thu hoạt động'],
        c: [['dt_cv', 'Cho vay', DO], ['dt_td', 'Tự doanh, đầu tư', CHU], ['dt_mg', 'Môi giới', HONG], ['dt_nh', 'Ngân hàng đầu tư, tư vấn, lưu ký', DUONG], ['dt_khac', 'Khác', NHAT]], ghi: 'Tự doanh là phần lãi, chưa trừ lỗ. Phần lỗ nằm ở biểu đồ chi phí.' },
      { id: 'chi-phi', ten: 'Cơ cấu chi phí', kieu: 'chong', tong: [null, 'Tổng chi phí'],
        c: [['lai_vay', 'Lãi vay', DO], ['cp_lo', 'Lỗ tự doanh (FVTPL)', CHU], ['cp_hd', 'Hoạt động khác, dự phòng', HONG], ['cp_ql', 'Quản lý, bán hàng', DUONG], ['cp_tc', 'Tài chính khác', NHAT]], ghi: 'Số âm là khoản hoàn nhập trong kỳ.' }],
    'tang-truong': [
      { id: 'tang', ten: 'Tăng trưởng so cùng kỳ', kieu: 'nhom', dv: '%', moc: ['tt_dt', 'Doanh thu hoạt động'],
        c: [['tt_dt', 'Doanh thu hoạt động', CHU], ['tt_ln', 'LNST công ty mẹ', DO]], ghi: 'Kỳ có mức cùng kỳ âm, gần 0 hoặc tăng trên 300% để trống vì tỷ lệ không có nghĩa.' },
      { id: 'cho-vay', ten: 'Dư nợ cho vay', kieu: 'chong', moc: ['cho_vay', 'Dư nợ'],
        c: [['cho_vay', 'Dư nợ cho vay (ký quỹ, ứng trước)', CHU]], dai: { ten: 'Cho vay / vốn chủ', c: [['r_cv', 'Cho vay / vốn chủ', DO, { d: 1 }]] } },
      { id: 'tu-doanh', ten: 'Lãi, lỗ tự doanh (FVTPL)', kieu: 'chong', moc: ['fv_rong', 'Lãi ròng'],
        c: [['lai_fv', 'Lãi', CHU], ['lo_fv', 'Lỗ', DO], ['fv_rong', 'Lãi trừ lỗ', DUONG, { d: 1 }]], ghi: 'Gồm lãi, lỗ đã bán, đánh giá lại theo giá thị trường, cổ tức và tiền lãi.' },
      { id: 'loi-suat', ten: 'Lợi suất cho vay', dv: '%', moc: ['ls_cv', 'Lợi suất 12 tháng'],
        c: [['ls_cv', 'Lãi cho vay 12 tháng / dư nợ bình quân', DO, { d: 1 }]] },
      { id: 'sinh-loi', ten: 'Hiệu suất sinh lời', dv: '%', moc: ['roe', 'ROE 12 tháng'],
        c: [['roe', 'ROE 12 tháng', DO, { d: 1 }], ['roa', 'ROA 12 tháng', CHU, { d: 1 }]] }]
  };
  // tuy: 1 = chỉ hiện khi mã có số (tỷ lệ kết hợp không tính cho mã có bảo hiểm nhân thọ)
  var BAO_HIEM = {
    'buc-tranh': [
      { id: 'tai-san', ten: 'Tài sản', kieu: 'chong', tong: ['ts', 'Tổng tài sản'],
        c: [['dt_ngan', 'Đầu tư ngắn hạn', CHU], ['dt_dai', 'Đầu tư dài hạn', DO], ['tien', 'Tiền', DUONG], ['phai_thu', 'Phải thu, tài sản tái bảo hiểm', HONG], ['ts_khac', 'Khác', NHAT]],
        dai: { ten: 'Tiền và đầu tư / tổng tài sản', c: [['r_dt', 'Tiền và đầu tư / tổng tài sản', CHU, { d: 1 }]] } },
      { id: 'nguon-von', ten: 'Nguồn vốn', kieu: 'chong', tong: ['ts', 'Tổng nguồn vốn'],
        c: [['du_phong', 'Dự phòng nghiệp vụ', CHU], ['vay', 'Vay, bán lại trái phiếu', DO], ['no_khac', 'Nợ khác', HONG], ['von', 'Vốn chủ', DUONG]],
        dai: { ten: 'Vốn chủ / tổng tài sản', c: [['r_von', 'Vốn chủ / tổng tài sản', DUONG, { d: 1 }]] } },
      { id: 'ket-qua', ten: 'Kết quả kinh doanh', kieu: 'chong', moc: ['dt', 'Doanh thu thuần bảo hiểm'],
        c: [['dt', 'Doanh thu thuần bảo hiểm', CHU]], dai: { ten: 'LNST công ty mẹ', dv: 'ty', cao: 96, c: [['lnst', 'LNST công ty mẹ', DO]] } },
      { id: 'loi-nhuan', ten: 'Cơ cấu lợi nhuận', kieu: 'chong', tong: ['lntt', 'Lợi nhuận trước thuế'],
        c: [['ln_bh', 'Lãi gộp bảo hiểm', CHU], ['ln_dt', 'Lãi đầu tư tài chính', DO], ['ln_ql', 'Chi phí quản lý, bán hàng', HONG], ['ln_khac', 'Khác', NHAT], LNST] },
      { id: 'bh-dt', ten: 'Lãi bảo hiểm so với lãi đầu tư', kieu: 'nhom', moc: ['ln_dt4', 'Lãi đầu tư 12 tháng'],
        c: [['ln_bh4', 'Lãi gộp bảo hiểm 12 tháng', CHU], ['ln_dt4', 'Lãi đầu tư tài chính 12 tháng', DO]], ghi: 'Lãi gộp bảo hiểm chưa trừ chi phí quản lý, bán hàng.' }],
    'tang-truong': [
      { id: 'tang', ten: 'Tăng trưởng so cùng kỳ', kieu: 'nhom', dv: '%', moc: ['tt_dt', 'Doanh thu thuần bảo hiểm'],
        c: [['tt_dt', 'Doanh thu thuần bảo hiểm', CHU], ['tt_ln', 'LNST công ty mẹ', DO]], ghi: 'Kỳ có mức cùng kỳ âm, gần 0 hoặc tăng trên 300% để trống vì tỷ lệ không có nghĩa.' },
      { id: 'phi', ten: 'Phí bảo hiểm', kieu: 'chong', tong: ['phi', 'Tổng phí bảo hiểm'],
        c: [['phi_goc', 'Phí bảo hiểm gốc', CHU], ['phi_nhan', 'Phí nhận tái bảo hiểm', HONG]],
        dai: { ten: 'Phí giữ lại / tổng phí', c: [['r_giu', 'Phí giữ lại / tổng phí', DO, { d: 1 }]] }, ghi: 'Phí giữ lại là phần còn lại sau khi nhượng tái bảo hiểm.' },
      { id: 'ket-hop', ten: 'Tỷ lệ kết hợp 12 tháng', kieu: 'chong', dv: '%', tuy: 1, tong: ['r_kh', 'Tỷ lệ kết hợp'],
        c: [['r_bt', 'Bồi thường / phí thuần', DO], ['r_cp', 'Chi phí khai thác, quản lý / phí thuần', CHU]],
        ghi: 'Dưới 100%: riêng việc bán bảo hiểm có lãi, chưa kể lãi đầu tư. Tính trên phần công ty giữ lại sau tái bảo hiểm; hoa hồng nhận từ nhượng tái trừ vào chi phí.' },
      { id: 'sinh-loi', ten: 'Hiệu suất sinh lời', dv: '%', moc: ['roe', 'ROE 12 tháng'],
        c: [['roe', 'ROE 12 tháng', DO, { d: 1 }]], dai: { ten: 'ROA 12 tháng', c: [['roa', 'ROA 12 tháng', CHU, { d: 1 }]] } }]
  };
  var BO = { thuong: THUONG, ngan_hang: NGAN_HANG, chung_khoan: CHUNG_KHOAN, bao_hiem: BAO_HIEM };
  function boCua(loai, nhom) { return (BO[loai] || THUONG)[nhom] || []; }
  // Biểu đồ của một mã: bỏ biểu đồ tùy mã khi không có số nào
  function dsCua(S, nhom) {
    var ds = boCua(S.loai, nhom).filter(function (b) { return !b.tuy || b.c.some(function (c) { return (S.s[c[0]] || []).some(function (v) { return v !== null; }); }); });
    return S.laNam ? ds.map(boNam) : ds;
  }
  // Bản theo năm của một biểu đồ: bỏ chuỗi từng quý (trùng chuỗi 12 tháng), bỏ chữ "12 tháng" vì cột nào cũng đủ 12 tháng
  function chuNam(t) { return t && t.replace(/,? 12 tháng/g, '').replace(/so cùng kỳ/g, 'so năm trước').replace(/mức cùng kỳ/g, 'mức năm trước').replace(/^Kỳ có/, 'Năm có'); }
  function boNam(b) {
    var o = {}, k, doi = function (c) { return [c[0], chuNam(c[1])].concat(c.slice(2)); };
    for (k in b) o[k] = b[k];
    o.ten = chuNam(b.ten); o.ghi = chuNam(b.ghi);
    if (b.c) o.c = b.c.filter(function (c) { return !o3(c).m; }).map(doi);
    if (b.dai) { o.dai = {}; for (k in b.dai) o.dai[k] = b.dai[k]; o.dai.ten = chuNam(b.dai.ten); o.dai.c = b.dai.c.map(doi); }
    if (b.moc) o.moc = [b.moc[0], chuNam(b.moc[1])];
    return o;
  }
  // Số theo năm của mã, null khi chưa có. Cột áp chót của file số là 12 tháng tới cùng kỳ năm trước (tr = 1): chỉ để so sánh, lấy ra khỏi dãy vẽ
  function theoNam(S) {
    if (!S.nam) return null;
    if (S.nam.ma) return S.nam;
    var N = S.nam, n = N.quy.length, k; N.ma = S.ma; N.loai = S.loai; N.ghi_chu = S.ghi_chu; N.laNam = 1; suy(N); N.truoc = {};
    for (k in N.s) N.truoc[k] = N.tr ? N.s[k].splice(n - 2, 1)[0] : N.s[k][n - 2];
    if (N.tr) { N.quy.splice(n - 2, 1); N.den = N.quy[n - 2]; N.quy[n - 2] = '12T'; }
    return N;
  }
  // Tên kỳ i. dai: tên đầy đủ trong hộp số, dòng số mới nhất
  function tenKy(S, i, dai) {
    var q = S.quy[i];
    if (!S.laNam) return dai ? q.replace('/', '/20') : q;
    return q === '12T' ? (dai ? '12 tháng đến ' : '12T đến ') + (dai ? S.den.replace('/', '/20') : S.den) : dai ? 'Năm ' + q : q;
  }

  // Chỉ tiêu suy ra từ số đã có, tính trên máy người xem nên bảng Supabase giữ nguyên. Thiếu một quý trong 12 tháng thì để trống.
  // Theo năm: mỗi cột đã là 12 tháng, cùng kỳ là cột ngay trước, số dư bình quân 4 quý có sẵn trong file (khóa _bq).
  function suy(S) {
    if (S.suy) return; S.suy = 1;
    var s = S.s, n = S.quy.length, L = S.laNam ? 1 : 4, day = function (g) { var o = [], i; for (i = 0; i < n; i++) { var v = g(i); o.push(v === null || v === undefined || !isFinite(v) ? null : v); } return o; };
    var t4 = function (k) { return day(function (i) { if (S.laNam) return s[k] ? s[k][i] : null; if (i < 3 || !s[k]) return null; var t = 0; for (var j = 0; j < 4; j++) { var v = s[k][i - j]; if (v === null || v === undefined) return null; t += v; } return t; }); };
    var chia = function (a, b, he, tran) { return a === null || a === undefined || !(b > 0) || Math.abs(a / b * he) > tran ? null : a / b * he; };
    var yoy = function (k) { return day(function (i) { return i < L || s[k][i] === null || s[k][i - L] === null ? null : chia(s[k][i] - s[k][i - L], s[k][i - L], 100, 300); }); };
    var bq = function (k, m) { return S.laNam ? s[k + '_bq'] : day(function (i) { if (i < m - 1) return null; var t = 0; for (var j = 0; j < m; j++) { if (s[k][i - j] === null) return null; t += s[k][i - j]; } return t / m; }); };
    s.tt_ln = yoy('lnst');
    if (S.loai === 'ngan_hang') {
      s.tt_dt = yoy('toi'); var dp4 = t4('du_phong'), dn4 = bq('du_no', 4); s.cp_rr = day(function (i) { return chia(dp4[i], dn4[i], 100, 100); }); return;
    }
    s.tt_dt = yoy('dt');
    if (S.loai === 'chung_khoan' || S.loai === 'bao_hiem') return;   // các tỷ lệ khác đã có trong file số
    s.ln4 = t4('lnst'); s.kd4 = t4('lc_kd'); s.ebit4 = t4('ebit'); s.lai4 = t4('lai_vay');
    var e4 = t4('ebitda'), d4 = t4('dt'), v4 = t4('gia_von');
    s.no_rong = day(function (i) { return s.vay[i] === null || s.tien[i] === null ? null : s.vay[i] - s.tien[i]; });
    s.no_ebitda = day(function (i) { return chia(s.no_rong[i], e4[i], 1, 50); });
    s.tra_lai = day(function (i) { return chia(s.ebit4[i], s.lai4[i], 1, 50); });
    s.ngay_ton = day(function (i) { return chia(s.ton_kho[i], v4[i], 365, 3000); });
    s.ngay_thu = day(function (i) { return chia(s.phai_thu[i], d4[i], 365, 3000); });
    // DuPont: ROE = biên ròng × vòng quay tài sản × đòn bẩy, đều theo 12 tháng và số dư bình quân 4 quý như ROE đang hiện
    var ts = bq('ts', 4); s.vong = day(function (i) { return chia(d4[i], ts[i], 1, 1e3); });
    s.don_bay = day(function (i) { return s.roe[i] && s.roa[i] ? s.roe[i] / s.roa[i] : null; });
  }

  function f(v, d) { return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function so(v, dv) { return v === null || v === undefined ? '–' : dv === '%' ? f(v, 1) + '%' : dv === 'lần' ? f(v, 1) + ' lần' : dv === 'ngày' ? f(v, 0) + ' ngày' : f(v, Math.abs(v) < 100 ? 1 : 0); }
  function mau(m) { return 'var(--' + m + ')'; }
  function the(ten, lop, chu) { var x = document.createElement(ten); if (lop) x.className = lop; if (chu) x.textContent = chu; return x; }
  function o3(c) { return c[3] || {}; }

  // Thang chia tròn số: trả [thấp, cao, bước]
  function thang(lo, hi, n) {
    if (lo === hi) hi = lo + 1;
    var b = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(b))), k = [1, 2, 2.5, 5, 10].filter(function (x) { return x * p >= b - 1e-9; })[0] * p;
    return [Math.floor(lo / k + 1e-9) * k, Math.ceil(hi / k - 1e-9) * k, k];
  }

  // Một khung vẽ (khung chính hoặc dải dưới) trong SVG chung trục quý
  function khungVe(g, b, S, x0, bw, W, y, h, nTick) {
    var cot = b.c.filter(function (c) { return !o3(c).d; }), dg = b.c.filter(function (c) { return o3(c).d; }), n = S.quy.length, i, lo = Infinity, hi = -Infinity, R = '';
    function v(c, i) { var a = S.s[c[0]]; return a ? a[i] : null; }
    function xet(t) { if (t !== null) { lo = Math.min(lo, t); hi = Math.max(hi, t); } }
    for (i = 0; i < n; i++) {
      var du = 0, am = 0;
      cot.forEach(function (c) { var t = v(c, i); if (t === null) return; if (b.kieu === 'nhom') xet(t); else if (t > 0) du += t; else am += t; });
      if (cot.length && b.kieu !== 'nhom') { xet(du); xet(am); }
      dg.forEach(function (c) { xet(v(c, i)); });
    }
    if (hi === -Infinity) { lo = 0; hi = 1; }
    if (cot.length) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
    var T = thang(lo, hi, nTick), Y = function (t) { return y + h - (t - T[0]) / (T[1] - T[0]) * h; }, t;
    var dau = T[0];
    if (cot.length && lo < 0 && lo > -T[2] * .35) { T[0] = lo * 1.15; dau = 0; }   // phần âm rất nhỏ: không dành cả một nấc trục
    var chia = !b.dv && T[1] >= 1e5 ? 1000 : 1, le = Math.max(0, -Math.floor(Math.log10(T[2] / chia) + 1e-9));
    if (T[2] / chia / Math.pow(10, -le) % 1 > 1e-6) le++;
    for (t = dau; t <= T[1] + T[2] / 2; t += T[2]) {
      R += '<line x1="' + x0 + '" x2="' + W + '" y1="' + Y(t) + '" y2="' + Y(t) + '" class="' + (Math.abs(t) < T[2] / 1e3 && cot.length ? 'tc-truc' : 'tc-luoi') + '"/>' +
        '<text x="' + (x0 - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + f(Math.abs(t) < 1e-9 ? 0 : t / chia, le) + (b.dv === '%' ? '%' : '') + '</text>';
    }
    var w = Math.min(S.laNam ? 40 : 24, bw * .68);
    for (i = 0; i < n; i++) {
      var cx = x0 + bw * (i + .5), tren = Y(0), duoi = Y(0);
      cot.forEach(function (c, j) {
        var t = v(c, i); if (!t) return;
        var ww = b.kieu === 'nhom' ? Math.max(2, (w - (cot.length - 1)) / cot.length) : w, xx = b.kieu === 'nhom' ? cx - w / 2 + j * (ww + 1) : cx - w / 2;
        var cao = Math.abs(Y(t) - Y(0)), yy;
        if (b.kieu === 'nhom') yy = t > 0 ? Y(t) : Y(0); else if (t > 0) { tren -= cao; yy = tren; } else { yy = duoi; duoi += cao; }
        var ho = b.kieu !== 'nhom' && cot.length > 1 && cao > 3 ? 1 : 0;       // khe nền giữa hai khúc chồng
        R += '<rect x="' + xx.toFixed(1) + '" y="' + (yy + ho / 2).toFixed(1) + '" width="' + ww.toFixed(1) + '" height="' + Math.max(.5, cao - ho).toFixed(1) + '" style="fill:' + mau(c[2]) + '"/>';
      });
    }
    dg.forEach(function (c) {
      var p = '', nho = o3(c).m, cuoi = null;
      for (i = 0; i < n; i++) { var t = v(c, i); if (t === null) { cuoi = null; continue; } p += (cuoi === null ? 'M' : 'L') + (x0 + bw * (i + .5)).toFixed(1) + ' ' + Y(t).toFixed(1); cuoi = t; }
      if (cot.length) R += '<path d="' + p + '" class="tc-vien"/>';
      R += '<path d="' + p + '" class="tc-dg' + (nho ? ' tc-manh' : '') + '" style="stroke:' + mau(c[2]) + '"/>';
      if (cuoi !== null && !nho) R += '<circle cx="' + (x0 + bw * (n - .5)).toFixed(1) + '" cy="' + Y(cuoi).toFixed(1) + '" r="4" class="tc-cham" style="fill:' + mau(c[2]) + '"/>';
    });
    g.push(R);
    return chia === 1000 ? 'nghìn tỷ đồng' : b.dv || 'tỷ đồng';
  }

  function dong(b) { return b.c.concat(b.dai ? b.dai.c : []); }
  function dvCua(b, c) { return b.dai && b.dai.c.indexOf(c) >= 0 ? (b.dai.dv === 'ty' ? '' : b.dai.dv || '%') : b.dv || ''; }
  function tongCua(b, S, i) {
    if (!b.tong) return null;
    if (b.tong[0]) return S.s[b.tong[0]][i];
    var v = b.c.map(function (c) { return S.s[c[0]][i]; });
    return v.indexOf(null) >= 0 ? null : v.reduce(function (a, c) { return a + c; }, 0);
  }

  // Vẽ biểu đồ b vào ô o (có .tc-ve, .tc-cg). an = {khóa: true} các chuỗi đang ẩn
  function veO(o, b, S, an, cao) {
    var v = o.querySelector('.tc-ve'), W = Math.floor(v.clientWidth); if (W < 40) return;
    var n = S.quy.length, x0 = 54, bw = (W - 6 - x0) / n, hDai = b.dai ? b.dai.cao || 62 : 0, H1 = (cao || 300) - 24 - (hDai ? hDai + 34 : 0) - 22, g = [];
    var con = function (k) { return { kieu: k.kieu, dv: k.dv === 'ty' ? '' : k === b.dai ? k.dv || '%' : k.dv, c: k.c.filter(function (c) { return !an[c[0]]; }) }; };
    var dv = khungVe(g, con(b), S, x0, bw, W - 6, 22, H1, cao > 400 ? 6 : 5), day = 22 + H1;
    g.push('<text x="0" y="11">' + dv + '</text>');
    if (b.dai) {
      var y2 = day + 34, dv2 = khungVe(g, con(b.dai), S, x0, bw, W - 6, y2, hDai, 2);
      g.push('<text x="0" y="' + (y2 - 12) + '" class="tc-ten2">' + b.dai.ten + ' (' + dv2 + ')</text>'); day = y2 + hDai;
    }
    var buoc = Math.ceil((S.laNam ? 36 : 52) / bw);
    for (var i = n - 1; i >= 0; i -= buoc) g.push('<text x="' + Math.min(W - 20, x0 + bw * (i + .5)).toFixed(1) + '" y="' + (day + 18) + '" text-anchor="middle">' + S.quy[i] + '</text>');
    v.innerHTML = '<svg width="' + W + '" height="' + (day + 24) + '" viewBox="0 0 ' + W + ' ' + (day + 24) + '" tabindex="0" role="img" aria-label="' + b.ten + ', ' + tenKy(S, 0) + ' đến ' + (S.den || S.quy[n - 1]) + '. Phím trái, phải để xem từng ' + (S.laNam ? 'năm' : 'quý') + '.">' +
      '<rect class="tc-dai" x="0" y="16" width="' + bw.toFixed(1) + '" height="' + (day - 16) + '" visibility="hidden"/>' + g.join('') + '</svg><div class="tc-hop" hidden></div>';
    var svg = v.firstChild, dai = svg.firstChild, hop = v.lastChild, cur = -1;
    function hien(i) {
      cur = Math.max(0, Math.min(n - 1, i));
      dai.setAttribute('x', (x0 + bw * cur).toFixed(1)); dai.setAttribute('visibility', 'visible');
      var t = tongCua(b, S, cur);
      hop.innerHTML = '<b>' + (S.den && cur === n - 1 && laSoDu(b) ? S.den.replace('/', '/20') : tenKy(S, cur, 1)) + '</b>' + (b.dv ? '' : '<small>tỷ đồng</small>') +
        dong(b).filter(function (c) { return !an[c[0]]; }).map(function (c) {
          return '<div><i class="' + (o3(c).d ? 'tc-net' : '') + (o3(c).m ? ' tc-manh' : '') + '" style="background:' + mau(c[2]) + '"></i><span>' + c[1] + '</span><b>' + so(S.s[c[0]][cur], dvCua(b, c)) + '</b></div>'; }).join('') +
        (t !== null ? '<div class="tc-tong"><span>' + b.tong[1] + '</span><b>' + so(t, b.dv) + '</b></div>' : '');
      hop.hidden = false;
      var px = x0 + bw * (cur + .5), rong = hop.offsetWidth, trai = px > W / 2 ? px - rong - bw / 2 - 6 : px + bw / 2 + 6;
      hop.style.left = Math.max(0, Math.min(W - rong, trai)) + 'px';
    }
    function tat() { hop.hidden = true; dai.setAttribute('visibility', 'hidden'); cur = -1; }
    function tro(e) { var r = svg.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - x0) / bw); if (i < 0 || i >= n) { if (e.pointerType === 'mouse') tat(); } else if (i !== cur) hien(i); }
    svg.addEventListener('pointermove', tro); svg.addEventListener('pointerdown', tro);
    v.onpointerleave = function (e) { if (e.pointerType === 'mouse') tat(); };
    svg.addEventListener('blur', tat);
    svg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { hien(cur < 0 ? n - 1 : cur + (e.key === 'ArrowRight' ? 1 : -1)); e.preventDefault(); e.stopPropagation(); }   // không để tab_ma.js đổi mục phụ
      else if (e.key === 'Escape' && cur >= 0) { tat(); e.preventDefault(); e.stopPropagation(); }
    });
  }

  // Số dư cuối kỳ, không phải số cộng dồn 12 tháng: dòng số mới nhất ghi mốc thời gian khác nhau
  var SO_DU = ' ts ton_kho no_rong cho_vay du_no tg_kh npl ';
  function laSoDu(b) { var m = b.moc || b.tong; return !!m && SO_DU.indexOf(' ' + m[0] + ' ') >= 0; }
  function tongTruoc(b, S) { var v = b.c.map(function (c) { return S.truoc[c[0]]; }); return v.some(function (x) { return x === null || x === undefined; }) ? null : v.reduce(function (a, c) { return a + c; }, 0); }

  // Dòng số mới nhất, so cùng kỳ
  function moiNhat(b, S) {
    var m = b.moc || (b.tong && b.tong[0] ? b.tong : null), n = S.quy.length, a, c, t = '';
    if (!m) { a = tongCua(b, S, n - 1); c = S.laNam ? tongTruoc(b, S) : tongCua(b, S, n - 5); m = b.tong; } else { a = S.s[m[0]][n - 1]; c = S.laNam ? S.truoc[m[0]] : S.s[m[0]][n - 5]; }
    if (a === null) return '';
    if (c === undefined) c = null;
    var ss = S.laNam && !S.den ? ' so năm trước' : ' so cùng kỳ';
    if (c !== null && b.dv === '%') t = ', ' + (a >= c ? '+' : '−') + f(Math.abs(a - c), 1) + ' điểm %' + ss;
    else if (c > 0 && a > 0) t = ', ' + (a >= c ? '+' : '−') + f(Math.abs(a / c - 1) * 100, 1) + '%' + ss;
    if (b.id === 'tang') t = '; LNST công ty mẹ: <b>' + so(S.s.tt_ln[n - 1], '%') + '</b>';
    return m[1] + ' ' + (!S.laNam ? S.quy[n - 1] : laSoDu(b) ? S.den || 'cuối năm ' + S.quy[n - 1] : S.den ? '12 tháng đến ' + S.den : 'năm ' + S.quy[n - 1]) + ': <b>' + so(a, b.dv) + (b.dv ? '' : ' tỷ') + '</b>' + t;
  }

  function chuGiai(o, b, an, veLai) {
    var g = o.querySelector('.tc-cg'); g.textContent = '';
    dong(b).forEach(function (c) {
      var n = the('button'); n.type = 'button'; n.setAttribute('aria-pressed', an[c[0]] ? 'false' : 'true');
      n.innerHTML = '<i class="' + (o3(c).d ? 'tc-net' : '') + (o3(c).m ? ' tc-manh' : '') + '" style="background:' + mau(c[2]) + '"></i>' + c[1];
      n.onclick = function () {
        var hien = b.c.filter(function (x) { return !an[x[0]]; });
        if (!an[c[0]] && hien.length === 1 && hien[0] === c) return;           // luôn còn ít nhất một chuỗi ở khung chính
        an[c[0]] = !an[c[0]]; n.setAttribute('aria-pressed', an[c[0]] ? 'false' : 'true'); veLai();
      };
      g.appendChild(n);
    });
  }

  function bang(b, S) {
    var t = '<table class="tc-bang"><caption>' + b.ten + ' (' + (b.dv || 'tỷ đồng') + ')</caption><thead><tr><th scope="col">Khoản mục</th>' + S.quy.map(function (_, i) { return '<th scope="col">' + tenKy(S, S.quy.length - 1 - i) + '</th>'; }).join('') + '</tr></thead><tbody>';
    dong(b).forEach(function (c) { t += '<tr><th scope="row">' + c[1] + '</th>' + S.s[c[0]].slice().reverse().map(function (x) { return '<td>' + so(x, dvCua(b, c)) + '</td>'; }).join('') + '</tr>'; });
    if (b.tong) t += '<tr class="tc-tong"><th scope="row">' + b.tong[1] + '</th>' + S.quy.map(function (_, i) { return '<td>' + so(tongCua(b, S, S.quy.length - 1 - i), b.dv) + '</td>'; }).join('') + '</tr>';
    return t + '</tbody></table>';
  }

  // Tải số ra CSV mở được bằng Excel (dấu ; và dấu phẩy thập phân theo máy tiếng Việt)
  function taiCSV(S, ds, ten) {
    var o = [['Biểu đồ', 'Khoản mục', 'Đơn vị'].concat(S.quy.map(function (_, i) { return tenKy(S, i); })).join(';')];
    ds.filter(function (b) { return !b.bang; }).forEach(function (b) {
      dong(b).forEach(function (c) { o.push([b.ten, c[1], dvCua(b, c) || 'tỷ đồng'].concat(S.s[c[0]].map(function (v) { return v === null || v === undefined ? '' : String(+v.toFixed(3)).replace('.', ','); })).join(';')); });
    });
    var a = the('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + o.join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = S.ma + '-' + ten + (S.laNam ? '-nam' : '') + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }

  // Kế hoạch năm so với thực hiện (dac-ta/ke-hoach-nam.md). S.kh = {nam, qd: quý đầu, so: [[chỉ tiêu, thấp, cao]], dc, ly}; số 0 thứ tư = không tính tỷ lệ; luôn dùng số quý
  var KH = { doanh_thu: ['Doanh thu', 'dt'], lntt: ['Lợi nhuận trước thuế', 'lntt'], lnst: ['Lợi nhuận sau thuế', 'lnst_hn'], lnst_me: ['LNST công ty mẹ', 'lnst'] };
  function dungKH(S) {
    var K = S.kh, d = K ? S.quy.indexOf(K.qd) : -1; if (d < 0) return null;
    var n = Math.min(4, S.quy.length - d), H = '', vach = false, tl0 = false, ty = function (v) { return so(v) + ' tỷ'; };
    var cong = function (k, a, b) { var t = 0; for (var i = a; i < b; i++) { var v = i < 0 || !S.s[k] ? null : S.s[k][i]; if (v === null || v === undefined) return null; t += v; } return t; };
    K.so.forEach(function (x) {
      var m = KH[x[0]], k = m[1] === 'dt' && S.loai === 'ngan_hang' ? 'toi' : m[1], ten = k === 'toi' ? 'Tổng thu nhập' : m[0], lo = x[1], hi = x[2];
      var a = cong(k, d, d + n), t0 = cong(k, d - 4, d - 4 + n), t4 = cong(k, d - 4, d); if (x[3] === 0 || !(lo > 0)) { H += '<div class="tc-kh-d"><b>' + ten + '</b><span class="tc-kh-so">' + (hi < 0 ? 'kế hoạch lỗ ' + ty(-lo) : 'kế hoạch ' + ty(lo)) + '</span></div>'; return; }
      if (a === null) return; tl0 = true;
      var p = a / lo * 100, q = a / hi * 100, ck = t4 > 0 && t0 > 0 && t0 <= t4 && n < 4 ? t0 / t4 * 100 : null, tl = function (v) { return v >= 300 ? 'gấp ' + f(v / 100, 1) + ' lần' : f(v, 0) + '%'; };
      var chu = a <= 0 ? 'đang lỗ' : hi > lo && p < 300 ? f(q, 0) + '–' + tl(p) : tl(p), con = lo - a, c2 = t4 !== null && t0 !== null ? t4 - t0 : null, y = [];
      if (n < 4) y.push(con > 0 ? 'Còn thiếu ' + ty(con) + (hi > lo ? ' so với mức thấp' : '') + (c2 !== null ? '; ' + (n === 3 ? 'quý cuối' : 4 - n + ' quý cuối') + ' năm trước ' + (c2 < 0 ? 'lỗ ' + ty(-c2) : 'làm được ' + ty(c2)) : '') : 'Đã vượt ' + (hi > lo ? (a >= hi ? 'cả mức cao của ' : 'mức thấp của ') : '') + 'kế hoạch');
      else y.push(con > 0 ? 'Thiếu ' + ty(con) + ' so với kế hoạch' : 'Vượt kế hoạch ' + ty(-con) + (hi > lo ? ' so với mức thấp' : ''));
      if (ck !== null) { vach = true; y.push('cùng kỳ năm trước đã được ' + f(ck, 0) + '% cả năm'); }
      H += '<div class="tc-kh-d"><b>' + ten + '</b><span class="tc-kh-so">' + ty(a) + ' / ' + (hi > lo ? so(lo) + '–' : '') + ty(hi) + '</span><strong>' + chu + '</strong><div class="tc-kh-t" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, p)).toFixed(1) + '%"></i>' + (ck !== null ? '<u style="left:' + ck.toFixed(1) + '%"></u>' : '') + '</div><small>' + y.join('. ').replace('. c', '. C') + '.</small></div>';
    });
    if (!H) return null;
    var o = the('section', 'card tc-o tc-kh'), q1 = +K.qd[1], nd = q1 === 1 ? 'năm ' + K.nam : 'niên độ ' + ((q1 - 1) * 3 + 1) + '/20' + K.qd.slice(3) + '–' + (q1 - 1) * 3 + '/20' + (+K.qd.slice(3) + 1);
    o.innerHTML = '<div class="tc-dau"><h3>Kế hoạch ' + nd + '</h3></div><p class="tc-moi">' + (!tl0 ? 'Chưa so được với số thực hiện ' + n * 3 + ' tháng, đến ' : n < 4 ? 'Thực hiện ' + n * 3 + ' tháng, đến ' : 'Thực hiện cả năm, đến ') + S.quy[d + n - 1] + '</p>' + H +
      '<p class="tc-ghi">' + (vach ? 'Vạch đứng trên thanh: tỷ lệ cả năm đã làm được ở cùng thời điểm năm trước. ' : '') + (K.dc || 'Kế hoạch do đại hội cổ đông thông qua.') + (K.ly ? ' ' + K.ly : '') + '</p>';
    return o;
  }

  // Bảng DuPont: cùng quý của các năm, đọc được yếu tố nào kéo ROE
  function dungDuPont(S) {
    var o = the('section', 'card tc-o'), n = S.quy.length, q = (S.laNam ? [n - 1, n - 2, n - 3, n - 4, n - 5] : [n - 1, n - 5, n - 9, n - 13]).filter(function (i) { return i >= 0 && S.s.roe[i] !== null && S.s.vong[i] !== null; }); if (q.length < 2) return null;
    var h = function (ten, k, dv, l) { return '<tr' + (l ? ' class="tc-tong"' : '') + '><th scope="row">' + ten + '</th>' + q.map(function (i) { return '<td>' + (dv === '%' ? so(S.s[k][i], '%') : S.s[k][i] === null ? '–' : f(S.s[k][i], 2) + ' lần') + '</td>'; }).join('') + '</tr>'; };
    o.innerHTML = '<div class="tc-dau"><h3>ROE đến từ đâu</h3></div><p class="tc-moi">ROE = biên ròng × vòng quay tài sản × đòn bẩy</p><div class="tc-cuon" tabindex="0" role="region" aria-label="Bảng phân tích ROE"><table class="tc-bang"><thead><tr><th scope="col">' + (S.laNam ? 'Năm' : '12 tháng đến') + '</th>' + q.map(function (i) { return '<th scope="col">' + tenKy(S, i) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + h('Biên lợi nhuận ròng', 'br4', '%') + h('Doanh thu / tổng tài sản', 'vong') + h('Tổng tài sản / vốn chủ', 'don_bay') + h('ROE', 'roe', '%', 1) + '</tbody></table></div><p class="tc-ghi">Biên tăng là bán có lãi hơn, vòng quay tăng là dùng tài sản hiệu quả hơn, đòn bẩy tăng là vay nợ nhiều hơn.</p>';
    return o;
  }

  // Tải ảnh PNG: SVG với màu đã tính sẵn, thêm tiêu đề, chú giải, tên web
  function taiAnh(o, b, S, an) {
    var svg = o.querySelector('.tc-ve svg'), k = svg.cloneNode(true), W = svg.clientWidth, H = svg.clientHeight, g = svg.querySelectorAll('*'), h = k.querySelectorAll('*'), i;
    for (i = 0; i < g.length; i++) { var s = getComputedStyle(g[i]); h[i].setAttribute('style', 'fill:' + s.fill + ';stroke:' + s.stroke + ';stroke-width:' + s.strokeWidth + ';stroke-dasharray:' + s.strokeDasharray + ';opacity:' + s.opacity + ';font:' + s.fontWeight + ' ' + s.fontSize + ' system-ui,sans-serif'); }
    k.firstChild.remove(); k.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    var cv = the('canvas'), c = cv.getContext('2d'), R = getComputedStyle(document.documentElement), m = function (x) { return R.getPropertyValue('--' + x).trim(); }, le = 20, ph = R.getPropertyValue('--phong');
    c.font = '500 12px ' + ph;
    var x = le, y = 0, cg = dong(b).filter(function (d) { return !an[d[0]]; }).map(function (d) { var w = c.measureText(d[1]).width + 32; if (x + w > W + le && x > le) { x = le; y += 20; } var q = [d, x, y]; x += w; return q; });
    var img = new Image();
    img.onload = function () {
      cv.width = (W + 2 * le) * 2; cv.height = (H + y + 118) * 2; c.scale(2, 2);
      c.fillStyle = m('trang'); c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = m('chu'); c.font = '700 18px ' + ph; c.fillText(S.ma + ' · ' + b.ten, le, 34);
      c.drawImage(img, le, 52, W, H);
      c.font = '500 12px ' + ph;
      cg.forEach(function (q) { c.fillStyle = m(q[0][2]); c.fillRect(q[1], H + 70 + q[2] - (o3(q[0]).d ? 5 : 9), o3(q[0]).m ? 4 : 10, o3(q[0]).d ? 3 : 10); if (o3(q[0]).m) c.fillRect(q[1] + 7, H + 65 + q[2], 4, 3); c.fillStyle = m('chu-3'); c.fillText(q[0][1], q[1] + 15, H + 70 + q[2]); });
      c.fillStyle = m('do'); c.font = '700 13px ' + ph; c.fillText('itchoichung', le, H + y + 102);
      c.fillStyle = m('chu-phu'); c.font = '400 12px ' + ph; c.fillText('Số theo BCTC hợp nhất ' + (S.laNam ? 'năm' : 'quý') + ', đến ' + (S.den || S.quy[S.quy.length - 1]) + (S.den ? ' (12T: 12 tháng gần nhất)' : ''), le + 92, H + y + 102);
      cv.toBlob(function (bl) { var a = the('a'); a.href = URL.createObjectURL(bl); a.download = S.ma + '-' + b.id + (S.laNam ? '-nam' : '') + '.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); });
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k));
  }

  var TO = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5"/></svg>', TAI = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M6 9l4 4 4-4M3 17h14"/></svg>', DONG = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>';
  function nut(hinh, nhan, lam) { var n = the('button', 'tc-nut'); n.type = 'button'; n.innerHTML = hinh; n.title = nhan; n.setAttribute('aria-label', nhan); n.onclick = lam; return n; }

  function dungO(b, S, an, to) {
    var o = the('section', to ? 'tc-o' : 'card tc-o'), d = the('div', 'tc-dau'), t = the('div'), nn = the('div', 'tc-nuts');
    t.innerHTML = '<h3>' + b.ten + '</h3>'; d.appendChild(t); d.appendChild(nn); o.appendChild(d);
    var m = the('p', 'tc-moi'); m.innerHTML = moiNhat(b, S); o.appendChild(m);
    o.appendChild(the('div', 'tc-ve')); o.appendChild(the('div', 'tc-cg'));
    if (S.ghi_chu && S.ghi_chu[b.id]) o.appendChild(the('p', 'tc-ghi', S.ghi_chu[b.id]));
    if (b.ghi) o.appendChild(the('p', 'tc-ghi', b.ghi));
    var ve = function () { veO(o, b, S, an, to ? Math.max(300, Math.min(520, innerHeight * .55)) : 300); };
    chuGiai(o, b, an, ve);
    nn.appendChild(nut(TAI, 'Tải ảnh ' + b.ten, function () { taiAnh(o, b, S, an); }));
    return { o: o, ve: ve, nn: nn, lamLai: function () { chuGiai(o, b, an, ve); ve(); } };
  }

  function phongTo(b, S, an, xong) {
    var h = the('dialog', 'tc-lon'), k = dungO(b, S, an, true), bg = the('div', 'tc-cuon');
    h.setAttribute('aria-label', b.ten); bg.tabIndex = 0; bg.innerHTML = bang(b, S);
    k.nn.appendChild(nut(DONG, 'Đóng', function () { h.close(); }));
    k.o.appendChild(bg); h.appendChild(k.o); document.body.appendChild(h);
    window.addEventListener('resize', k.ve);
    h.addEventListener('click', function (e) { if (e.target === h) h.close(); });
    h.addEventListener('close', function () { window.removeEventListener('resize', k.ve); h.remove(); xong(); });
    h.showModal(); k.ve();
  }

  // ---------- Nối vào trang mã: tab_ma.js gọi mo(ô [data-tc]) khi mục mở lần đầu ----------
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';   // khóa công khai, dữ liệu bảo vệ bằng RLS
  var MA = document.body.getAttribute('data-ma'), tai = null;
  function lay() {
    if (!tai) {
      tai = window.ITCC_PHIEN().then(function (p) {
        return fetch(SB + '/rest/v1/tai_chinh_ma?select=du_lieu&ma=eq.' + encodeURIComponent(MA), { headers: { apikey: SBK, Authorization: 'Bearer ' + p.access_token }, cache: 'no-store' });
      }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (a) { return a[0] ? a[0].du_lieu : null; });
      tai.catch(function () { tai = null; });
    }
    return tai;
  }
  // Quý hay năm: nhớ trên máy, đổi ở một mục thì các mục đã mở cùng đổi
  var NGHE = [], KY = null;
  function kyDang() { if (KY === null) try { KY = localStorage.getItem('itcc_tc_ky') === 'nam' ? 'nam' : 'quy'; } catch (e) { KY = 'quy'; } return KY; }
  function datKy(k) { KY = k; try { localStorage.setItem('itcc_tc_ky', k); } catch (e) {} NGHE.forEach(function (h) { h(); }); }
  function bao(o, chu) { o.innerHTML = '<section class="card"><p class="tm-cau tc-bao">' + chu + '</p></section>'; }
  function khoa(o, nhom, dn) {
    var ds = nhom === 'du-an' ? ['Dự án'] : (o.hasAttribute('data-kh') ? ['Kế hoạch năm so với thực hiện'] : []).concat(window.ITCC_TC.tenBieuDo(o.getAttribute('data-loai'), nhom));
    var bt = document.querySelector('.tm-tabs .tm-khoa');   // cùng kiểu thẻ mời với các tab khác (build/tab_ma.py _moi)
    o.innerHTML = '<section class="card tm-moi"><div><p class="tm-nhan">' + (bt ? bt.outerHTML : '') + 'Dành cho thành viên</p><ul>' + ds.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div><div class="tm-moi-nut">' +
      (dn ? '<p>Mở khi tài khoản được duyệt.</p><a class="khoa-btn" href="https://zalo.me/0775591708">Nhắn Zalo</a>' : '<a class="khoa-btn" href="dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop()) + '">Đăng nhập để xem</a>') + '</div></section>';
  }
  function mo(o) {
    var nhom = o.getAttribute('data-tc');
    bao(o, 'Đang tải số liệu…');
    window.ITCC_QUYEN.then(function (q) {
      if (!q.tv) { khoa(o, nhom, q.dn); return; }
      return lay().then(function (S) {
        if (!S || nhom === 'du-an' && !S.du_an) { bao(o, 'Chưa có số liệu cho mã này.'); return; }
        if (nhom === 'du-an') { o.innerHTML = S.du_an; return; }
        var g = the('div', 'tc-ky'), k = the('div'), bt = the('button', 'tc-csv', 'Tải số liệu (CSV)'), gc = the('p', 'tc-ghi'), dang = null; bt.type = 'button';
        function lam() {
          var y = kyDang() === 'nam' && theoNam(S), X = y || S; if (X === dang) return; dang = X;
          [].forEach.call(g.children, function (n) { n.setAttribute('aria-pressed', n.getAttribute('data-ky') === (y ? 'nam' : 'quy')); });
          window.ITCC_TC.ve(k, X, nhom); bt.onclick = function () { taiCSV(X, dsCua(X, nhom), nhom); };
          gc.textContent = y ? 'Số theo báo cáo tài chính hợp nhất cả năm, tính theo năm dương lịch.' + (y.den ? ' 12T là bốn quý gần nhất, đến ' + y.den + '.' : '') + ' Tài sản, nợ và vốn là số cuối kỳ. Năm thiếu số để trống.' :
            'Số theo báo cáo tài chính hợp nhất từng quý. "12 tháng" là cộng bốn quý gần nhất. Quý thiếu số để trống.';
        }
        o.textContent = '';
        var kh = nhom === 'tang-truong' && dungKH(S); if (kh) o.appendChild(kh);
        if (S.nam) {
          g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Xem số theo');
          [['quy', 'Theo quý'], ['nam', 'Theo năm']].forEach(function (x) { var n = the('button', '', x[1]); n.type = 'button'; n.setAttribute('data-ky', x[0]); n.onclick = function () { datKy(x[0]); }; g.appendChild(n); });
          o.appendChild(g);
        }
        o.appendChild(k); o.appendChild(bt); o.appendChild(gc); NGHE.push(lam); lam();
      });
    }).catch(function () {
      bao(o, 'Không tải được số liệu. ');
      var n = the('button', 'khoa-btn', 'Thử lại'); n.type = 'button'; n.onclick = function () { mo(o); }; o.querySelector('.card').appendChild(n);
    });
  }

  window.ITCC_TC = {
    ve: function (khung, S, nhom) {
      suy(S); khung.textContent = ''; khung.className = 'tc-luoi2';
      var ds = dsCua(S, nhom);
      ds.forEach(function (b) {
        if (b.bang) { var dp = dungDuPont(S); if (dp) khung.appendChild(dp); return; }
        var an = {}; dong(b).forEach(function (c) { if (o3(c).an) an[c[0]] = true; });
        var k = dungO(b, S, an);
        k.nn.appendChild(nut(TO, 'Phóng to ' + b.ten + ' và xem bảng số', function () { phongTo(b, S, an, k.lamLai); }));
        khung.appendChild(k.o);
        // Khung đang ẩn (tab khác) có bề rộng 0: ResizeObserver vẽ khi khung hiện ra hoặc đổi cỡ
        var w = 0; new ResizeObserver(function (e) { var m = Math.floor(e[0].contentRect.width); if (m !== w) { w = m; k.ve(); } }).observe(k.o.querySelector('.tc-ve'));
      });
    },
    mo: mo,
    lay: lay,
    theoNam: theoNam,
    keHoach: dungKH,
    tenBieuDo: function (loai, nhom) { return boCua(loai, nhom).filter(function (b) { return !b.tuy; }).map(function (b) { return b.ten; }); }
  };
})();
