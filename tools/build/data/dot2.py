# Đợt 2a (01/12/2026): VHM, VIC, HSG, CTG, TCB — làm khi WiData bị khóa (hết hạn mức + mất kết nối).
# Số liệu quý và định giá: 24HMoney (trang mã, xem 01/12/2026). Chỉ số so sánh ngân hàng và thép: WiData
# (đã lấy trước đó, hiện trên trang Ngành Ngân hàng và trang HPG). Luận điểm, rủi ro: báo cáo CTCK công khai.
# Khi WiData mở lại (04/12) nên đối chiếu lại toàn bộ số ở file này.

VS = "https://finance.vietstock.vn/downloadedoc/"
QS = [(2024,4),(2025,1),(2025,2),(2025,3),(2025,4),(2026,1),(2026,2),(2026,3)]

def mkq(rev, gross, pat):
    """Đầu vào tỷ đồng theo thứ tự QS; trả dict {(y,q): (rev, gross, pat)} đơn vị đồng."""
    return {q: (r*1e9, (g*1e9 if g is not None else 0), p*1e9) for q, r, g, p in zip(QS, rev, gross or [None]*8, pat)}

Q2 = {
 # 24HMoney: doanh thu thuần, lãi gộp, LNST hợp nhất (trang không tách cổ đông mẹ)
 'VHM': mkq([32413.5,15697.9,18975,16420,102178.1,65114.2,52107.6,85364],
            [12753.4,5157.9,4185.7,2465.7,34533.3,31369.6,35765.9,51489.7],
            [14472.5,2652,8225.4,4435.6,28021.7,25625.4,26412.5,23021]),
 'VIC': mkq([62152.4,83817.1,46422.5,39135.1,163159.4,104352,117568.4,150579],
            [9188,19248.8,3415.3,-7290,37007.7,25937.6,29496.1,49447.4],
            [1207.5,2243.3,2296.5,3025.3,3581.3,5610.8,15294.2,22759.8]),
 # HSG: quý theo năm dương lịch (Q3/2026 = quý 4 niên độ 2025-2026); LNST cổ đông công ty mẹ
 'HSG': mkq([10221.7,8450.4,9509.2,8356.6,8383.1,8975.1,9993.3,10384.4],
            [1205.3,1076.7,1212.9,1025.2,938.5,1051.5,1526.2,1249.9],
            [165.5,207.5,273.8,88.2,62.4,123.5,382.1,55.2]),
 # CTG: thu nhập lãi thuần; LNST thuộc cổ đông ngân hàng (24HMoney)
 'CTG': mkq([16312.2,15475.2,15842.6,17175.7,17959.7,19385.2,20730.5,21815.8], None,
            [9798.3,5418.9,9669.9,8448.8,11066.9,8917,11740.1,10834.8]),
 # TCB: tổng thu nhập hoạt động; LNST cổ đông công ty mẹ (24HMoney đã trừ phần thiểu số)
 'TCB': mkq([9555,11611,12743,14242,14795,13674,14942,16588], None,
            [3371.1,5948,6247.4,6419.3,6675.6,6671.1,7350.1,7942.9]),
 # MBB, ACB: thu nhập lãi thuần; LNST cổ đông công ty mẹ (24HMoney)
 'MBB': mkq([11142.2,11692.2,12372.1,12990.5,14555.3,14913.1,16893.7,17836.0], None,
            [6284.2,6567.7,5877.6,5571.0,8762.6,7515.5,8229.1,8039.5]),
 'ACB': mkq([7080.3,6358.9,6683.8,6769.7,7093.3,6989.2,7784.7,8195.4], None,
            [4545.4,3678.3,4881.2,4280.6,2784.7,4320.4,4292.5,4698.8]),
}

def ttm(T, i):
    v = [Q2[T][q][i] for q in QS]
    return sum(v[4:]), sum(v[:4])

def hdr(pe, pb, mcap, shares):
    return (0,)*8 + (pe, pb, mcap, shares)

def _nf(T):
    r, r0 = ttm(T, 0); g, _ = ttm(T, 1); p, p0 = ttm(T, 2)
    return dict(g=p/p0-1, gm=g/r, nm=p/r)

MX = {
 'VHM': dict(_nf('VHM'), roe=0.3765, pe=4.83, pb=1.67, price=58200, hdr=hdr(4.83, 1.67, 478103, 8214824008)),
 'VIC': dict(_nf('VIC'), roe=0.2606, pe=41.2, pb=9.20, price=230000, hdr=hdr(41.2, 9.20, 1785303, 7762186429)),
 # Thép: WiData, TTM đến Q3/2026, định giá 30/11 (cùng bộ số trên trang HPG)
 'HSG': dict(g=-0.151, roe=0.053, pe=13.0, pb=0.70, gm=0.126, inv_days=94, borrow=0.322,
             price=10050, hdr=hdr(13.0, 0.70, 8113, 807262704)),
 'HPG': dict(g=0.914, roe=0.199, pe=6.2, pb=1.14, gm=0.172, inv_days=94, borrow=0.373),
 'NKG': dict(g=0.077, roe=0.031, pe=23.0, pb=0.75, gm=0.068, inv_days=139, borrow=0.431),
 # Ngân hàng: WiData (trang Ngành Ngân hàng), TTM đến Q3/2026; CASA, nợ xấu, bao phủ cuối Q3; định giá 30/11
 'VCB': dict(g=0.187, roe=0.175, pe=10.0, pb=1.69, nim=2.93, casa=32.2, npl=0.71, cov=243, cir=33.5),
 'CTG': dict(g=0.270, roe=0.226, pe=5.5, pb=1.15, nim=2.84, casa=23.1, npl=1.20, cov=160, cir=28.0,
             price=29950, hdr=hdr(5.5, 1.15, 232620, 7766944637)),
 'MBB': dict(g=0.340, roe=0.224, pe=5.7, pb=1.19, nim=4.16, casa=34.0, npl=1.67, cov=85, cir=27.7,
             price=18300, hdr=hdr(5.7, 1.19, 184258, 10068749885)),
 'TCB': dict(g=0.339, roe=0.159, pe=7.6, pb=1.20, nim=3.66, casa=32.5, npl=1.27, cov=107, cir=31.0,
             price=20350, hdr=hdr(7.6, 1.20, 216307, 10629355539)),
 'ACB': dict(g=-0.074, roe=0.1623, pe=7.07, pb=1.09, nim=3.08, casa=22.0, npl=1.18, cov=91, cir=31.2,
             price=19600, hdr=hdr(7.07, 1.09, 113767, 5804421957)),
 'BID': dict(g=0.307, roe=0.189, pe=6.8, pb=1.23, nim=2.16, casa=20.1, npl=1.85, cov=73, cir=32.7),
}

