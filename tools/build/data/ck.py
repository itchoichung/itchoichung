# Nhóm chứng khoán (01/12/2026): SSI, VND, VCI, TCX, VPX, MBS, BSI.
# Số quý, bảng cân đối, cơ cấu doanh thu: SSI iBoard (BCTC Q3/2026 chưa kiểm toán). Thị phần: HOSE.
# Tự doanh tách cổ phiếu: báo chí trích thuyết minh BCTC. Ý kiến CTCK: VDSC 11/2026, HSC, VCBS (qua Elibook), Vietcap.
# Số liệu gốc và nguồn: data/ck/raw.md. Đối chiếu lại với WiData khi mở (04/12).
from dot2 import mkq

VS = "https://finance.vietstock.vn/downloadedoc/"
S_VDSC = ("VDSC, báo cáo ngành 11/2026", VS + "23087")
S_ELI = ("Elibook 25/10 (tổng hợp HSC, VCBS, Vietcap, BSC)", "https://elibook.vn/2026/10/25/tcx-ssi-vci-vpx-mbs-bai-thi-phong-thu-quy-3-ke-bi-che-don-bay-cao-lai-ve-nhat/")
S_ELI_VCI = ("Elibook 23/10", "https://elibook.vn/2026/10/23/vci-lai-367-ty-ma-von-chu-hut-190-ty-margin-ky-luc-nhung-bien-mong-nhat-nhom/")
S_ELI_TCX = ("Elibook 20/10", "https://elibook.vn/2026/10/20/tcx-mbs-vix-quy-3-cua-nguoi-song-bang-lai-vay-va-ke-song-bang-gia-co-phieu/")
S_ELI_FTSE = ("Elibook 8/2026", "https://elibook.vn/?p=122089")
S_MS = ("Thị phần HOSE Q3/2026 (TBTCVN)", "https://thoibaotaichinhvietnam.vn/thi-phan-moi-gioi-quy-iii-vps-giu-ngoi-dau-ssi-va-tcbs-bam-sat-204889.html")
S_SSI = ("BCTC Q3/2026 (Báo Pháp luật 21/10)", "https://doanhnhan.baophapluat.vn/chung-khoan-ssi-ssi-bao-lai-9-thang-dat-3-400-ty-dong-tang-manh-ty-trong-danh-muc-co-phieu.html")
S_FC = ("Dự báo VCBS, HSC (TBTCVN)", "https://thoibaotaichinhvietnam.vn/loi-nhuan-cac-cong-ty-chung-khoan-truoc-ap-luc-nen-cao-205226-205226.html")
S_VND = ("HSC qua 24HMoney 23/10", "https://24hmoney.vn/news/vndirect-sau-quy-iii-2026-loi-nhuan-lao-doc-65-co-hoi-phuc-hoi-den-tu-dau-c30a2850522.html")
S_VND2 = ("TCBS, KQKD Q2/2026", "https://www.tcbs.com.vn/fc/kqkd_vnd_q2_26")
S_VND3 = ("BCTC Q2/2026 (Báo Pháp luật)", "https://doanhnhan.baophapluat.vn/loi-nhuan-chung-khoan-vndirect-vnd-tang-139-trong-quy-ii-2026.html")
S_VCI = ("BCTC Q3/2026 (24HMoney)", "https://24hmoney.vn/news/vci-quy-iii-2026-tu-doanh-ky-vong-phuc-hoi-c30a2858046.html")
S_VPX = ("BCTC Q3/2026 (Báo Đầu tư)", "https://baodautu.vn/vpbanks-bao-lai-hon-3500-ty-dong-trong-9-thang-nam-2026-d728283.html")
S_VPX2 = ("Mekong ASEAN", "https://mekongasean.vn/tag/vpbanks-tang-von-121963.tag")
S_BSI = ("BCTC Q3/2026 (TBTCVN)", "https://thoibaotaichinhvietnam.vn/chung-khoan-bidv-bsc-doanh-thu-quy-iii-tang-19-mang-ib-dong-gop-lon-205739.html")
S_BSI2 = ("TCBS, toàn cảnh ĐHCĐ chứng khoán 2026", "https://www.tcbs.com.vn/wp-content/uploads/2026/06/ToanCanh_DHCD_Chungkhoan_2026_VI.pdf")
S_KH = ("Kế hoạch 2026 (VnEconomy)", "https://vneconomy.vn/cuoc-dua-tang-von-cac-cong-ty-chung-khoan-tang-them-100000-ty-trong-nam-2026.htm")

