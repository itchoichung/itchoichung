"""Sinh canvas/NganhChungKhoan.dc.html từ data/ck.py (bảng 8 cột nhóm chứng khoán)."""
import sys, statistics
sys.path.insert(0, '/home/claude/build/data')
from ck import MXCK, CK_CTX, CK_CYCLE
C = '/home/claude/canvas'
def vn(x, d=1): return (('−' if x < 0 else '') + f"{abs(x):,.{d}f}").replace(',', '§').replace('.', ',').replace('§', '.')
ORDER = ['TCX','SSI','VPX','VCI','VND','MBS','BSI']   # theo vốn hóa
COLS = [("LNST 9T tăng", lambda d: d['g']*100, lambda v: ('+' if v >= 0 else '') + vn(v) + '%', True),
        ("ROE", lambda d: d['roe']*100, lambda v: vn(v) + '%', True),
        ("P/B", lambda d: d['pb'], lambda v: vn(v, 2), False),
        ("P/E", lambda d: d['pe'], lambda v: vn(v), False),
        ("Thị phần HOSE", lambda d: d['ms'], lambda v: vn(v, 2) + '%', True),
        ("Vốn chủ (nghìn tỷ)", lambda d: d['eq'], lambda v: vn(v), True),
        ("Margin / vốn chủ", lambda d: d['mg'], lambda v: vn(v, 2), False),
        ("Cổ phiếu tự doanh / vốn chủ", lambda d: d['cp'], lambda v: vn(v) + '%', False)]
TREND = {'SSI': '↘', 'TCX': '↗', 'VCI': '↗', 'MBS': '↘', 'VND': '↘', 'VPX': '↘'}
best = {}
for n, get, _, hi in COLS:
    vals = [(get(MXCK[s]), s) for s in ORDER if get(MXCK[s]) is not None]
    bv = (max if hi else min)(vals)[0]; best[n] = {x for v, x in vals if v == bv}
def cell(s, n, get, fm):
    v = get(MXCK[s])
    if v is None: txt = 'ngoài top 10' if n == 'Thị phần HOSE' else '—'
    else: txt = fm(v) + (f' <span style="color: #888888">{TREND[s]}</span>' if n == 'Thị phần HOSE' and s in TREND else '')
    return f'<td class="best">{txt}</td>' if s in best[n] and v is not None else f'<td>{txt}</td>'
rows = ''
for s in ORDER:
    rows += f'<tr><td><b>{s}</b></td>' + ''.join(cell(s, n, g, f) for n, g, f, _ in COLS) + f'<td><a href="{s}.dc.html">Xem →</a></td></tr>\n'
med = ''
for n, get, fm, _ in COLS:
    vs = [get(MXCK[s]) for s in ORDER if get(MXCK[s]) is not None]
    med += f'<td style="color: #555555">{fm(statistics.median(vs))}</td>'
rows += f'<tr style="background: #F7F7F7"><td style="color: #555555">Trung vị 7 CTCK</td>{med}<td></td></tr>\n'
th = ''.join(f'<th>{n}</th>' for n, *_ in COLS)