# ---------- nguồn ----------
RE_TCBS = VS+"23086"   # TCBS, ngành BĐS nhà ở cập nhật Q3/2026, 05/11/2026
VHM_SH = "https://shinhansec.com.vn/uploads/report/VHM_Update_VN_09_20261.pdf"
VHM_BSC = "https://www.bsc.com.vn/Report/ReportFile/15782"
VHM_PL = "https://doanhnhan.baophapluat.vn/vinhomes-vhm-loi-nhuan-9-thang-vuot-75-000-ty-dong-gap-gan-5-lan-cung-ky.html"
VIC_SSI = VS+"20361"; VIC_VCAP = VS+"20758"; VIC_VCAP3 = VS+"19653"; VIC_TCBS = VS+"22349"
VIC_PL = "https://doanhnhan.baophapluat.vn/vingroup-vic-loi-nhuan-9-thang-vot-len-43-700-ty-dong-mang-o-to-dien-va-bat-dong-san-dan-dat-da-tang-truong.html"
HSG_VDSC = VS+"22312"
HSG_TCBS = "https://www.tcbs.com.vn/wp-content/uploads/2026/08/20260814_HSG_Bao_cao_cap_nhat_KQKD_Q2_2026.pdf"
HSG_MBS = "https://mbs.com.vn/files/uploads/2026/04/HSG_BCCN_20260414_2.pdf"
HSG_ACBS = "https://acbs.com.vn/acbsmedia/2026/03/HSG_DHCD-12.03.2026.pdf"
HSG_FPTS = "https://vnbusiness.vn/fpts-danh-gia-co-phieu-hsg-cua-tap-doan-hoa-sen-kem-kha-quan-khuyen-nghi-ban-thap-hon-20-thi-gia.html"
CTG_TCBS = VS+"22810"; CTG_VDSC = VS+"22158"; CTG_ELI = "https://elibook.vn/?p=124398"
TCB_ABS = "https://24hmoney.vn/news/techcombank-sap-can-dich-ke-hoach-nam-c1a2859390.html"
TCB_DSC = "https://dsc.com.vn/bao-cao-phan-tich/tcb_capnhat26q3"

SRC_24H = "24HMoney (WiData tạm khóa)"

# ---------- khung dùng chung ----------
RE_CTX = ("Trung tính","Lãi suất bắt đầu giảm từ tháng 10 theo Nghị quyết 106, nhưng lãi vay mua nhà vẫn quanh 11% và cần 1–2 quý để giảm thật; bán hàng quý 3 ở Hà Nội giảm mạnh.")
RE_CYCLE = ("Chu kỳ ngành bất động sản dân cư",
   "<b>Theo lãi suất và pháp lý:</b> lãi suất vay mua nhà giảm và pháp lý dự án được gỡ thì bán hàng tăng; doanh thu chỉ ghi nhận khi bàn giao, thường trễ 2–3 năm sau mở bán, nên lợi nhuận báo cáo đi sau chu kỳ bán hàng.",
   "<b>Hiện tại:</b> quý 3/2026 là quý khó nhất từ 2024 (Hà Nội bán được khoảng 3.900 căn, −66%). Điều cần theo dõi để chuẩn bị: lãi suất vay mua nhà quý 1–2/2027, ngoại lệ tính tín dụng bất động sản hết hiệu lực 31/12/2026 và việc sửa Luật Đất đai theo hướng đấu giá quỹ đất.")
STEEL_CTX = ("Thuận lợi","Đầu tư công kéo nhu cầu, thuế chống bán phá giá bảo vệ thị trường nội địa. Lãi suất cao có thể làm chậm xây dựng dân dụng.")
BANK_CTX = ("Trung tính","Lợi nhuận ngành vẫn tăng hai chữ số và định giá thấp, nhưng chi phí vốn cao, NIM được dự báo thu hẹp và nợ xấu nhích lên trong 2027.")
BANK_CYCLE = ("Chu kỳ ngành ngân hàng",
   "<b>Theo mùa:</b> tín dụng thường tăng mạnh nhất vào quý 4 khi doanh nghiệp và dự án giải ngân cuối năm; quý 1 thường chậm. <b>Theo lãi suất:</b> lãi suất giảm giúp chi phí vốn rẻ, tín dụng tăng và nợ xấu bớt áp lực; lãi suất tăng thì ngược lại.",
   "<b>Hiện tại:</b> năm 2026 lãi suất tăng do thiếu hụt nguồn vốn; từ tháng 10 lãi suất huy động bắt đầu giảm theo chỉ đạo của Ngân hàng Nhà nước. Điều cần theo dõi để chuẩn bị: chỉ tiêu tín dụng 2027 và kết quả quý 4 (tháng 1/2027), tốc độ giảm lãi suất huy động, và ngoại lệ tín dụng bất động sản hết hiệu lực từ 31/12/2026.")
BANK_COLS = ["LNST tăng","ROE","P/E","P/B","NIM","CASA","Nợ xấu","Bao phủ nợ xấu","CIR"]
BANK_NOTE = "LNST tăng, ROE, NIM, CIR tính trượt 12 tháng; CASA, nợ xấu, bao phủ nợ xấu tại cuối Q3/2026; P/E, P/B ngày 30/11/2026 · Nguồn: WiData (lấy trước khi tạm khóa)"

PAGES2 = {}