QCK = {
 'SSI': mkq([2221.3,2159.3,2993.0,4176.7,3601.8,3178.1,3318.6,3168.0], None, [296.9,844.0,862.3,1475.1,817.5,1277.9,1231.1,1124.9]),
 'VND': mkq([1212.3,1258.0,1740.5,2214.2,1427.5,1807.0,1869.2,1714.8], None, [251.3,382.5,368.5,929.0,342.0,545.3,882.6,329.5]),
 'VCI': mkq([999.0,850.9,1159.7,1443.3,1526.3,1406.5,1175.8,1304.7], None, [218.4,294.9,183.9,420.3,442.9,340.7,250.6,367.4]),
 'TCX': mkq([1843.2,2028.2,2660.0,3164.3,3365.0,2783.2,3744.6,3534.2], None, [746.2,1010.7,1420.1,1619.5,1633.1,1147.6,1691.9,1747.9]),
 'VPX': mkq([669.1,703.6,1181.4,3572.2,2452.9,2871.0,4098.1,3575.3], None, [303.5,280.5,441.0,1892.3,955.3,435.5,1733.1,669.7]),
 'MBS': mkq([757.9,668.9,792.3,1162.1,1016.2,1019.1,1196.2,1453.0], None, [165.3,269.0,221.1,332.6,308.2,291.6,300.7,315.2]),
 'BSI': mkq([318.5,337.2,506.4,687.9,565.7,697.1,616.8,818.7], None, [91.2,81.1,101.9,215.6,95.1,88.8,123.2,165.0]),
}
# g: LNST 9T/2026 so cùng kỳ · ms: thị phần HOSE Q3 · eq: vốn chủ nghìn tỷ · mg: margin/vốn chủ · cp: cổ phiếu tự doanh/vốn chủ (%)
# hdr: (…, P/E, P/B, vốn hóa tỷ, số cp)
def H(pe, pb, cap, price): return (0,0,0,0,0,0,0,0, pe, pb, cap, cap*1e9/price)
MXCK = {
 'SSI': dict(g=0.105, roe=0.118, pe=12.3, pb=1.46, ms=11.09, eq=39.35, mg=0.97, cp=2.5,  price=19100, hdr=H(12.28,1.465,57310,19100)),
 'VND': dict(g=0.046, roe=0.098, pe=9.9,  pb=0.95, ms=3.90,  eq=21.76, mg=0.56, cp=None, price=13600, hdr=H(9.86,0.951,20703,13600)),
 'VCI': dict(g=0.066, roe=0.081, pe=14.9, pb=1.26, ms=7.80,  eq=16.95, mg=1.02, cp=70.7, price=18600, hdr=H(14.89,1.265,21432,18600)),
 'TCX': dict(g=0.133, roe=0.136, pe=14.4, pb=1.89, ms=10.03, eq=47.41, mg=1.15, cp=0.0,  price=26950, hdr=H(14.42,1.893,89726,26950)),
 'VPX': dict(g=0.086, roe=0.108, pe=10.6, pb=1.12, ms=2.81,  eq=36.28, mg=1.10, cp=14.6, price=15000, hdr=H(10.58,1.124,40781,15000)),
 'MBS': dict(g=0.103, roe=0.123, pe=9.5,  pb=1.32, ms=4.84,  eq=11.26, mg=1.48, cp=0.0,  price=14800, hdr=H(9.46,1.316,14814,14800)),
 'BSI': dict(g=-0.054,roe=0.083, pe=14.6, pb=1.18, ms=None,  eq=5.86,  mg=1.77, cp=15.0, price=25500, hdr=H(14.58,1.175,6882,25500)),
}

CK_CTX = ("Trung tính", "Thanh khoản quý 3 giảm hơn một nửa và lãi suất cao kéo lợi nhuận ngành giảm gần 48%; bù lại, P/E ngành thấp nhất từ cuối 2022, nâng hạng FTSE và chỉ đạo giảm lãi suất là lực đỡ.")
CK_CYCLE = ("Chu kỳ ngành chứng khoán",
  "<b>Theo thị trường:</b> ngành có tính chu kỳ mạnh nhất. Lợi nhuận đi theo thanh khoản bình quân phiên và VN-Index: thanh khoản tăng thì môi giới, cho vay margin và tự doanh cùng tăng, và ngược lại. <b>Theo lãi suất:</b> lãi suất cao làm vốn vay để cho vay margin đắt hơn và tiền rút khỏi chứng khoán sang gửi tiết kiệm.",
  "<b>Hiện tại:</b> quý 3/2026 giá trị giao dịch giảm khoảng 56% so với cùng kỳ, lợi nhuận ngành giảm 48%, dư nợ margin ở đỉnh nhưng gần như đứng yên (+0,9% so với quý 2). <b>Cần theo dõi:</b> tốc độ giảm lãi suất huy động, thanh khoản bình quân phiên, đợt FTSE bổ sung tỷ trọng tháng 3/2027, mục tiêu huy động vốn qua thị trường (mảng tư vấn, bảo lãnh phát hành), và mức chênh giữa dư nợ margin với giá trị giao dịch. Nguồn: VDSC 11/2026.")
