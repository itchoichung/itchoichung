"""Khối "Định giá của các CTCK" cho trang hồ sơ mã (thêm 01/12/2026).

Chèn sau khối 3 (Luận điểm), đánh số lại: 4 Định giá · 5 Rủi ro · 6 So sánh ngành · 7 Mã cùng ngành.
Nguồn danh sách báo cáo: 24HMoney (tiêu đề báo cáo có khuyến nghị và giá mục tiêu) + báo cáo CTCK đã đọc.
Cửa sổ: báo cáo phát hành từ 01/09/2026, mỗi CTCK lấy báo cáo mới nhất.
"""
import re, statistics, html

DATE = "30/11/2026"
POS = {"LỰA CHỌN HÀNG ĐẦU", "MUA", "KHẢ QUAN", "TĂNG TỶ TRỌNG", "TÍCH CỰC", "MUA MẠNH", "OUTPERFORM"}
NEG = {"BÁN", "KÉM KHẢ QUAN", "GIẢM TỶ TRỌNG"}

def L(sym): return f"https://24hmoney.vn/stock/{sym.lower()}"
def B(sym): return f"https://24hmoney.vn/bao-cao-phan-tich?k={sym}"

# rows: (CTCK, ngày, khuyến nghị, giá mục tiêu, ghi chú)   cons: đồng thuận WiData 90 ngày (số CTCK, số Mua, GMT trung vị)
VAL = {
 'HPG': dict(price=20050, src=L('HPG'), rows=[("ACBS","10/11","MUA",30400,""),("BETA","30/10","MUA",31700,"")]),
 'VCB': dict(price=49700, src=L('VCB'), rows=[("Yuanta","04/11","MUA",71015,""),("DSC","26/09","MUA",75000,""),("VDSC","22/09","TÍCH LŨY",69000,"")]),
 'KDH': dict(price=14000, src=L('KDH'), cons=(12,8,21800),
   rows=[("ACBS","13/11","MUA",19000,""),("Agriseco","13/11","TĂNG TỶ TRỌNG",18000,""),("Mirae Asset","03/11","MUA",26500,""),("VDSC","13/10","MUA",28300,""),("BSC","02/10","MUA",18400,"")],
   note="Giá mục tiêu phân tán mạnh (18.000–28.300), các CTCK khác nhau đáng kể về giá trị quỹ đất và thời điểm bàn giao."),
 'MWG': dict(price=69700, src=L('MWG'), cons=(13,10,104250),
   rows=[("ABS","13/11","KHẢ QUAN",81400,""),("VNDIRECT","05/11","KHẢ QUAN",125700,""),("Mirae Asset","29/10","MUA",100000,"")]),
 'FPT': dict(price=46300, src=L('FPT'), cons=(19,11,71000),
   rows=[("ACBS","13/11","MUA",75700,""),("NHSV","09/10","MUA",77777,""),("KBSV","21/09","MUA",86000,"")]),
 'FRT': dict(price=148000, src=L('FRT'), cons=(12,8,170750),
   rows=[("VikkiBank Securities","30/09","THEO DÕI",157000,""),("Vietcap","23/09","MUA",181400,"")]),
 'GAS': dict(price=71600, src=L('GAS'), cons=(12,6,94250),
   rows=[("Agriseco","13/11","TĂNG TỶ TRỌNG",83000,""),("ACBS","13/11","MUA",99800,""),("VPBankS","13/10","MUA",97200,"")]),
 'KBC': dict(price=26150, src=L('KBC'), cons=(14,9,34018),
   rows=[("Vietcap","29/10","KHẢ QUAN",31400,""),("BSC","22/10","MUA",34000,"")]),
 'VNM': dict(price=54000, src=L('VNM'), cons=(14,12,71500),
   rows=[("BSC","27/11","MUA",62000,""),("ACBS","25/11","MUA",74700,""),("Vietcap","18/11","MUA",72500,""),("VCBS","17/11","MUA",60500,"")]),
 'VJC': dict(price=135000, src=L('VJC'), cons=(3,0,136200), rows=[],
   note="Không tìm thấy báo cáo công khai có giá mục tiêu mới từ tháng 9/2026; báo cáo gần nhất có giá mục tiêu là FPTS (13/04/2026, Theo dõi)."),
 'VHM': dict(price=58200, src=B('VHM'),
   rows=[("DSC","10/10","MUA",114400,""),("Shinhan","07/09","MUA",99800,"")],
   note="Ít báo cáo mới có giá mục tiêu; mức của DSC cao hơn hẳn các CTCK khác, nên xem cùng báo cáo gốc."),
 'VIC': dict(price=230000, src=L('VIC'), rows=[],
   note="Không có báo cáo công khai nào nêu giá mục tiêu mới từ tháng 9/2026. Gần nhất: Vietcap khuyến nghị Bán (30/03/2026), SSI khuyến nghị phân bổ thấp hơn tỷ trọng chỉ số (15/05/2026)."),
 'HSG': dict(price=10050, src=L('HSG'),
   rows=[("Vietcap","17/11","PHÙ HỢP THỊ TRƯỜNG",11100,""),("MBS","06/11","KHẢ QUAN",14250,""),("VDSC","09/2026","MUA",16200,"")]),
 'CTG': dict(price=29950, src=B('CTG'), wd="7/13 CTCK khuyến nghị Mua trong 90 ngày (WiData)",
   rows=[("ACBS","04/11","MUA",50200,""),("Mirae Asset","03/11","MUA",41500,""),("VPBankS","16/10","MUA",39600,""),("VDSC","17/09","MUA",45000,"")]),
 'TCB': dict(price=20350, src=L('TCB'), wd="14/20 CTCK khuyến nghị Mua trong 90 ngày (WiData)",
   rows=[("DSC","18/11","MUA",27700,""),("ABS","13/11","KHẢ QUAN",23700,""),("VikkiBank Securities","27/10","THEO DÕI",25000,"*"),("KIS","23/10","MUA",28867,"*"),("ACBS","23/10","KHẢ QUAN",25533,"*")],
   note="* Báo cáo phát hành trước ngày chia cổ tức cổ phiếu 50% (29/10/2026); giá mục tiêu đã chia cho 1,5 để so được với giá hiện tại (bản gốc: 37.500 / 43.300 / 38.300)."),
 'MBB': dict(price=18300, src=L('MBB'), wd="9/12 CTCK khuyến nghị Mua trong 90 ngày (WiData)",
   rows=[("ACBS","19/11","MUA",24700,""),("DSC","18/11","MUA",26300,""),("Yuanta","04/11","MUA",23910,""),("TPS","09/10","MUA",23000,""),("Mirae Asset","01/10","MUA",28200,"")]),
 'ACB': dict(price=19600, src=B('ACB'),
   rows=[("Yuanta","04/11","MUA",26800,""),("VPBankS","09/10","MUA",25500,""),("VDSC","15/09","MUA",27000,""),("KBSV","08/09","MUA",26300,"")]),
 # Nhóm chứng khoán: VDSC báo cáo ngành 11/2026 (giá 11/11); HSC, VCBS qua Elibook 25/10/2026
 'SSI': dict(price=19100, src="https://finance.vietstock.vn/downloadedoc/23087",
   rows=[("VDSC","11/2026","LỰA CHỌN HÀNG ĐẦU",27000,""),("HSC","23/10","MUA",24700,""),("VCBS","09/2026","—",22900,"")],
   note="HSC và VCBS dẫn lại qua bài tổng hợp của Elibook (25/10/2026); VCBS không nêu khuyến nghị trong bài."),
 'TCX': dict(price=26950, src="https://finance.vietstock.vn/downloadedoc/23087",
   rows=[("VDSC","11/2026","LỰA CHỌN HÀNG ĐẦU",32700,""),("HSC","21/10","MUA",41667,"")],
   note="TCX là công ty con của Techcombank; HSC dẫn lại qua Elibook (25/10/2026). Báo cáo trước đợt phát hành cổ phiếu thưởng (giá 46.800–71.000) không còn so sánh được nên không đưa vào."),
 'VCI': dict(price=18600, src="https://finance.vietstock.vn/downloadedoc/23087",
   rows=[("VDSC","11/2026","LỰA CHỌN HÀNG ĐẦU",25000,""),("VCBS","09/2026","—",21500,"")],
   note="VCBS dẫn lại qua Elibook (25/10/2026), không nêu khuyến nghị."),
 'VND': dict(price=13600, src="https://24hmoney.vn/stock/vnd", rows=[],
   note="Chưa tìm thấy báo cáo công khai có giá mục tiêu mới cho VND từ tháng 9/2026; HSC chỉ nêu dự báo lợi nhuận, không nêu giá mục tiêu trong bài dẫn lại."),
 'VPX': dict(price=15000, src="https://24hmoney.vn/stock/vpx", rows=[],
   note="Chưa có báo cáo giá mục tiêu mới của CTCK cho VPX; Vietcap (20/10) chỉ đưa dự báo lợi nhuận trước thuế 2026 khoảng 6.280 tỷ, BSC chọn VPX cho quý 4."),
 'MBS': dict(price=14800, src="https://24hmoney.vn/stock/mbs", rows=[],
   note="Chưa có báo cáo giá mục tiêu mới của CTCK cho MBS; TCBS chỉ đưa dự báo lợi nhuận sau thuế 2026 khoảng 1.277 tỷ."),
 'BSI': dict(price=25500, src="https://24hmoney.vn/stock/bsi", rows=[],
   note="Chưa có báo cáo giá mục tiêu mới của CTCK cho BSI từ tháng 9/2026.")
}