PAGES2["VHM"] = dict(
  name="CTCP Vinhomes", ind_tag="Bất động sản dân cư", exch="HOSE", eco="Vingroup",
  file="VHM.dc.html", web="vhm.html",
  biz="Chủ đầu tư bất động sản lớn nhất Việt Nam, phát triển các đại đô thị tại Hà Nội, TP.HCM, Quảng Ninh, Hải Phòng. Ngoài bán nhà còn làm tổng thầu xây dựng, cho thuê và quản lý vận hành; Vingroup sở hữu khoảng 70%.",
  seg=[("Bán bất động sản",84),("Xây dựng, dịch vụ và khác",16)], seg_note="Doanh thu 9T2026 (TCBS)",
  pos="Doanh số bán 9 tháng <b>219,6 nghìn tỷ (+35%)</b>, đã vượt cả năm 2025; hợp đồng đã ký chưa ghi nhận <b>185,6 nghìn tỷ</b>, gấp 1,7 lần bình quân 5 năm. VHM chiếm khoảng 91% lợi nhuận của 14 doanh nghiệp nhà ở niêm yết lớn.",
  tags=[("g","Tăng mạnh"),("g","Vượt kế hoạch năm"),("m","Phụ thuộc bán buôn")],
  kq="Lũy kế 9 tháng 2026 doanh thu <b>202.586 tỷ đồng (gấp gần 4 lần)</b>, lợi nhuận sau thuế <b>75.059 tỷ (+390%)</b> so với cùng kỳ. Lãi quý 3 tăng <b>419%</b> từ nền rất thấp, quý 2 tăng 221%. Đã <b>vượt 25% kế hoạch lợi nhuận năm</b> (60.000 tỷ) và đạt 71% kế hoạch doanh thu.",
  kq_note="Lưu ý: khoảng 93% doanh thu bán bất động sản 9 tháng đến từ bán buôn (bán lô lớn cho đối tác), nên lợi nhuận phụ thuộc thời điểm chốt các giao dịch này. Biểu đồ dùng lợi nhuận sau thuế hợp nhất; phần của cổ đông công ty mẹ 9 tháng là 71.381 tỷ.",
  unit="nghìn tỷ", scale=1e12, fmt0=False, plabel="Lợi nhuận sau thuế hợp nhất", qsrc=SRC_24H,
  n_ctck=4, src_range="10/08 – 05/11/2026",
  thesis=[
   ("Doanh thu 2027 đã có sẵn trong hợp đồng",
    "Hợp đồng đã ký chưa ghi nhận đạt 185,6 nghìn tỷ, gấp 1,7 lần bình quân 5 năm, và tiền khách trả trước 127.273 tỷ (+35% từ đầu năm). Phần lớn sẽ thành doanh thu khi bàn giao trong 2027–2028, nên lợi nhuận ít phụ thuộc vào việc bán mới trong ngắn hạn.",
    [("TCBS 05/11",RE_TCBS),("Shinhan 07/09",VHM_SH)]),
   ("Bán hàng vượt cả năm 2025 sau 9 tháng",
    "Doanh số 9 tháng 219,6 nghìn tỷ, cao nhất lịch sử; riêng quý 3 bán lẻ chiếm 81%. Shinhan dự báo doanh số 2026 khoảng 311 nghìn tỷ và 2027 khoảng 353 nghìn tỷ, với các dự án mới Global Sportia, Phước Vĩnh Tây, Cam Lâm và ít phụ thuộc bán buôn hơn.",
    [("TCBS 05/11",RE_TCBS),("Shinhan 07/09",VHM_SH)]),
   ("Mở rộng sang hạ tầng",
    "VHM tham gia đường sắt Hà Nội – Quảng Ninh, metro Bến Thành – Cần Giờ, và giữa tháng 10 liên danh VHM – SGC ký hợp đồng triển khai 5 tuyến metro Hà Nội. Mảng tổng thầu mang thêm doanh thu xây dựng (Shinhan giả định biên khoảng 5%) và nâng giá trị các khu đô thị gắn với ga.",
    [("Shinhan 07/09",VHM_SH),("Báo Pháp luật 30/10",VHM_PL)]),
   ("Định giá thấp so với lợi nhuận",
    "Ở giá hiện tại VHM giao dịch khoảng 5 lần lợi nhuận 12 tháng và 1,7 lần giá trị sổ sách, thấp hơn đỉnh 52 tuần khoảng 20% (thời điểm 05/11). BSC nâng khuyến nghị lên Mua từ tháng 8 vì giá cổ phiếu đã chiết khấu sâu.",
    [("TCBS 05/11",RE_TCBS),("BSC 10/08",VHM_BSC)]),
  ],
  risks=[
   ("Phụ thuộc bán buôn","Bán buôn chiếm 61% doanh số 9 tháng và khoảng 93% doanh thu bán bất động sản đã ghi nhận. Bán lẻ quý 3 giảm về quy mô; nhà thấp tầng chỉ bán được khoảng một phần ba số căn mở bán."),
   ("Nợ vay tăng nhanh","Dư nợ vay tăng 64% trong 9 tháng lên 240.622 tỷ, lãi suất bình quân khoảng 11%/năm. TCBS lưu ý rủi ro chính gắn với tập đoàn mẹ Vingroup hơn là hoạt động kinh doanh của VHM."),
   ("Lãi vay mua nhà cao","Lãi vay mua nhà cố định 12–24 tháng bình quân 10,9%, sau ưu đãi phổ biến 13–15%. Nếu lãi suất giảm chậm hơn định hướng, sức mua bán lẻ khó phục hồi."),
  ],
  sector="BẤT ĐỘNG SẢN DÂN CƯ", cmp_label="Trung vị KDH, NLG, DXG",
  ctx=RE_CTX,
  cols=["LNST tăng","ROE","P/E","P/B","Biên lãi gộp"],
  peers=["KDH","NLG","DXG"], excl={"P/E":["DXG"]},
  cycle=RE_CYCLE,
  cmp_note="LNST tăng, ROE, biên lãi gộp tính trượt 12 tháng · VHM: số liệu 24HMoney, LNST hợp nhất; KDH, NLG, DXG: WiData · P/E bỏ DXG (lãi quá thấp làm P/E lên 115 lần), nên là trung bình KDH, NLG",
  top_intro="Mã cùng ngành được nhiều CTCK đánh giá tích cực:",
  top=[("KDH","Đầu tư và Kinh doanh Nhà Khang Điền","P/B 0,93, biên gộp 67,5% · 8/12 CTCK khuyến nghị Mua","kdh"),
       ("NLG","Đầu tư Nam Long","ROE 4,6%, biên gộp 41,7% · 6/9 CTCK khuyến nghị Mua",None)],
)