CK_COLS = ["LNST tăng","ROE","P/B","P/E","Thị phần HOSE","Vốn chủ (nghìn tỷ)","Margin / vốn chủ","Cổ phiếu tự doanh / vốn chủ"]
CK_NOTE = ("LNST tăng: 9 tháng 2026 so cùng kỳ · ROE, P/E, P/B ngày 01/12/2026 (SSI iBoard) · Thị phần môi giới cổ phiếu HOSE quý 3/2026 (HOSE): SSI giảm nhẹ từ 11,17%, TCX tăng từ 9,36%, VCI tăng so đầu năm, MBS giảm từ 5,07%, VND giảm từ 4,42%, VPX giảm từ 3,21%, BSI ngoài top 10 · "
  "Vốn chủ (nghìn tỷ) và margin (cho vay ký quỹ + ứng trước) tại 30/9/2026; trần luật 2 lần vốn chủ, gần 2 là hết dư địa · Cổ phiếu tự doanh: chỉ tính cổ phiếu, không tính trái phiếu, chứng chỉ tiền gửi; SSI ~1.000 tỷ, VCI 11.984 tỷ, VPX 5.294 tỷ (30/9), BSI ~879 tỷ (30/6), TCX và MBS gần như không có; VND chưa tách được, sẽ bổ sung.")
SRC_LINE = "Tổng hợp từ BCTC quý 3/2026 và báo cáo của các CTCK (VDSC, HSC, VCBS, Vietcap), 20/10 – 11/2026"
def base(name, exch, file, web, peers):
    return dict(name=name, ind_tag="Chứng khoán", exch=exch, eco=None, file=file, web=web,
      unit="nghìn tỷ", scale=1e12, fmt0=False, rlabel="Doanh thu hoạt động", qsrc="SSI iBoard",
      n_ctck=0, src_range="", src_line=SRC_LINE, sector="CHỨNG KHOÁN", cmp_label="Trung vị 6 CTCK",
      ctx=CK_CTX, cols=CK_COLS, peers=peers, cycle=CK_CYCLE, cmp_note=CK_NOTE,
      cmp_head="9 tháng 2026 và cuối Q3/2026 · Định giá ngày 01/12/2026", top_intro="Công ty chứng khoán cùng ngành nổi bật theo chỉ tiêu:")
ALL = ['SSI','VND','VCI','TCX','VPX','MBS','BSI']
def peers(t): return [s for s in ALL if s != t]
TOP = {
 'TCX': ("TCX","Chứng khoán Kỹ Thương","LNST 9T +13,3%, ROE 13,6%, vốn chủ lớn nhất ngành 47,4 nghìn tỷ","tcx"),
 'SSI': ("SSI","Chứng khoán SSI","Thị phần HOSE 11,09%, biên cho vay 5,4 điểm %, cổ phiếu tự doanh chỉ 2,5% vốn chủ","ssi"),
 'MBS': ("MBS","Chứng khoán MB","P/E 9,5, ROE 12,3%, gần như không nắm cổ phiếu tự doanh","mbs"),
 'VND': ("VND","VNDIRECT","P/B 0,95, thấp nhất nhóm","vnd"),
}
def top(t): return [v for k, v in TOP.items() if k != t][:3]

PCK = {}
PCK['SSI'] = dict(base("CTCP Chứng khoán SSI", "HOSE", "SSI.dc.html", "ssi.html", peers('SSI')),
  biz="Công ty chứng khoán độc lập lớn nhất Việt Nam, không có ngân hàng mẹ đứng sau. Hoạt động đủ mảng môi giới, cho vay ký quỹ (margin), tự doanh, ngân hàng đầu tư và quản lý quỹ (SSIAM).",
  seg=[('Tự doanh',50),('Cho vay margin',35),('Môi giới',11),('IB và khác',4)], seg_note="Doanh thu hoạt động Q3/2026",
  pos="Vốn chủ <b>39,4 nghìn tỷ</b>, lớn thứ hai ngành sau TCX; thị phần môi giới HOSE <b>11,09%</b>, xếp thứ hai, chỉ kém VPS 0,45 điểm. Không có ngân hàng mẹ nên phải tự đi vay, nhưng nhờ quy mô và uy tín, chi phí vốn vẫn thấp (khoảng 5,8%).",
  tags=[('g','Tăng nhẹ'),('b','Quý 3 giảm'),('g','Đạt 77% kế hoạch')],
  kq="Lũy kế 9 tháng 2026 lợi nhuận trước thuế <b>4.511 tỷ đồng (+11%)</b>, lợi nhuận sau thuế công ty mẹ <b>3.634 tỷ (+10,5%)</b> so với cùng kỳ. Lãi quý 3 giảm <b>24%</b> do nền cao quý 3/2025, sau khi quý 2 tăng 43%. Đã đạt khoảng <b>77% kế hoạch lợi nhuận năm</b>.",
  kq_note="Quý 3: doanh thu môi giới giảm 62% còn khoảng 350 tỷ; cho vay margin (+11%) và lãi trái phiếu, chứng chỉ tiền gửi là phần đỡ lợi nhuận.",
  thesis=[
   ("Tự doanh an toàn, ít phụ thuộc giá cổ phiếu", "Khoảng 97% danh mục FVTPL 43,1 nghìn tỷ là trái phiếu và chứng chỉ tiền gửi; cổ phiếu chỉ khoảng 1.000 tỷ, bằng 2,5% vốn chủ. Thị trường giảm quý 3 không làm thủng lợi nhuận; khi thị trường hồi, SSI có dư địa tăng tỷ trọng cổ phiếu (đã tăng từ 178 tỷ đầu năm).", [S_ELI, S_SSI]),
   ("Biên cho vay margin dày nhất nhóm", "Chênh lệch giữa lãi cho vay và chi phí vốn khoảng 5,4 điểm %, cao hơn TCX (2,5) và HCM (khoảng 2). Dư nợ 38,3 nghìn tỷ, còn khoảng 38.000 tỷ dư địa trước trần 2 lần vốn chủ. Lãi suất huy động giảm từ tháng 10 sẽ nới biên ngay từ quý 4.", [S_ELI]),
   ("Có thể giành lại vị trí số 1 môi giới", "Thị phần HOSE quý 3 là 11,09%, chỉ kém VPS 0,45 điểm; VDSC kỳ vọng SSI lấy lại vị trí dẫn đầu trong quý 4, giúp mảng môi giới phục hồi sớm khi thanh khoản quay lại.", [S_MS, S_VDSC]),
   ("Lợi nhuận năm vẫn dự báo tăng", "VCBS và HSC dự báo lợi nhuận sau thuế 2026 khoảng 4.572 tỷ (+11%); 9 tháng đã đạt khoảng 77% kế hoạch. VDSC đặt giá mục tiêu 27.000 đồng (+31% so giá 11/11), HSC 24.700 đồng.", [S_FC, S_VDSC, S_ELI]),
   ("Hưởng lợi khi vốn ngoại quay lại", "SSI nằm trong nhóm cổ phiếu chứng khoán được đưa vào rổ FTSE từ 21/9/2026; đợt bổ sung tỷ trọng tháng 3/2027 và dòng vốn ngoại vào cổ phiếu lớn hỗ trợ cả giá cổ phiếu lẫn mảng môi giới khách hàng tổ chức nước ngoài.", [S_ELI_FTSE]),
  ],
  risks=[
   ("Môi giới giảm sâu, cạnh tranh nhóm có ngân hàng mẹ", "Doanh thu môi giới quý 3 giảm 62%, lãi gộp môi giới giảm 83%. Nhóm công ty có ngân hàng mẹ (TCX, VPX, MBS…) nắm khoảng 57% thị phần margin, cạnh tranh bằng phí và lãi suất cho vay."),
   ("Dư nợ margin đi lùi", "Dư nợ 38,3 nghìn tỷ cuối quý 3, giảm hơn 2.000 tỷ so với quý 2, trong khi TCX và VPX vẫn tăng."),
   ("Lãi suất cao kéo dài", "Chi phí tài chính quý 3 tăng 29% lên khoảng 900 tỷ; nếu lãi suất không giảm như kỳ vọng, biên cho vay và lợi nhuận quý 4 chịu áp lực."),
  ], top=top('SSI'))