def f0(x): return f"{x:,.0f}".replace(",", ".")
def pct(x): return ("+" if x >= 0 else "−") + f"{abs(x)*100:.0f}%"

def block(T):
    v = VAL[T]; p = v['price']; rows = v['rows']
    tg = [r[3] for r in rows]
    parts = []
    # tóm tắt
    if tg:
        med = statistics.median(tg); lo, hi = min(tg), max(tg)
        npos = sum(1 for r in rows if r[2] in POS); nneg = sum(1 for r in rows if r[2] in NEG)
        up = med / p - 1
        tone = '#0B7A35' if up > 0 else '#A50F15'
        stats = [
          ("Giá ngày " + DATE[:5], f0(p) + " đ", "#111111"),
          ("Giá mục tiêu trung vị", f0(med) + " đ", "#D71920"),
          ("So với giá hiện tại", pct(up), tone),
          ("Thấp nhất – cao nhất", f0(lo) + " – " + f0(hi), "#111111"),
          ("Khuyến nghị Mua/Khả quan", f"{npos}/{len(rows)} CTCK", "#111111"),
        ]
        st = ''.join(f'<div style="display: flex; flex-direction: column; gap: 2px; min-width: 120px"><span class="sub">{a}</span><span style="font-size: 20px; font-weight: 700; color: {c}">{b}</span></div>' for a, b, c in stats)
        parts.append(f'<div style="display: flex; flex-wrap: wrap; gap: 28px">{st}</div>')
        tr = ''.join(f'<tr><td>{html.escape(r[0])}</td><td>{r[1]}</td><td style="text-align: left">{r[2].capitalize()}</td><td>{f0(r[3])}{(" " + r[4]) if r[4] else ""}</td><td class="{"g" if r[3] > p else "b"}">{pct(r[3]/p-1)}</td></tr>' for r in rows)
        parts.append(f'''<div style="overflow-x: auto"><table class="tbl" style="min-width: 560px">
<thead><tr><th>CTCK</th><th>Ngày</th><th style="text-align: left">Khuyến nghị</th><th>Giá mục tiêu (đ)</th><th>So với giá {DATE[:5]}</th></tr></thead>
<tbody>{tr}</tbody></table></div>''')
    else:
        parts.append(f'<div style="background: #F7F7F7; border-radius: 10px; padding: 16px; font-size: 15px; line-height: 1.6">Chưa có giá mục tiêu mới từ các CTCK để tổng hợp. Giá ngày {DATE[:5]}: <b>{f0(p)} đ</b>.</div>')
    extra = []
    if v.get('cons'):
        n, nb, m = v['cons']
        extra.append(f"Đồng thuận 90 ngày theo WiData: {n} CTCK có báo cáo, {nb} khuyến nghị Mua, giá mục tiêu trung vị {f0(m)} đ ({pct(m/p-1)} so với giá hiện tại).")
    if v.get('wd'): extra.append(v['wd'] + ".")
    if v.get('note'): extra.append(v['note'])
    for e in extra:
        parts.append(f'<p style="margin: 0; font-size: 14px; line-height: 1.55; color: #333333">{html.escape(e)}</p>')
    parts.append(f'<p class="src" style="margin: 0">Giá mục tiêu do từng CTCK công bố tại ngày phát hành, thường cho 12 tháng tới; mỗi CTCK lấy báo cáo mới nhất từ 01/09/2026. Đây là đánh giá của CTCK, không phải khuyến nghị của itchoichung. <a href="{v["src"]}" target="_blank" rel="noopener">Danh sách báo cáo ↗</a></p>')
    body = '\n'.join(parts)
    return f'''
<section class="card" data-block="dinh-gia-ctck" style="display: flex; flex-direction: column; gap: 16px">
<p class="sub" style="font-weight: 600; letter-spacing: 0.5px; color: #D71920">5 · ĐỊNH GIÁ CỦA CÁC CTCK</p>
{body}
</section>
'''