PAGES2["VIC"] = dict(
  name="Tập đoàn Vingroup – CTCP", ind_tag="Tập đoàn đa ngành", exch="HOSE", eco="Vingroup",
  file="VIC.dc.html", web="vic.html",
  biz="Tập đoàn tư nhân lớn nhất Việt Nam. Lợi nhuận chủ yếu đến từ bất động sản qua Vinhomes; ngoài ra có ô tô, xe máy điện VinFast, khách sạn – vui chơi Vinpearl, trung tâm thương mại Vincom và các mảng năng lượng, hạ tầng mới.",
  seg=[("Bất động sản",62),("VinFast",27),("Khách sạn, du lịch",4),("Khác",7)], seg_note="Doanh thu Q1/2026 (SSI)",
  pos="Tổng tài sản khoảng <b>1,6 triệu tỷ</b> (+45% từ đầu năm); vốn hóa lớn nhất sàn, chiếm khoảng <b>28%</b> HOSE. VinFast bàn giao hơn 710.000 xe máy điện trong 9 tháng (gấp 3 lần).",
  tags=[("g","Tăng mạnh"),("g","Vượt kế hoạch lãi"),("b","Định giá rất cao")],
  kq="Lũy kế 9 tháng 2026 doanh thu <b>372.500 tỷ đồng (gấp 2,2 lần)</b>, lợi nhuận sau thuế <b>43.700 tỷ (gấp gần 6 lần)</b> so với cùng kỳ. Lãi quý 3 <b>22.760 tỷ, gấp 7,5 lần</b>, tiếp đà quý 2 (gấp 6,7 lần). Đã <b>vượt kế hoạch lợi nhuận cả năm</b>.",
  kq_note="Lưu ý: biểu đồ dùng lợi nhuận sau thuế hợp nhất, gồm cả phần của cổ đông thiểu số tại Vinhomes và VinFast nên khác lợi nhuận công ty mẹ. Quý 2 có khoản lãi một lần từ bán mảng sản xuất VinFast (TCBS).",
  unit="nghìn tỷ", scale=1e12, fmt0=False, plabel="Lợi nhuận sau thuế hợp nhất", qsrc=SRC_24H,
  n_ctck=3, src_range="03 – 10/2026",
  thesis=[
   ("Vinhomes kéo lợi nhuận lên kỷ lục",
    "Lợi nhuận được dẫn dắt bởi mảng bất động sản, chủ yếu từ các giao dịch bán buôn tại Vinhomes. Quý 3 bàn giao mạnh ở Green Paradise, Global Gate Hạ Long, Ocean Park 2 và 3 giúp lãi 9 tháng gấp gần 6 lần.",
    [("SSI 15/05",VIC_SSI),("Báo Pháp luật 30/10",VIC_PL)]),
   ("VinFast chuyển sang mô hình ít tài sản",
    "Tháng 5/2026 VinFast công bố chuyển nhượng mảng sản xuất tại Việt Nam và hợp tác với GSM. Nếu hoàn tất, chi phí khấu hao và đầu tư nhà máy giảm, khoản lỗ của VinFast có thể thu hẹp; giao dịch còn tạo khoản lãi một lần.",
    [("Vietcap 09/06",VIC_VCAP),("SSI 15/05",VIC_SSI)]),
   ("Tỷ trọng lớn trong chỉ số",
    "VIC chiếm khoảng 28% vốn hóa HOSE, nên các quỹ chỉ số và kỳ vọng nâng hạng thị trường tạo lực mua mang tính kỹ thuật trong ngắn hạn.",
    [("SSI 15/05",VIC_SSI)]),
  ],
  risks=[
   ("Định giá rất cao","P/E khoảng 41 lần và P/B khoảng 9,2 lần, so với P/B bình quân 5 năm khoảng 3,3 lần (SSI). Vietcap khuyến nghị Bán (03/2026), SSI phân bổ thấp hơn tỷ trọng chỉ số (05/2026)."),
   ("VinFast vẫn lỗ lớn","VinFast lỗ gộp hơn 10.000 tỷ trong quý 1/2026; SSI dự báo lỗ hoạt động 2026 khoảng 48.500 tỷ. Lộ trình hòa vốn có thể kéo dài hơn dự kiến."),
   ("Lợi nhuận dựa vào khoản không thường xuyên","Lợi nhuận phụ thuộc bán buôn bất động sản, thoái vốn và hỗ trợ tài chính từ Chủ tịch. Chi phí lãi vay quý 1 tăng 21% lên 6.800 tỷ; lãi suất cao làm giảm nhu cầu mua nhà."),
  ],
  sector="TẬP ĐOÀN ĐA NGÀNH", cmp_label="Trung bình VHM, MSN",
  ctx=("Trung tính","Bất động sản bàn giao mạnh và kỳ vọng nâng hạng hỗ trợ, nhưng lãi suất cao làm chậm bán lẻ nhà ở và tăng chi phí vốn của tập đoàn."),
  cols=["LNST tăng","ROE","P/E","P/B","Biên lãi gộp","Biên lãi ròng"],
  peers=["VHM","MSN"],
  cycle=("Chu kỳ của Vingroup",
   "<b>Theo chu kỳ bất động sản:</b> phần lớn lợi nhuận đến từ Vinhomes nên đi theo lãi suất vay mua nhà và tiến độ bàn giao. <b>Theo chu kỳ đầu tư:</b> VinFast cần vốn lớn; chi phí vốn và tỷ giá ảnh hưởng mạnh đến khoản lỗ.",
   "<b>Hiện tại:</b> bàn giao bất động sản ở đỉnh, VinFast đang tái cấu trúc. Điều cần theo dõi để chuẩn bị: tiến độ chuyển nhượng mảng sản xuất VinFast, lãi suất vay mua nhà đầu 2027 và dư nợ vay của tập đoàn."),
  cmp_note="LNST tăng, biên lãi tính trượt 12 tháng trên LNST hợp nhất · VIC, VHM: số liệu 24HMoney; MSN: WiData",
  top_intro="Mã liên quan nổi bật theo chỉ tiêu:",
  top=[("VHM","Vinhomes","ROE 37,6%, P/E 4,8 · lợi nhuận 9 tháng +390%","vhm"),
       ("MSN","Tập đoàn Masan","ROE 26,1%, P/E 10,9 · 6/9 CTCK khuyến nghị Mua",None)],
)