s = open(f'{C}/NganhNganHang.dc.html', encoding='utf-8').read()
head = s[:s.index('<header')].replace('Ngành Ngân hàng</title>', 'Ngành Chứng khoán</title>')
tail = s[s.index('<footer'):].replace('Số liệu: WiData.', 'Số liệu: SSI iBoard, BCTC quý 3/2026, HOSE.')
ct, c1, c2 = CK_CYCLE
body = f'''<header style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 12px; padding-bottom: 8px; border-bottom: 1px solid #E5E5E5">
<div style="display: flex; flex-direction: column; gap: 6px">
<a href="Nganh.dc.html" class="sub">← Tất cả ngành</a>
<h1 style="margin: 0; font-size: 34px; font-weight: 700; letter-spacing: -0.5px">Ngành Chứng khoán</h1>
</div>
<div style="display: flex; gap: 8px; flex-wrap: wrap">
<span class="tag" style="background: #555555; color: #FFFFFF">Bối cảnh: {CK_CTX[0]}</span>
<span class="tag" style="background: #F4F4F4; color: #333333">Cập nhật 01/12/2026</span>
</div>
</header>

<p style="margin: 0; font-size: 16px; line-height: 1.6; color: #222222; max-width: 860px">Quý 3/2026 thanh khoản giảm hơn một nửa, lợi nhuận toàn ngành giảm gần 48%; chỉ công ty sống bằng cho vay và ngân hàng đầu tư như TCX còn tăng lãi. Bù lại, P/E ngành về mức thấp nhất từ cuối 2022, nâng hạng FTSE và chỉ đạo giảm lãi suất là lực đỡ, nên ngành được xếp <b>{CK_CTX[0]}</b>.</p>

<section class="card" style="display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px">
<p class="sub" style="font-weight: 700; letter-spacing: 0.5px">BẢNG SO SÁNH CÁC CÔNG TY CHỨNG KHOÁN</p>
<p class="sub">Ô xanh: tốt nhất nhóm ở chỉ tiêu đó · xếp theo vốn hóa</p>
</div>
<div style="overflow-x: auto">
<table class="tbl">
<thead><tr><th>Mã</th>{th}<th>Trang mã</th></tr></thead>
<tbody>
{rows}</tbody>
</table>
</div>
<p class="sub">Có ngân hàng mẹ: TCX (Techcombank), VPX (VPBank), MBS (MB), BSI (BIDV). Không có: SSI, VCI, VND. ↗ ↘: thị phần tăng/giảm so với quý trước hoặc đầu năm. BSI ngoài top 10 HOSE. Cổ phiếu tự doanh của VND chưa tách được; BSI là số 30/6. LNST 9 tháng 2026 so cùng kỳ; vốn chủ, margin (cho vay ký quỹ + ứng trước) tại 30/9/2026; ROE, P/E, P/B ngày 01/12/2026 · Nguồn: SSI iBoard, HOSE, thuyết minh BCTC qua báo chí.</p>
</section>

<section class="card" style="display: flex; flex-direction: column; gap: 12px">
<p class="sub" style="font-weight: 700; letter-spacing: 0.5px">ĐỌC BẢNG THẾ NÀO</p>
<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px 24px; font-size: 14px; line-height: 1.55">
<p style="margin: 0"><b>P/B</b> — giá so với giá trị sổ sách. Với công ty chứng khoán, P/B quan trọng hơn P/E vì lợi nhuận lên xuống mạnh theo thị trường.</p>
<p style="margin: 0"><b>Thị phần HOSE</b> — phần giá trị giao dịch môi giới công ty nắm trên sàn HOSE. Thị phần tăng là dấu hiệu thu hút được khách.</p>
<p style="margin: 0"><b>Margin / vốn chủ</b> — dư nợ cho vay ký quỹ so với vốn chủ. Luật cho tối đa 2 lần; gần 2 là hết dư địa cho vay, phải tăng vốn.</p>
<p style="margin: 0"><b>Cổ phiếu tự doanh / vốn chủ</b> — phần vốn công ty tự bỏ vào cổ phiếu. Càng cao, lợi nhuận và vốn chủ càng lên xuống theo thị trường. Trái phiếu, chứng chỉ tiền gửi không tính vào đây vì thu nhập gần như cố định.</p>
<p style="margin: 0"><b>Vốn chủ</b> — quy mô vốn, quyết định công ty được cho vay margin bao nhiêu và chịu được bao nhiêu rủi ro.</p>
<p style="margin: 0"><b>Ngân hàng mẹ</b> — lợi thế: vốn rẻ, hạn mức vay từ mẹ, khách hàng chung. Mặt trái: phụ thuộc chính sách của mẹ và giao dịch với bên liên quan.</p>
</div>
</section>

<section style="border: 1px solid #E5E5E5; background: #F7F7F7; border-radius: 12px; padding: 20px 24px; display: flex; flex-direction: column; gap: 8px">
<p style="margin: 0; font-size: 16px; font-weight: 700; color: #D71920">{ct}</p>
<p style="margin: 0; font-size: 14px; line-height: 1.6">{c1}</p>
<p style="margin: 0; font-size: 14px; line-height: 1.6">{c2.replace("Nguồn: VDSC 11/2026.", 'Nguồn: <a href="https://finance.vietstock.vn/downloadedoc/23087">VDSC, báo cáo ngành 11/2026</a>.')}</p>
</section>

<section class="card" style="display: flex; flex-direction: column; gap: 10px">
<div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px">
<p class="sub" style="font-weight: 700; letter-spacing: 0.5px">CHÍNH SÁCH VĨ MÔ ĐANG TÁC ĐỘNG LÊN NGÀNH</p>
<a href="ViMo.dc.html" style="font-size: 14px; font-weight: 600">Trang Vĩ mô →</a>
</div>
<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 8px 24px; font-size: 14px; line-height: 1.5">
<p style="margin: 0"><span class="dn">▼</span> Fed tăng lãi suất — vốn ngoại rút, chi phí vốn USD tăng</p>
<p style="margin: 0"><span class="dn">▼</span> Mỹ đề xuất thuế 35% — tâm lý thị trường xấu đi</p>
<p style="margin: 0"><span class="dn">▼</span> Thanh khoản căng — margin đắt, tiền rút khỏi chứng khoán</p>
<p style="margin: 0"><span class="up">▲</span> Chỉ đạo giảm lãi suất — chi phí vốn cho vay margin giảm</p>
<p style="margin: 0"><span class="up">▲</span> Nâng hạng FTSE — dòng vốn ngoại vào cổ phiếu lớn</p>
<p style="margin: 0"><span class="up">▲</span> Moody's nâng hạng Ba1 — vốn quốc tế rẻ hơn</p>
<p style="margin: 0"><span class="up">▲</span> Huy động 5,4 triệu tỷ qua thị trường — mảng tư vấn, bảo lãnh phát hành</p>
</div>
</section>

'''
html = head + body + tail.replace('Số liệu: SSI iBoard', 'Số liệu: SSI iBoard')
open(f'{C}/NganhChungKhoan.dc.html', 'w', encoding='utf-8').write(html)
print('ok', {k: v for k, v in best.items()})