def apply(T, s):
    """Chèn/thay khối định giá (khối 5, sau Rủi ro), đặt lại tên và số các khối 3–7."""
    if T not in VAL: return s
    s = re.sub(r'\n<section class="card" data-block="dinh-gia-ctck".*?</section>\n', '\n', s, flags=re.S)
    s = re.sub(r'\d · LUẬN ĐIỂM ĐẦU TƯ( THEO CÁC CTCK)?<', '3 · LUẬN ĐIỂM ĐẦU TƯ<', s)
    s = re.sub(r'\d · RỦI RO( CÁC CTCK NÊU)?<', '4 · RỦI RO<', s)
    s = re.sub(r'\d · SO SÁNH VỚI NGÀNH', '6 · SO SÁNH VỚI NGÀNH', s)
    s = re.sub(r'\d · MÃ CÙNG NGÀNH', '7 · MÃ CÙNG NGÀNH', s)
    i = s.index('6 · SO SÁNH VỚI NGÀNH'); j = s.rindex('<section', 0, i)
    s = s[:j] + block(T).lstrip('\n') + '\n' + s[j:]
    return s

if __name__ == '__main__':
    import sys
    m = {'HPG': 'Main'}
    for T in sys.argv[1:] or VAL:
        fn = f"/home/claude/canvas/{m.get(T, T)}.dc.html"
        s = open(fn, encoding='utf-8').read(); s = apply(T, s)
        open(fn, 'w', encoding='utf-8').write(s); print(T, s.count('dinh-gia-ctck'))