PAGES2["HSG"] = dict(
  name="CTCP Tập đoàn Hoa Sen", ind_tag="Thép, tôn mạ", exch="HOSE", eco=None,
  file="HSG.dc.html", web="hsg.html",
  biz="Doanh nghiệp tôn mạ lớn nhất Việt Nam, sản xuất tôn, ống thép, ống nhựa và bán qua hệ thống cửa hàng Hoa Sen Home. Mua thép cuộn cán nóng (HRC) về cán, mạ rồi bán trong nước và xuất khẩu. Niên độ tài chính từ 1/10 đến 30/9.",
  seg=[("Nội địa",59),("Xuất khẩu",41)], seg_note="Sản lượng tôn mạ quý 3 niên độ (4–6/2026, VDSC)",
  pos="Dẫn đầu thị phần tôn mạ trong nước; sản lượng hợp nhất niên độ 2025–2026 <b>1,79 triệu tấn</b>. Xuất khẩu chuyển hướng sang Nam Mỹ, Brazil chiếm khoảng <b>43%</b> sản lượng xuất khẩu tháng 7/2026.",
  tags=[("g","Vượt kế hoạch niên độ"),("b","Quý cuối giảm mạnh"),("m","Dòng tiền yếu")],
  kq="Niên độ 2025–2026 (10/2025 – 9/2026) doanh thu <b>37.736 tỷ đồng (+3%)</b>, lợi nhuận sau thuế công ty mẹ <b>623 tỷ (−15%)</b> so với niên độ trước, đạt <b>104% kế hoạch</b> phương án cao (600 tỷ). Lãi quý cuối niên độ (7–9/2026) chỉ <b>55 tỷ (−37%)</b>, sau khi quý trước tăng 40%.",
  kq_note="Lưu ý: biểu đồ theo quý dương lịch, Q3/2026 là quý 4 niên độ của HSG. Dòng tiền kinh doanh cả niên độ giảm gần 94% còn 225 tỷ, dư nợ vay tăng 66,5% và chi phí lãi vay tăng hơn gấp đôi.",
  unit="nghìn tỷ", scale=1e12, fmt0=False, qsrc=SRC_24H,
  n_ctck=5, src_range="12/03 – 09/2026",
  thesis=[
   ("Hoa Sen Home thành động lực mới",
    "VDSC dự báo doanh thu và lợi nhuận hoạt động của chuỗi Hoa Sen Home tăng 50–60% mỗi năm trong niên độ 2027–2028, lên khoảng 10% doanh thu và 20% lợi nhuận hoạt động. HSG đã thông qua tăng vốn Hoa Sen Home từ 1.000 lên 3.000 tỷ.",
    [("VDSC 09/2026",HSG_VDSC),("ACBS 12/03",HSG_ACBS)]),
   ("Thị trường trong nước được bảo vệ",
    "Thuế phòng vệ thương mại hạn chế tôn nhập khẩu giá rẻ. VDSC dự báo tiêu thụ nội địa niên độ 2027 tăng 10% nhờ nhu cầu xây dựng cải thiện và vị thế đầu ngành; sản lượng tôn mạ nội địa quý 3 niên độ đã tăng 4%.",
    [("VDSC 09/2026",HSG_VDSC)]),
   ("Xuất khẩu sang thị trường giá cao",
    "Brazil chiếm khoảng 43% sản lượng xuất khẩu, giá bán cao hơn châu Á khoảng 10%. Nhờ vậy biên lãi gộp quý 3 niên độ (4–6/2026) lên 15,3%, cao nhất 9 quý.",
    [("VDSC 09/2026",HSG_VDSC),("TCBS 14/08",HSG_TCBS)]),
   ("Giá tôn mạ phục hồi nhanh hơn giá thép nguyên liệu",
    "Khi giá tôn mạ tăng nhanh hơn giá HRC đầu vào, chênh lệch giá bán và chi phí của HSG nới rộng, giúp biên lãi gộp cải thiện so với giai đoạn trước.",
    [("MBS 14/04",HSG_MBS)]),
   ("Giao dịch dưới giá trị sổ sách",
    "Cổ phiếu ở P/B khoảng 0,7 lần, thấp hơn giá trị tài sản ròng trên sổ sách. VDSC dự báo lợi nhuận niên độ 2027 tăng khoảng 22% và 2028 tăng khoảng 29%.",
    [("TCBS 14/08",HSG_TCBS),("VDSC 09/2026",HSG_VDSC)]),
  ],
  risks=[
   ("Chi phí lãi vay và nợ tăng","Chi phí lãi vay quý 3 niên độ tăng 183%, nợ vay ngắn hạn 7.251 tỷ, tổng nợ trên vốn chủ khoảng 87%. Dòng tiền kinh doanh yếu khiến HSG phải vay thêm để giữ tồn kho."),
   ("Phòng vệ thương mại ở nước ngoài","Úc điều tra chống bán phá giá tôn từ Việt Nam (vụ 702), phán quyết chính thức dự kiến tháng 12/2026. Xuất khẩu chiếm khoảng 40% sản lượng tôn mạ."),
   ("Giá đầu vào và cạnh tranh giá","Giá than cốc tăng khoảng 25% từ đầu năm đẩy giá HRC; FPTS cảnh báo nguồn cung tôn mạ dư thừa có thể dẫn tới cạnh tranh giá trong 2026–2027, làm biên lợi nhuận thu hẹp."),
  ],
  sector="THÉP", cmp_label="Trung bình HPG, NKG",
  ctx=STEEL_CTX,
  cols=["LNST tăng","ROE","P/E","P/B","Biên lãi gộp","Ngày tồn kho","Vay / tổng TS"],
  peers=["HPG","NKG"],
  cycle=("Chu kỳ ngành tôn mạ",
   "<b>Theo mùa:</b> quý 3 là mùa mưa, xây dựng chậm nên tiêu thụ thấp; quý 4 đến trước Tết và mùa khô năm sau là cao điểm. <b>Theo giá:</b> lãi của nhà sản xuất tôn mạ phụ thuộc chênh lệch giá tôn bán ra và giá HRC mua vào; khi giá HRC giảm nhanh, hàng tồn kho mua giá cao có thể phải trích lập.",
   "<b>Hiện tại:</b> bước vào mùa cao điểm quý 4, giá than cốc đang cao. Điều cần theo dõi để chuẩn bị: phán quyết chống bán phá giá của Úc (12/2026), giá HRC và than cốc, kế hoạch niên độ 2026–2027 tại ĐHCĐ (HSG đã xin gia hạn thời gian tổ chức)."),
  cmp_note="LNST tăng, ROE, biên lãi gộp, ngày tồn kho (365 / vòng quay tồn kho), vay / tổng tài sản tính trượt 12 tháng đến Q3/2026 · Nguồn: WiData (lấy trước khi tạm khóa)",
  top_intro="HSG đứng sau HPG ở hầu hết chỉ tiêu. Mã cùng ngành nổi bật:",
  top=[("HPG","Tập đoàn Hòa Phát","ROE 19,9%, biên gộp 17,2%, LNST +91%","hpg"),
       ("NKG","Thép Nam Kim","ROE 3,1%, biên gộp 6,8% · 3/7 CTCK khuyến nghị Mua",None)],
)

PAGES2["CTG"] = dict(
  name="Ngân hàng TMCP Công Thương Việt Nam (VietinBank)", ind_tag="Ngân hàng", exch="HOSE", eco=None,
  file="CTG.dc.html", web="ctg.html",
  biz="Ngân hàng thương mại có vốn Nhà nước chi phối, mạnh về cho vay doanh nghiệp sản xuất, thương mại và các dự án lớn; có công ty con chứng khoán, bảo hiểm, cho thuê tài chính.",
  seg=[("Thu nhập lãi thuần",77),("Thu nhập ngoài lãi",23)], seg_note="Tổng thu nhập hoạt động 9T2026",
  pos="Tổng tài sản khoảng <b>3 triệu tỷ</b>; ROE <b>22,6%</b> cao nhất nhóm so sánh; bao phủ nợ xấu tăng lên <b>160%</b> cuối quý 3.",
  tags=[("g","Tăng mạnh"),("g","Thu nhập lõi tăng tốc"),("m","Trích lập cao")],
  kq="Lũy kế 9 tháng 2026 tổng thu nhập hoạt động <b>80.141 tỷ đồng (+25%)</b>, lợi nhuận sau thuế công ty mẹ <b>31.492 tỷ (+34%)</b> so với cùng kỳ. Lãi quý 3 tăng <b>28%</b>, nhanh hơn mức +21% của quý 2. Lợi nhuận trước thuế 9 tháng 39.557 tỷ, đạt khoảng 73% dự báo cả năm của TCBS.",
  kq_note="Lưu ý: quý 3 trích dự phòng 7.780 tỷ (+47% so với quý 2) dù nợ xấu đi ngang ở 1,2%, nên lãi quý 3 thấp hơn quý 2; phần trích thêm được giữ làm bộ đệm. Biểu đồ trái là thu nhập lãi thuần, nguồn thu chính.",
  unit="nghìn tỷ", scale=1e12, fmt0=False, rlabel="Thu nhập lãi thuần", qsrc=SRC_24H,
  n_ctck=4, src_range="17/09 – 04/11/2026",
  thesis=[
   ("Biên lãi (NIM) cao nhất khoảng 10 quý",
    "NIM quý 3 lên 3,0% từ 2,6% cùng kỳ nhờ lợi suất cho vay tăng nhanh hơn chi phí vốn. Thu nhập lãi thuần tăng 27% dù tín dụng chỉ tăng 7,5% từ đầu năm, cho thấy lợi nhuận đến từ hoạt động cốt lõi.",
    [("TCBS 03/11",CTG_TCBS),("ACBS 04/11, theo Elibook",CTG_ELI)]),
   ("Bộ đệm dự phòng dày cho 2027",
    "Bao phủ nợ xấu tăng từ 134% lên 160% trong quý 3 nhờ trích lập mạnh. Khoản trích thêm này giúp CTG có dư địa giảm chi phí dự phòng khi cần, giữ lợi nhuận ổn định trong 2027.",
    [("TCBS 03/11",CTG_TCBS),("Elibook tổng hợp CTCK",CTG_ELI)]),
   ("Tín dụng có thể tăng nhanh hơn trong quý 4",
    "Quy định mới cho tính 50% tiền gửi Kho bạc vào nguồn vốn cho vay giúp nới giới hạn. TCBS kỳ vọng tín dụng quý 4 tăng nhanh hơn quý 3, chi phí dự phòng thấp hơn và lợi nhuận trước thuế quý 4 khoảng 14.400 tỷ.",
    [("TCBS 03/11",CTG_TCBS)]),
   ("Định giá thấp nhất từ cuối 2023",
    "CTG giao dịch khoảng 1,1 lần giá trị sổ sách và 5,5 lần lợi nhuận, trong khi ROE trên 22% thuộc nhóm cao nhất ngành. VDSC đánh giá mức chiết khấu này lệch so với hiệu quả hoạt động đầu ngành.",
    [("TCBS 03/11",CTG_TCBS),("VDSC 17/09",CTG_VDSC)]),
  ],
  risks=[
   ("Nợ nhóm 2 tăng","Nợ cần chú ý (nhóm 2) tăng 17,9% trong quý lên 1,08% dư nợ, tập trung ở xây dựng, điện và bất động sản. Đây là nguồn áp lực nợ xấu trong một đến hai quý tới."),
   ("NIM bị ép","Chỉ đạo giảm lãi suất cho vay và tỷ lệ cho vay trên huy động khoảng 83%, sát trần 85%, có thể làm NIM khó tăng thêm; các CTCK dự báo NIM 2027 giảm nhẹ."),
   ("Tín dụng chậm hơn ngành","Tín dụng 9 tháng tăng 7,5%, thấp hơn mức 11,6% toàn hệ thống; tỷ lệ tiền gửi không kỳ hạn (CASA) giảm còn khoảng 23%."),
  ],
  sector="NGÂN HÀNG", cmp_label="Trung vị 4 ngân hàng",
  ctx=BANK_CTX, cols=BANK_COLS, peers=["VCB","BID","MBB","TCB"],
  cycle=BANK_CYCLE, cmp_note=BANK_NOTE,
  top_intro="Ngân hàng cùng ngành nổi bật theo chỉ tiêu:",
  top=[("MBB","MB Bank","ROE 22,4%, NIM 4,16%, CASA 34% · 9/12 CTCK khuyến nghị Mua","mbb"),
       ("TCB","Techcombank","LNST +33,9%, NIM 3,66%, CASA 32,5% · 14/20 CTCK khuyến nghị Mua","tcb"),
       ("VCB","Vietcombank","Nợ xấu 0,71%, bao phủ nợ xấu 243% · tài sản sạch nhất ngành","vcb")],
)

