"""Sinh canvas/Nganh.dc.html (trang tổng hợp các ngành) và build/nganhchart.html (khối sức mạnh ngành cho web)."""
import json, html
C = '/home/claude/canvas'; DATA = '/home/claude/itchoichung/assets/data/nganh.json'
DATE = '01/12/2026'

# (tên, mã chỉ số ICB của fdata, nhãn bối cảnh, lớp nhãn, 1 câu, các mã đã có trang, trang ngành)
S = [
 ("Ngân hàng", "8355", "Trung tính", "mid", "Lợi nhuận tăng hai chữ số, định giá thấp; chi phí vốn cao, NIM dự báo thu hẹp.", ["VCB","CTG","TCB","MBB","ACB"], "NganhNganHang.dc.html"),
 ("Bất động sản", "BDS", "Trung tính", "mid", "Hưởng lợi khi lãi suất giảm; chịu áp lực từ Fed và kiểm soát tín dụng.", ["VHM","VIC","KDH"], "NganhBatDongSan.dc.html"),
 ("Thép, vật liệu", "1757", "Thuận lợi", "pos", "Đầu tư công kéo nhu cầu, thuế chống bán phá giá bảo vệ HRC nội địa.", ["HPG","HSG"], None),
 ("Chứng khoán", "8700", "Trung tính", "mid", "Thanh khoản và lợi nhuận quý 3 giảm mạnh; định giá thấp, nâng hạng FTSE và giảm lãi suất là lực đỡ.", ["SSI","TCX","VPX","VCI","VND","MBS","BSI"], "NganhChungKhoan.dc.html"),
 ("BĐS khu công nghiệp", None, "Chưa đánh giá", "mid", "Hưởng lợi từ đầu tư công và Moody's nâng hạng; bất lợi nếu Mỹ áp thuế 35%.", ["KBC"], None),
 ("Bán lẻ", "5370", "Chưa đánh giá", "mid", "Có lợi khi giá xăng và lãi suất giảm, sức mua cải thiện.", ["MWG","FRT"], None),
 ("Công nghệ", "9530", "Chưa đánh giá", "mid", "Ít chịu tác động trực tiếp từ các chính sách vĩ mô đang theo dõi.", ["FPT"], None),
 ("Dầu khí", "0500", "Chưa đánh giá", "mid", "Biến động theo giá dầu, khí thế giới.", ["GAS"], None),
 ("Thực phẩm", "3577", "Chưa đánh giá", "mid", "Có lợi khi giá xăng và lãi suất giảm (nhóm tiêu dùng).", ["VNM"], None),
 ("Hàng không", "5751", "Chưa đánh giá", "mid", "Bất lợi khi Fed tăng lãi suất và tỷ giá tăng; có lợi khi giá xăng giảm.", ["VJC"], None),
 ("Bảo hiểm", "8500", "Chưa đánh giá", "mid", "Chưa có trang mã.", [], None),
 ("Điện", "7535", "Chưa đánh giá", "mid", "Chưa có trang mã.", [], None),
 ("Cảng biển, logistics", "2777", "Chưa đánh giá", "mid", "Bất lợi nếu Mỹ áp thuế 35% làm giảm hàng xuất khẩu.", [], None),
 ("Phân bón, hóa chất", "1353", "Chưa đánh giá", "mid", "Chưa có trang mã.", [], None),
 ("Nông nghiệp (cao su, chăn nuôi)", "3573", "Chưa đánh giá", "mid", "Chưa có trang mã.", [], None),
 ("Dệt may, xuất khẩu", "3763", "Chưa đánh giá", "mid", "Bất lợi nếu Mỹ áp thuế 35%; có lợi khi tỷ giá tăng.", [], None),
]
PAGEFILE = {"HPG": "Main"}

d = json.load(open(DATA, encoding='utf-8'))
def chg(code, n):
    r = d['series'][code]; return (r[-1][1] / r[-1 - n][1] - 1) * 100
def f1(x): return (('+' if x >= 0 else '−') + f"{abs(x):.1f}").replace('.', ',') + '%'

# ---------- khối sức mạnh (bản tĩnh cho canvas: 3 tháng) ----------
rank = sorted([(chg(c, 63), n) for n, c, *_ in S if c] + [(chg('VNINDEX', 63), 'VN-Index')], reverse=True)
mx = max(abs(x) for x, _ in rank) or 1
bars = ''
for x, n in rank:
    w = abs(x) / mx * 50; col = '#0B7A35' if x >= 0 else '#D71920'; left = 50 if x >= 0 else 50 - w
    vn = n == 'VN-Index'
    bars += (f'<div style="display: grid; grid-template-columns: 200px 1fr 64px; align-items: center; gap: 10px; font-size: 14px{"; font-weight: 700" if vn else ""}">'
             f'<span>{html.escape(n)}</span><span style="position: relative; height: 14px; background: #F4F4F4; border-radius: 3px">'
             f'<span style="position: absolute; left: 50%; top: -3px; bottom: -3px; width: 1px; background: #BDBDBD"></span>'
             f'<span style="position: absolute; left: {left:.1f}%; width: {w:.1f}%; top: 2px; bottom: 2px; background: {"#111111" if vn else col}; border-radius: 2px"></span></span>'
             f'<span style="text-align: right; color: {col}; font-weight: 700">{f1(x)}</span></div>\n')