PCK['VND'] = dict(base("CTCP Chứng khoán VNDIRECT", "HOSE", "VND.dc.html", "vnd.html", peers('VND')),
  biz="Công ty chứng khoán tư nhân lớn, không có ngân hàng mẹ, mạnh về khách hàng cá nhân giao dịch trực tuyến. Lợi nhuận phụ thuộc nhiều vào tự doanh: danh mục trái phiếu khoảng 14.800 tỷ đồng.",
  seg=[('Tự doanh',71),('Cho vay margin',22),('Môi giới',7)], seg_note="Doanh thu hoạt động Q3/2026 · IB và khác dưới 1%",
  pos="Vốn chủ <b>21,8 nghìn tỷ</b> nhưng dư nợ margin chỉ <b>12,2 nghìn tỷ</b> (0,56 lần vốn chủ), thấp nhất nhóm; thị phần môi giới HOSE giảm còn <b>3,90%</b> (quý 2: 4,42%).",
  tags=[('m','Tăng chậm'),('b','Quý 3 giảm 65%'),('g','Đạt 73% kế hoạch')],
  kq="Lũy kế 9 tháng 2026 lợi nhuận trước thuế <b>2.199 tỷ đồng (+3%)</b>, lợi nhuận sau thuế <b>1.757 tỷ (+5%)</b> so với cùng kỳ. Lãi quý 3 giảm <b>65%</b> sau khi quý 2 tăng 139%. Đã đạt <b>73% kế hoạch lợi nhuận sau thuế năm</b> (2.414 tỷ).",
  kq_note="Quý 3: lãi môi giới chỉ còn khoảng 15 tỷ (−91%), lỗ đánh giá lại danh mục FVTPL 510 tỷ, trong đó khoản đầu tư HSG tạm lỗ khoảng 29%.",
  thesis=[
   ("Định giá thấp nhất nhóm", "P/B 0,95 lần, tức thị trường trả thấp hơn giá trị sổ sách, và P/E 9,9 lần, thấp nhất trong 7 công ty chứng khoán lớn. Khi lợi nhuận quý 4 phục hồi, mức định giá này có dư địa nhích lên.", [S_VND]),
   ("Lợi nhuận bật mạnh khi thị trường thuận lợi", "Tự doanh chiếm 71% doanh thu nên lợi nhuận rất nhạy với thị trường: quý 2/2026 lãi 883 tỷ (+139%) khi thị trường thuận lợi. Thanh khoản và lãi suất cải thiện sẽ là chất xúc tác trực tiếp.", [S_VND2]),
   ("Quý 4 là phép thử để đạt kế hoạch", "HSC tính quý 4 cần lợi nhuận trước thuế khoảng 680 tỷ (+81%) để đạt dự báo cả năm; theo dõi kết quả quý 4 (tháng 1/2027) trước khi đánh giá triển vọng trung hạn.", [S_VND]),
  ],
  risks=[
   ("Trái phiếu Trung Nam", "HSC ước khoảng 4.000–5.000 tỷ trái phiếu liên quan Tập đoàn Trung Nam; lãi phải thu còn cao, thu hồi gốc chưa rõ, có thể ảnh hưởng chất lượng tài sản và dòng tiền."),
   ("Môi giới mất thị phần", "Lãi môi giới quý 3 giảm 91%; thị phần HOSE giảm từ 4,42% xuống 3,90%."),
   ("Margin co lại", "Dư nợ margin 12.200 tỷ, giảm 18% so với cùng kỳ và 5% so với quý 2, trong khi nhiều công ty khác tăng."),
  ], top=top('VND'))