PAGES2["TCB"] = dict(
  name="Ngân hàng TMCP Kỹ Thương Việt Nam (Techcombank)", ind_tag="Ngân hàng", exch="HOSE", eco=None,
  file="TCB.dc.html", web="tcb.html",
  biz="Ngân hàng tư nhân lớn, mạnh về khách hàng cá nhân thu nhập cao, doanh nghiệp lớn và thu phí dịch vụ. Có công ty con Chứng khoán Kỹ Thương (TCBS) và bảo hiểm Techcom Life; đang giảm dần tỷ trọng cho vay bất động sản.",
  seg=[("Thu nhập lãi thuần",71),("Thu nhập ngoài lãi",29)], seg_note="Tổng thu nhập hoạt động 9T2026",
  pos="Vốn điều lệ lớn nhất hệ thống ngân hàng (<b>106.294 tỷ</b>) sau đợt chia cổ tức cổ phiếu 50% tháng 10–11/2026; tổng tài sản <b>1,3 triệu tỷ</b> (+16,7%). TCBS lãi trước thuế quý 3 kỷ lục <b>2.152 tỷ</b>.",
  tags=[("g","Tăng đều"),("g","Quý 3 kỷ lục"),("m","CASA giảm")],
  kq="Lũy kế 9 tháng 2026 tổng thu nhập hoạt động <b>45.204 tỷ đồng (+17%)</b>, lợi nhuận trước thuế <b>28.915 tỷ (+24%)</b> so với cùng kỳ. Lãi công ty mẹ quý 3 tăng <b>24%</b>, nhanh hơn mức +18% của quý 2. Đã đạt <b>77% kế hoạch lợi nhuận trước thuế năm</b> (37.500 tỷ).",
  kq_note="Lưu ý: phần lãi của cổ đông thiểu số (sau khi TCBS niêm yết) tăng lên 394 tỷ trong quý 3, nên lãi công ty mẹ tăng chậm hơn lãi trước thuế. Giá cổ phiếu đã điều chỉnh sau đợt chia cổ tức 50%.",
  unit="nghìn tỷ", scale=1e12, fmt0=False, rlabel="Tổng thu nhập hoạt động", qsrc=SRC_24H,
  n_ctck=2, src_range="17/11 – 18/11/2026",
  thesis=[
   ("Thu phí dịch vụ tăng mạnh",
    "Thu nhập từ dịch vụ quý 3 tăng gần 45% lên khoảng 4.200 tỷ, phí bảo hiểm 9 tháng tăng hơn gấp đôi. ABS dự báo thu phí cả năm 2026 tăng khoảng 59%, giúp lợi nhuận bớt phụ thuộc vào biên lãi.",
    [("ABS 17/11",TCB_ABS)]),
   ("Gần chạm kế hoạch năm",
    "Sau 9 tháng đã đạt 77% kế hoạch lợi nhuận trước thuế; quý 4 chỉ cần khoảng 8.600 tỷ, thấp hơn mức 9.153 tỷ của quý 4/2025. DSC nâng dự báo lợi nhuận trước thuế 2026 lên 38.142 tỷ (+17%) và 2027 thêm 10%.",
    [("ABS 17/11",TCB_ABS),("DSC 18/11",TCB_DSC)]),
   ("TCBS và Techcom Life đóng góp ngày càng lớn",
    "Chứng khoán Kỹ Thương lãi trước thuế 9 tháng 5.708 tỷ (+13%), đạt 76% kế hoạch; Techcom Life mang về khoảng 652 tỷ phí bảo hiểm mới trong quý 3. Hệ sinh thái này giúp nguồn thu đa dạng hơn ngân hàng thuần cho vay.",
    [("ABS 17/11",TCB_ABS)]),
   ("Định giá về vùng hấp dẫn dài hạn",
    "Sau đợt chia cổ tức cổ phiếu, TCB giao dịch khoảng 1,2 lần giá trị sổ sách. DSC đánh giá mức định giá này hấp dẫn trong dài hạn và duy trì khuyến nghị Mua.",
    [("DSC 18/11",TCB_DSC),("ABS 17/11",TCB_ABS)]),
  ],
  risks=[
   ("Biên lãi bị ép","Chi phí vốn tăng khi ngân hàng dựa nhiều hơn vào giấy tờ có giá và tiền gửi có kỳ hạn, trong khi tỷ lệ tiền gửi không kỳ hạn (CASA) giảm liên tục từ cuối 2025."),
   ("Chất lượng tài sản","Nợ nhóm 2 tăng lên 7.641 tỷ; bao phủ nợ xấu vẫn trên 100% nhưng giảm 21 điểm % từ đầu năm."),
   ("Tập trung bất động sản và trái phiếu","Tỷ trọng cho vay bất động sản và trái phiếu doanh nghiệp còn cao; rủi ro tăng nếu thị trường nhà ở hồi phục chậm."),
  ],
  sector="NGÂN HÀNG", cmp_label="Trung vị 4 ngân hàng",
  ctx=BANK_CTX, cols=BANK_COLS, peers=["VCB","CTG","MBB","BID"],
  cycle=BANK_CYCLE, cmp_note=BANK_NOTE,
  top_intro="Ngân hàng cùng ngành nổi bật theo chỉ tiêu:",
  top=[("CTG","VietinBank","ROE 22,6%, P/E 5,5, bao phủ nợ xấu 160% · 7/13 CTCK khuyến nghị Mua","ctg"),
       ("MBB","MB Bank","ROE 22,4%, NIM 4,16%, CASA 34% · 9/12 CTCK khuyến nghị Mua","mbb"),
       ("VCB","Vietcombank","Nợ xấu 0,71%, bao phủ nợ xấu 243% · tài sản sạch nhất ngành","vcb")],
)