static_block = f'''<section class="card" data-block="suc-manh-nganh" style="display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px">
<p class="sub" style="font-weight: 700; letter-spacing: 0.5px">SỨC MẠNH CÁC NGÀNH · 3 THÁNG</p>
<p class="sub">Bản chụp ngày {d["asof"]} · trên web có biểu đồ tương tác, chọn 1T/3T/6T/1N</p>
</div>
<div style="display: flex; flex-direction: column; gap: 8px">
{bars}</div>
<p class="sub" style="font-size: 12px">% thay đổi chỉ số giá ngành (chuẩn ICB) · Bất động sản: chỉ số tự tính, chia đều cho VRE, NVL, KDH, DXG, PDR, NLG, DIG (không gồm VIC, VHM) · Nguồn: fdata</p>
</section>'''

# ---------- lưới bối cảnh ngành ----------
tiles = ''
for n, c, ctx, cls, line, syms, page in S:
    links = ', '.join(f'<a href="{PAGEFILE.get(s, s)}.dc.html">{s}</a>' for s in syms) or '<span style="color: #999999">chưa có trang mã</span>'
    hi = page is not None
    head = f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 8px"><b style="font-size: 17px">{html.escape(n)}</b><span class="tag {cls}">{ctx}</span></span>'
    strength = f'<span class="nganh-sm" data-icb="{c}" style="font-size: 13px; color: #555555; min-height: 18px"></span>' if c else '<span style="font-size: 13px; color: #999999; min-height: 18px">Chưa có chỉ số ngành riêng</span>'
    foot = f'<span style="font-size: 13px">Mã: {links}</span>'
    if hi:
        foot += f'<a href="{page}" style="font-size: 14px; font-weight: 700">Xem trang ngành →</a>'
    style = 'display: flex; flex-direction: column; gap: 8px' + ('; border-top: 4px solid #D71920' if hi else '')
    tiles += f'<div class="card" style="{style}">\n{head}\n<span style="font-size: 14px; color: #333333; line-height: 1.5">{html.escape(line)}</span>\n{strength}\n{foot}\n</div>\n'

home = open(f'{C}/Home.dc.html', encoding='utf-8').read()
head = home[:home.index('<x-dc>')]
import re as _re; head = _re.sub(r'<title>.*?</title>', '<title>itchoichung — Các ngành</title>', head)
nb = open(f'{C}/NganhNganHang.dc.html', encoding='utf-8').read()
helm = nb[nb.index('<x-dc>'):nb.index('<div style="max-width: 1120px; margin: 0 auto; padding: 28px 24px 48px')]
helm = helm.replace('href="NganhNganHang.dc.html" style="color: #111111">Ngành', 'href="Nganh.dc.html" style="color: #111111">Ngành')
helm = helm.replace('<style>', '<style>\n.pos{background:#E8F5EC;color:#08602A}.mid{background:#F4F4F4;color:#333333}.neg{background:#FDECEC;color:#A50F15}', 1)
tail = nb[nb.index('<footer'):]
body = f'''<div style="max-width: 1120px; margin: 0 auto; padding: 28px 24px 48px; display: flex; flex-direction: column; gap: 20px">

<header style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 12px; padding-bottom: 8px; border-bottom: 1px solid #E5E5E5">
<div style="display: flex; flex-direction: column; gap: 6px">
<a href="Home.dc.html" class="sub">← Trang chủ</a>
<h1 style="margin: 0; font-size: 34px; font-weight: 700; letter-spacing: -0.5px">Các ngành</h1>
</div>
<span class="tag" style="background: #F4F4F4; color: #333333">Cập nhật {DATE}</span>
</header>

<p style="margin: 0; font-size: 16px; line-height: 1.6; color: #222222; max-width: 860px">Ngành nào đang mạnh hơn thị trường, ngành nào yếu đi, và bối cảnh vĩ mô của từng ngành. Ô viền đỏ là ngành đã có trang phân tích riêng.</p>

{static_block}

<section style="display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px">
<h2 style="margin: 0; font-size: 22px">Bối cảnh các ngành</h2>
<a href="ViMo.dc.html" style="font-size: 14px; font-weight: 600">Chính sách vĩ mô tác động →</a>
</div>
<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 14px">
{tiles}</div>
<p class="sub" style="font-size: 12px">Nhãn bối cảnh: Thuận lợi / Trung tính / Bất lợi so với các ngành khác, theo trang Vĩ mô. "Chưa đánh giá": chưa phân tích đủ để gắn nhãn.</p>
</section>

'''
tail = tail.replace('Số liệu: WiData.', 'Chỉ số ngành: fdata.')
open(f'{C}/Nganh.dc.html', 'w', encoding='utf-8').write(head + helm + body + tail)

# ---------- cấu hình cho khối tương tác trên web ----------
cfg = [{"code": "VNINDEX", "name": "VN-Index"}] + [{"code": c, "name": n, "page": (page or '').replace('NganhNganHang.dc.html', 'nganh-ngan-hang.html').replace('NganhBatDongSan.dc.html', 'nganh-bat-dong-san.html').replace('NganhChungKhoan.dc.html', 'nganh-chung-khoan.html')} for n, c, *_, page in S if c]
open('/home/claude/build/nganh_cfg.json', 'w', encoding='utf-8').write(json.dumps(cfg, ensure_ascii=False))
print('ok', len(S), 'ngành;', len(rank), 'thanh')