PCK['VCI'] = dict(base("CTCP Chứng khoán Vietcap", "HOSE", "VCI.dc.html", "vci.html", peers('VCI')),
  biz="Công ty chứng khoán mạnh về khách hàng tổ chức và ngân hàng đầu tư (tư vấn phát hành, M&A). Khác các công ty còn lại, Vietcap giữ danh mục cổ phiếu dài hạn lớn (IDP, MCH, TDM, MWG, KDH, MBB…).",
  seg=[('Tự doanh',38),('Cho vay margin',36),('Môi giới',14),('IB và khác',11)], seg_note="Doanh thu hoạt động Q3/2026",
  pos="Thị phần môi giới HOSE <b>7,80%</b>, xếp thứ tư và tăng so với đầu năm; dư nợ margin kỷ lục <b>17,3 nghìn tỷ</b> (1,02 lần vốn chủ), còn dư địa khoảng 16.600 tỷ.",
  tags=[('m','Tăng chậm'),('b','Quý 3 giảm'),('b','Mới đạt 48% kế hoạch')],
  kq="Lũy kế 9 tháng 2026 lợi nhuận trước thuế <b>1.101 tỷ đồng (+1,5%)</b>, lợi nhuận sau thuế <b>959 tỷ (+6,6%)</b> so với cùng kỳ. Lãi quý 3 giảm <b>13%</b> so với cùng kỳ nhưng tăng 47% so với quý 2. Mới đạt <b>48% kế hoạch lợi nhuận trước thuế năm</b> (2.300 tỷ).",
  kq_note="Lưu ý: quý 3 danh mục cổ phiếu dài hạn (AFS) giảm giá khoảng 608 tỷ; khoản này trừ thẳng vào vốn chủ, không đi qua lợi nhuận, nên tổng thu nhập toàn diện quý 3 âm khoảng 240 tỷ.",
  thesis=[
   ("Ngân hàng đầu tư bứt phá", "Doanh thu tư vấn tài chính quý 3 đạt 128 tỷ, mảng tư vấn và bảo lãnh cao nhất sáu quý. Mục tiêu huy động vốn qua thị trường và làn sóng IPO, M&A là động lực dài hạn của thế mạnh khách hàng tổ chức.", [S_ELI_VCI, S_VDSC]),
   ("Hưởng lợi nhất khi lãi suất giảm", "Toàn bộ 22.709 tỷ nợ vay là ngắn hạn bằng VND, nên lãi suất giảm 0,5 điểm % giúp lợi nhuận trước thuế năm tăng khoảng 7,4%, nhiều hơn các công ty khác.", [S_ELI]),
   ("Còn nhiều dư địa cho vay margin", "Dư nợ margin lập kỷ lục 17,3 nghìn tỷ nhưng mới bằng 1,02 lần vốn chủ; thu từ cho vay quý 3 tăng 50%. Khi thanh khoản quay lại, Vietcap có thể tăng dư nợ mà không cần tăng vốn.", [S_ELI_VCI]),
   ("Danh mục cổ phiếu dài hạn lãi lớn", "Danh mục cổ phiếu 11.984 tỷ, riêng IDP lãi chưa thực hiện khoảng 1.668 tỷ. Khi thị trường hồi, giá trị danh mục và vốn chủ tăng nhanh hơn nhóm giữ trái phiếu. VDSC đặt giá mục tiêu 25.000 đồng (+24%).", [S_VCI, S_VDSC]),
  ],
  risks=[
   ("Danh mục cổ phiếu bằng 71% vốn chủ", "Thị trường giảm làm vốn chủ giảm trực tiếp: quý 3 lãi 367 tỷ nhưng vốn chủ hụt khoảng 190 tỷ vì danh mục AFS mất giá."),
   ("Biên cho vay mỏng", "Chi phí lãi vay quý 3 tăng 101% lên 385 tỷ, nhanh hơn thu từ cho vay (+50%); chênh lệch khoảng 4 điểm %, mỏng hơn SSI và MBS."),
   ("Khó đạt kế hoạch năm", "9 tháng mới đạt 48% kế hoạch 2.300 tỷ; VCBS dự báo lợi nhuận sau thuế cả năm khoảng 1.361 tỷ (+1,4%)."),
  ], top=top('VCI'))