# ---------- MBB, ACB (01/12/2026, cùng cách CTG/TCB) ----------
MBB_DSC = "https://dsc.com.vn/bao-cao-phan-tich/mbb_capnhat26q3"
MBB_SHS = "https://s3-storage.shs.com.vn/shs-website/MBB_CAP_NHAT_KQKD_Q2_2026_d5fe1969e1.pdf"
MBB_ACBS = "https://acbs.com.vn/acbsmedia/2026/08/MBB_cap-nhat_ACBS_10.08.2026-VN.pdf"
MBB_YU = "https://24hmoney.vn/posts/-c55a2852832.html"
MBB_24H = "https://24hmoney.vn/news/ngan-hang-q3-2026-loi-nhuan-tang-nho-tin-dung-ap-luc-du-phong-quay-tro-lai-c30a2838881.html"
ACB_VNDS = "https://24hmoney.vn/bao-cao-phan-tich/acb-bao-cao-cap-nhat-kqkd-q3-2026-rpid6234.html"
ACB_VDSC = VS+"22128"; ACB_SSI = VS+"20285"; ACB_VNDS7 = VS+"21067"
ACB_YU = "https://24hmoney.vn/posts/-c55a2850469.html"
ACB_VNE = "https://vneconomy.vn/9-thang-acb-lai-bao-16600-ty-bang-74-ke-hoach-nam.htm"

PAGES2["MBB"] = dict(
  name="Ngân hàng TMCP Quân đội (MB)", ind_tag="Ngân hàng", exch="HOSE", eco=None,
  file="MBB.dc.html", web="mbb.html",
  biz="Ngân hàng tư nhân lớn, có cổ đông là các doanh nghiệp quân đội (Viettel và các tổng công ty), mạnh về tài khoản thanh toán doanh nghiệp và ngân hàng số. Có công ty con Chứng khoán MB (MBS), Mcredit, bảo hiểm và ngân hàng MBV nhận chuyển giao bắt buộc.",
  seg=[("Thu nhập lãi thuần",85),("Thu nhập ngoài lãi",15)], seg_note="Tổng thu nhập hoạt động Q3/2026",
  pos="Dư nợ cho vay hợp nhất <b>1,28 triệu tỷ</b> (+18,8% từ đầu năm), thuộc nhóm tăng nhanh nhất ngành nhờ hạn mức từ việc nhận chuyển giao ngân hàng yếu; NIM <b>4,16%</b> cao nhất nhóm so sánh.",
  tags=[("g","Tăng mạnh"),("g","Đạt 77% kế hoạch"),("b","Nợ xấu tăng")],
  kq="Lũy kế 9 tháng 2026 lợi nhuận trước thuế <b>30.518 tỷ đồng (+32%)</b>, lợi nhuận sau thuế công ty mẹ <b>23.784 tỷ (+32%)</b> so với cùng kỳ. Lãi quý 3 tăng <b>44%</b>, nhanh hơn mức +40% của quý 2. Đã đạt <b>77% kế hoạch lợi nhuận năm</b>.",
  kq_note="Lưu ý: quý 3 trích dự phòng 5.241 tỷ (+38%), khoảng 71% dùng để xóa nợ nên bao phủ nợ xấu giảm còn khoảng 85%. Biểu đồ trái là thu nhập lãi thuần, nguồn thu chính.",
  unit="nghìn tỷ", scale=1e12, fmt0=False, rlabel="Thu nhập lãi thuần", qsrc=SRC_24H,
  n_ctck=4, src_range="10/08 – 18/11/2026",
  thesis=[
   ("Tín dụng tăng nhanh nhất nhóm",
    "Dư nợ cho vay tăng 18,8% sau 9 tháng, gần gấp đôi mức của nhóm ngân hàng quốc doanh, nhờ hạn mức tín dụng được nới khi nhận chuyển giao bắt buộc ngân hàng yếu. Cho vay trung dài hạn tăng hơn 30%, giúp thu nhập lãi thuần quý 3 tăng 37%.",
    [("Yuanta, trên 24HMoney",MBB_YU),("Tổng hợp CTCK, 24HMoney",MBB_24H)]),
   ("Lợi nhuận tiến về kịch bản tích cực",
    "Quý 3 tổng thu nhập hoạt động tăng 35%, lợi nhuận trước thuế tăng 42,5%. DSC nâng dự báo lợi nhuận trước thuế 2026 lên 41.341 tỷ (+20,6%) và 2027 thêm khoảng 16%.",
    [("DSC 18/11",MBB_DSC)]),
   ("Biên lãi cao nhất nhóm",
    "NIM của MBB quanh 4%, cao hơn hẳn các ngân hàng lớn khác nhờ nguồn tiền gửi thanh toán của doanh nghiệp quân đội và cho vay lãi suất cao hơn. ACBS ghi nhận NIM quý 2 phục hồi lên 4,23%; SHS dự báo NIM giữ quanh 4% nửa cuối năm.",
    [("ACBS 10/08",MBB_ACBS),("SHS 19/08",MBB_SHS)]),
   ("Định giá thấp hơn ngành dù hiệu quả hàng đầu",
    "SHS đánh giá P/B của MBB chỉ ngang trung bình lịch sử và thấp hơn trung bình ngành, trong khi ROE thuộc nhóm dẫn đầu. Hiện MBB giao dịch khoảng 1,2 lần giá trị sổ sách và 5,7 lần lợi nhuận.",
    [("SHS 19/08",MBB_SHS),("DSC 18/11",MBB_DSC)]),
  ],
  risks=[
   ("Nợ xấu tăng nhanh","Tỷ lệ nợ xấu lên 1,67% từ 1,29% đầu năm; nợ nhóm 3 tăng 2,2 lần, nợ xấu cộng nợ nhóm 2 lên 3,0%. Bao phủ nợ xấu giảm còn khoảng 85%, thấp hơn nhiều ngân hàng lớn."),
   ("Cho vay bất động sản tăng mạnh","Dư nợ kinh doanh bất động sản tăng gần 59.000 tỷ trong 9 tháng, tỷ trọng lên khoảng 14% từ 11%; cho vay trung dài hạn chiếm hơn một nửa dư nợ."),
   ("Chi phí vốn tăng","Chi phí lãi tăng mạnh hơn thu nhập lãi; tiền gửi không kỳ hạn giảm khoảng 13.000 tỷ, ngân hàng dựa nhiều hơn vào giấy tờ có giá (+61,5%), có thể làm NIM giảm nhẹ."),
  ],
  sector="NGÂN HÀNG", cmp_label="Trung vị 4 ngân hàng",
  ctx=BANK_CTX, cols=BANK_COLS, peers=["VCB","CTG","TCB","BID"],
  cycle=BANK_CYCLE, cmp_note=BANK_NOTE,
  top_intro="Ngân hàng cùng ngành nổi bật theo chỉ tiêu:",
  top=[("CTG","VietinBank","ROE 22,6%, P/E 5,5, bao phủ nợ xấu 160% · 7/13 CTCK khuyến nghị Mua","ctg"),
       ("TCB","Techcombank","LNST +33,9%, NIM 3,66%, CASA 32,5% · 14/20 CTCK khuyến nghị Mua","tcb"),
       ("VCB","Vietcombank","Nợ xấu 0,71%, bao phủ nợ xấu 243% · tài sản sạch nhất ngành","vcb")],
)