PCK['TCX'] = dict(base("CTCP Chứng khoán Kỹ Thương (TCBS)", "HOSE", "TCX.dc.html", "tcx.html", peers('TCX')),
  biz="Công ty chứng khoán thuộc Techcombank (ngân hàng mẹ nắm quyền chi phối), niêm yết năm 2025. Mạnh về cho vay margin, phân phối trái phiếu và bảo lãnh phát hành cho khách hàng trong hệ sinh thái Techcombank.",
  seg=[('Cho vay margin',44),('Tự doanh',29),('IB và khác',22),('Môi giới',6)], seg_note="Doanh thu hoạt động Q3/2026",
  pos="Vốn chủ <b>47,4 nghìn tỷ</b>, lớn nhất ngành; dư nợ margin <b>54,7 nghìn tỷ</b> (+31%), lớn nhất ngành; thị phần môi giới HOSE lần đầu vượt <b>10%</b>. Lợi thế từ ngân hàng mẹ: tệp khách hàng Techcombank và nguồn vốn vay rẻ (59% nợ vay bằng USD). Mặt trái: phụ thuộc chính sách của mẹ và nhiều giao dịch với các bên liên quan trong hệ sinh thái.",
  tags=[('g','Tăng trưởng'),('g','Quý 3 kỷ lục'),('g','Đạt 76% kế hoạch')],
  kq="Lũy kế 9 tháng 2026 lợi nhuận trước thuế <b>5.708 tỷ đồng (+12,6%)</b>, lợi nhuận sau thuế <b>4.587 tỷ (+13,3%)</b> so với cùng kỳ. Lãi quý 3 tăng <b>8%</b>, cao nhất lịch sử, là công ty lớn duy nhất tăng lãi quý 3. Đã đạt <b>76% kế hoạch năm</b>.",
  kq_note="Quý 3: bảo lãnh phát hành mang về 737 tỷ (22% doanh thu); môi giới chỉ chiếm 6% doanh thu nên ít bị ảnh hưởng khi thanh khoản giảm.",
  thesis=[
   ("Lãi tăng cả khi thị trường xấu", "Quý 3 lợi nhuận trước thuế 2.152 tỷ (+6,3%), kỷ lục, trong khi phần lớn công ty cùng ngành giảm sâu. Mô hình dựa vào cho vay và ngân hàng đầu tư giúp lợi nhuận ổn định hơn nhóm sống bằng môi giới, tự doanh.", [S_ELI, S_ELI_TCX]),
   ("Vốn và dư nợ margin lớn nhất ngành", "Vốn chủ 47,4 nghìn tỷ cho phép cho vay thêm khoảng 40.000 tỷ trước trần 2 lần vốn chủ. Khi thanh khoản quay lại, TCX có sẵn dư địa tăng dư nợ nhanh nhất.", [S_VDSC, S_ELI]),
   ("Hệ sinh thái Techcombank", "Tệp khách hàng ngân hàng mẹ, kênh phân phối trái phiếu và vốn vay chi phí thấp là lợi thế khó sao chép; thị phần môi giới HOSE tăng từ 9,36% lên 10,03%.", [S_MS, S_VDSC]),
   ("CTCK đặt mục tiêu cao hơn giá hiện tại", "HSC khuyến nghị Mua, mục tiêu 41.667 đồng; HSC dự báo lợi nhuận sau thuế 2026 khoảng 6.423 tỷ, BSC 6.102 tỷ và chọn TCX cho quý 4. VDSC mục tiêu 32.700 đồng.", [S_ELI, S_VDSC]),
  ],
  risks=[
   ("Biên cho vay mỏng nhất nhóm", "Chênh lệch giữa lãi cho vay và chi phí vốn khoảng 2,5 điểm % (HSC, đã tính phí phòng ngừa tỷ giá) vì 59% nợ vay bằng USD; Fed tăng lãi suất và tỷ giá tăng làm biên mỏng thêm."),
   ("Định giá cao nhất nhóm", "P/B 1,89 lần, cao nhất trong 7 công ty; VDSC nhận định giá đã gần giá trị nội tại, biên an toàn mỏng."),
   ("Phụ thuộc ngân hàng mẹ", "Mảng bảo lãnh, phân phối trái phiếu gắn với hệ sinh thái Techcombank; trái phiếu chưa niêm yết bị đánh giá lại giảm 154 tỷ trong quý 3."),
  ], top=top('TCX'))

PCK['VPX'] = dict(base("CTCP Chứng khoán VPBank (VPBankS)", "HOSE", "VPX.dc.html", "vpx.html", peers('VPX')),
  biz="Công ty chứng khoán thuộc VPBank, IPO năm 2025 với quy mô lớn nhất lịch sử ngành rồi niêm yết HOSE. Mạnh về cho vay margin, trái phiếu và tư vấn, bảo lãnh phát hành cho khách hàng của hệ sinh thái VPBank.",
  seg=[('Tự doanh',53),('Cho vay margin',31),('IB và khác',14),('Môi giới',2)], seg_note="Doanh thu hoạt động Q3/2026",
  pos="Vốn chủ <b>36,3 nghìn tỷ</b>, dư nợ margin <b>39,9 nghìn tỷ</b> (+47% so với cùng kỳ), còn dư địa khoảng 33.000 tỷ. Lợi thế từ ngân hàng mẹ: vốn và khách hàng VPBank. Mặt trái: phụ thuộc chính sách của mẹ; thị phần môi giới HOSE giảm còn 2,81%.",
  tags=[('m','Tăng chậm'),('b','Quý 3 giảm 65%'),('b','Mới đạt 54% kế hoạch')],
  kq="Lũy kế 9 tháng 2026 lợi nhuận trước thuế <b>3.516 tỷ đồng (+7,8%)</b>, lợi nhuận sau thuế <b>2.838 tỷ (+8,6%)</b> so với cùng kỳ. Lãi quý 3 giảm <b>65%</b> trên nền rất cao của quý 3/2025, sau khi quý 2 gấp gần 4 lần. Mới đạt <b>54% kế hoạch lợi nhuận trước thuế năm</b> (6.453 tỷ).",
  kq_note="Quý 3: danh mục tự doanh giảm giá mạnh, lỗ đánh giá lại khoảng 1.390 tỷ, gần như toàn bộ ở cổ phiếu niêm yết; lãi thuần FVTPL chỉ còn khoảng 140 tỷ (cùng kỳ 1.521 tỷ).",
  thesis=[
   ("Dư nợ margin tăng nhanh nhất", "Dư nợ cho vay gần 40.000 tỷ, tăng 47% so với cùng kỳ; thu lãi cho vay quý 3 gần gấp đôi lên 1.098 tỷ. Vốn chủ lớn còn dư địa khoảng 33.000 tỷ để tăng tiếp khi thanh khoản phục hồi.", [S_VPX, S_ELI]),
   ("Quý 4 có thể bứt phá", "Vietcap dự báo lợi nhuận trước thuế 2026 khoảng 6.280 tỷ, nghĩa là quý 4 cần khoảng 2.760 tỷ; BSC chọn VPX là cổ phiếu cho quý 4. Nếu thị trường hồi, danh mục cổ phiếu vừa lỗ đánh giá lại sẽ hoàn nhập.", [S_ELI]),
   ("Định giá trong vùng hợp lý", "P/B 1,12 lần, nằm trong vùng 1,0–1,4 lần mà TCBS ưu tiên với cổ phiếu chứng khoán, thấp hơn nhiều so với TCX (1,89) dù cùng mô hình có ngân hàng mẹ.", [S_ELI]),
  ],
  risks=[
   ("Tự doanh biến động lớn", "Cổ phiếu niêm yết trong danh mục khoảng 5.294 tỷ (14,6% vốn chủ); quý 3 lỗ đánh giá lại khoảng 1.390 tỷ khiến lợi nhuận giảm 65%."),
   ("Trái phiếu chưa niêm yết tăng mạnh", "Trái phiếu trong danh mục FVTPL hơn 16.540 tỷ, chủ yếu chưa niêm yết, tăng từ 12.946 tỷ đầu năm; rủi ro tín dụng và khó bán khi cần."),
   ("Mất thị phần, pha loãng", "Thị phần môi giới HOSE giảm từ 3,57% xuống 2,81%; công ty có kế hoạch phát hành thêm hơn 800 triệu cổ phiếu."),
  ], top=top('VPX'))

PCK['MBS'] = dict(base("CTCP Chứng khoán MB", "HNX", "MBS.dc.html", "mbs.html", peers('MBS')),
  biz="Công ty chứng khoán thuộc MB Bank (Ngân hàng Quân đội). Danh mục tự doanh chủ yếu là giấy tờ có giá và trái phiếu, gần như không nắm cổ phiếu.",
  seg=[('Tự doanh',56),('Cho vay margin',34),('Môi giới',9),('IB và khác',1)], seg_note="Doanh thu hoạt động Q3/2026 · tự doanh chủ yếu mua bán giấy tờ có giá",
  pos="Thị phần môi giới HOSE <b>4,84%</b>, xếp thứ sáu (quý 2: 5,07%); dư nợ margin <b>16,7 nghìn tỷ</b>, bằng 1,48 lần vốn chủ. Lợi thế từ ngân hàng mẹ: tệp khách hàng MB lớn. Mặt trái: phụ thuộc chính sách của mẹ.",
  tags=[('g','Tăng ổn định'),('m','Quý 3 giảm nhẹ'),('m','Đạt 62% kế hoạch')],
  kq="Lũy kế 9 tháng 2026 lợi nhuận trước thuế <b>1.140 tỷ đồng (+10,7%)</b>, lợi nhuận sau thuế <b>908 tỷ (+10,3%)</b> so với cùng kỳ. Lãi quý 3 giảm nhẹ <b>5%</b>, ít nhất nhóm, sau khi quý 2 tăng 36%. Đạt <b>62% kế hoạch năm</b>.",
  kq_note="Quý 3 doanh thu hoạt động cao nhất từ trước tới nay (1.453 tỷ) nhưng môi giới giảm mạnh; danh mục giấy tờ có giá gần như không mất giá (lãi chưa thực hiện cả quý chỉ 2 tỷ).",
  thesis=[
   ("Lợi nhuận ổn định nhất nhóm", "Danh mục tự doanh gần như toàn giấy tờ có giá nên khi thị trường giảm quý 3, lợi nhuận chỉ giảm 5% trong khi SSI giảm 24%, VND và VPX giảm 65%.", [S_ELI]),
   ("Biên cho vay dày, hưởng lợi khi lãi suất giảm", "Chênh lệch giữa lãi cho vay và chi phí vốn khoảng 4,7 điểm %; lãi suất giảm 0,5 điểm % giúp lợi nhuận trước thuế năm tăng khoảng 6%.", [S_ELI]),
   ("Định giá thấp", "P/E 9,5 lần, thấp thứ hai nhóm sau VND, với ROE 12,3%; P/B 1,32 lần trong vùng 1,0–1,4 lần TCBS ưu tiên. TCBS dự báo lợi nhuận sau thuế 2026 khoảng 1.277 tỷ.", [S_ELI]),
  ],
  risks=[
   ("Dư địa margin hẹp", "Dư nợ margin đã bằng 1,48 lần vốn chủ, chỉ còn khoảng 5.800 tỷ trước trần; muốn tăng cho vay phải tăng vốn."),
   ("Môi giới giảm mạnh", "Doanh thu môi giới quý 3 giảm khoảng 64%; thị phần HOSE giảm từ 5,07% xuống 4,84%."),
   ("Chưa có định giá mới từ CTCK", "Không tìm thấy báo cáo có giá mục tiêu cho MBS trong 3 tháng; thông tin chủ yếu từ BCTC và tổng hợp ngành."),
  ], top=top('MBS'))