PAGES2["ACB"] = dict(
  name="Ngân hàng TMCP Á Châu", ind_tag="Ngân hàng", exch="HOSE", eco=None,
  file="ACB.dc.html", web="acb.html",
  biz="Ngân hàng tư nhân tập trung vào khách hàng cá nhân và doanh nghiệp vừa và nhỏ, cho vay chủ yếu có tài sản bảo đảm là nhà ở. Có công ty con Chứng khoán ACB (ACBS) và cho thuê tài chính.",
  seg=[("Thu nhập lãi thuần",83),("Thu nhập ngoài lãi",17)], seg_note="Tổng thu nhập hoạt động Q3/2026",
  pos="Dư nợ tín dụng <b>765 nghìn tỷ</b> (+11,5% từ đầu năm), tiền gửi khách hàng 596 nghìn tỷ; Fitch nâng xếp hạng tín nhiệm lên <b>BB</b> trong năm 2026.",
  tags=[("m","Tăng chậm"),("g","Quý 3 tăng trở lại"),("m","Dự phòng tăng")],
  kq="Lũy kế 9 tháng 2026 lợi nhuận trước thuế <b>16.614 tỷ đồng (+3%)</b>, lợi nhuận sau thuế <b>13.312 tỷ (+4%)</b> so với cùng kỳ. Lãi quý 3 tăng <b>10%</b>, sau khi quý 2 giảm 12%. Đã đạt <b>74% kế hoạch lợi nhuận năm</b>.",
  kq_note="Lưu ý: thu nhập lãi thuần quý 3 tăng 21% nhưng chi phí dự phòng 9 tháng tăng 94,5% lên 2.680 tỷ, nên lợi nhuận tăng chậm. Lợi nhuận 12 tháng giảm khoảng 7% do quý 4/2025 trích lập lớn.",
  unit="nghìn tỷ", scale=1e12, fmt0=False, rlabel="Thu nhập lãi thuần", qsrc=SRC_24H,
  n_ctck=4, src_range="12/05 – 29/10/2026",
  thesis=[
   ("Biên lãi phục hồi, thu nhập lõi tăng tốc",
    "NIM quý 3 lên 3,08% từ mức 2,81% quý 1; thu nhập lãi thuần quý 3 tăng 21%. Tín dụng tăng 3,7% riêng trong quý 3, cả 9 tháng 11,5%, bám sát dự báo cả năm của VNDS.",
    [("VNDS 29/10",ACB_VNDS),("SSI 12/05",ACB_SSI)]),
   ("Chi phí hoạt động được kiểm soát tốt",
    "Tỷ lệ chi phí trên thu nhập (CIR) 9 tháng giảm xuống 31,2%. Tổng thu nhập hoạt động và lợi nhuận trước thuế 9 tháng đạt 73–74% dự báo cả năm, phù hợp kỳ vọng.",
    [("VNDS 29/10",ACB_VNDS)]),
   ("Tài sản thuộc nhóm an toàn",
    "Tỷ lệ nợ xấu hợp nhất 1,18% (riêng ngân hàng 1,04%), tỷ lệ cho vay trên huy động khoảng 79%, còn xa trần 85%. Fitch nâng xếp hạng tín nhiệm lên BB nhờ chất lượng tài sản tốt hơn bình quân ngành.",
    [("Yuanta, trên 24HMoney",ACB_YU),("VnEconomy",ACB_VNE)]),
   ("Định giá thấp hơn trung bình lịch sử",
    "ACB giao dịch khoảng 1,1 lần giá trị sổ sách, thấp hơn trung bình 5 năm. VDSC duy trì khuyến nghị Mua (09/2026); VNDS dự báo ROE quanh 17% và lợi suất cổ tức tiền mặt khoảng 3%.",
    [("VDSC 09/2026",ACB_VDSC),("VNDS 06/07",ACB_VNDS7)]),
  ],
  risks=[
   ("Chi phí dự phòng tăng mạnh","Chi phí dự phòng quý 3 tăng 223% so với cùng kỳ; VDSC cho rằng dự phòng đang bào mòn lợi nhuận khi thời gian xử lý tài sản bảo đảm kéo dài lên 6–9 tháng."),
   ("Nợ xấu nhích lên","Nợ xấu từ dữ liệu CIC tăng hơn 40% trong quý 3, bao phủ nợ xấu giảm còn khoảng 91%."),
   ("Áp lực chi phí vốn","Tỷ lệ tiền gửi không kỳ hạn (CASA) chỉ khoảng 22%, thấp hơn nhóm dẫn đầu; VNDS lưu ý nhu cầu huy động dài hạn và LDR tăng có thể tiếp tục thu hẹp NIM."),
  ],
  sector="NGÂN HÀNG", cmp_label="Trung vị 4 ngân hàng",
  ctx=BANK_CTX, cols=BANK_COLS, peers=["VCB","CTG","MBB","TCB"],
  cycle=BANK_CYCLE,
  cmp_note="Ngân hàng so sánh: WiData, LNST tăng, ROE, NIM, CIR trượt 12 tháng · ACB: 24HMoney (LNST, ROE, P/E, P/B), NIM quý 3 và CIR 9 tháng theo báo cáo quý 3/VNDS, nợ xấu hợp nhất và bao phủ cuối quý 3 — không hoàn toàn cùng cách tính, sẽ đối chiếu lại bằng WiData",
  top_intro="Ngân hàng cùng ngành nổi bật theo chỉ tiêu:",
  top=[("MBB","MB Bank","ROE 22,4%, NIM 4,16%, CASA 34% · 9/12 CTCK khuyến nghị Mua","mbb"),
       ("CTG","VietinBank","ROE 22,6%, P/E 5,5, bao phủ nợ xấu 160% · 7/13 CTCK khuyến nghị Mua","ctg"),
       ("TCB","Techcombank","LNST +33,9%, NIM 3,66% · 14/20 CTCK khuyến nghị Mua","tcb")],
)