PCK['BSI'] = dict(base("CTCP Chứng khoán BIDV (BSC)", "HOSE", "BSI.dc.html", "bsi.html", peers('BSI')),
  unit="tỷ", scale=1e9, fmt0=True,
  biz="Công ty chứng khoán thuộc BIDV, có đối tác chiến lược Hana Securities (Hàn Quốc). Khách hàng giao dịch được qua ứng dụng BIDV SmartBanking; mảng tư vấn, bảo lãnh phát hành đang tăng nhanh.",
  seg=[('Tự doanh',37),('Cho vay margin',33),('IB và khác',23),('Môi giới',7)], seg_note="Doanh thu hoạt động Q3/2026",
  pos="Quy mô nhỏ nhất nhóm: vốn chủ <b>5,9 nghìn tỷ</b>, thị phần môi giới ngoài top 10 HOSE. Dư nợ margin <b>10,3 nghìn tỷ</b> đã bằng 1,77 lần vốn chủ, sát trần 2 lần. Lợi thế từ ngân hàng mẹ: tệp khách hàng BIDV. Mặt trái: phụ thuộc chính sách của mẹ.",
  tags=[('b','Giảm'),('b','Quý 3 giảm'),('m','Đạt 67% kế hoạch')],
  kq="Lũy kế 9 tháng 2026 lợi nhuận trước thuế <b>469 tỷ đồng (−5,4%)</b>, lợi nhuận sau thuế <b>377 tỷ (−5,4%)</b> so với cùng kỳ dù doanh thu tăng 39%. Lãi quý 3 giảm <b>24%</b> sau khi quý 2 tăng 21%. Đạt <b>67% kế hoạch lợi nhuận trước thuế năm</b> (700 tỷ).",
  kq_note="Doanh thu tăng nhưng chi phí lãi vay tăng hơn gấp đôi, môi giới và tự doanh kém tích cực, nên lợi nhuận giảm.",
  thesis=[
   ("Ngân hàng đầu tư bứt phá", "Quý 3 bảo lãnh phát hành mang về 135 tỷ (cùng kỳ gần như bằng 0) và tư vấn 49 tỷ, chiếm 22,5% doanh thu. Có BIDV làm kênh khách hàng doanh nghiệp, mảng này có thể tiếp tục tăng khi doanh nghiệp đẩy mạnh huy động vốn.", [S_BSI]),
   ("Tăng vốn sẽ mở dư địa margin", "BSC đặt mục tiêu nhân đôi vốn trong 2026–2027. Khi có vốn mới, dư nợ margin (đang sát trần) có thể tăng tiếp; thu từ cho vay quý 3 đã tăng 39%.", [S_BSI2, S_BSI]),
  ],
  risks=[
   ("Sát trần margin", "Dư nợ margin bằng 1,77 lần vốn chủ, gần trần 2 lần; chưa tăng vốn thì gần như không tăng được cho vay, và tăng vốn sẽ pha loãng cổ đông hiện hữu."),
   ("Chi phí vốn bào mòn lợi nhuận", "Chi phí lãi vay quý 3 tăng hơn gấp đôi, lợi nhuận quý 3 giảm 24% dù doanh thu tăng 19%."),
   ("Định giá không rẻ so với lợi nhuận", "P/E 14,6 lần, cao trong nhóm, trong khi lợi nhuận 9 tháng đi lùi; chưa có báo cáo giá mục tiêu mới từ CTCK."),
  ], top=top('BSI'))
