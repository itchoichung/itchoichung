"""Sinh artboard trang mã (.dc.html) theo mẫu chuẩn Main.dc.html (HPG) từ data/content.py."""
import sys, re, html
sys.path.insert(0, '/home/claude/build/data')
from metrics import M, PLAN, CONS
from quarters import Q
from content import PAGES, W
from dot2 import PAGES2, Q2, MX
PAGES.update(PAGES2); Q.update(Q2)
from ck import PCK, QCK, MXCK
PAGES.update(PCK); Q.update(QCK); MX.update(MXCK)

SRC = '/home/claude/canvas/Main.dc.html'
OUT = '/home/claude/canvas'
DATE = '01/12/2026'

def vn(x, d=1):
    s = f"{abs(x):,.{d}f}".replace(',', '§').replace('.', ',').replace('§', '.')
    return ('−' if x < 0 else '') + s

def D(sym):
    if sym in MX: return MX[sym]
    m = M[sym]
    return dict(roe=m[0], g=m[1], gm=m[2], nm=m[3], inv_days=365/m[5], borrow=m[6], cur=m[7], pe=m[8], pb=m[9])
def _g(k, mul=1):
    return lambda d: (None if d.get(k) is None else d[k]*mul)
COL = {  # tên cột -> (hàm lấy số từ dict, kiểu, cao hơn là tốt?)
 "LNST tăng": (_g('g',100), 'pct_s', True),
 "ROE": (_g('roe',100), 'pct', True),
 "P/E": (_g('pe'), 'x1', False),
 "P/B": (_g('pb'), 'x2', False),
 "Biên lãi gộp": (_g('gm',100), 'pct', True),
 "Biên lãi ròng": (_g('nm',100), 'pct', True),
 "Ngày tồn kho": (_g('inv_days'), 'int', False),
 "Vay / tổng TS": (_g('borrow',100), 'pct', False),
 "Thanh toán hiện hành": (_g('cur'), 'x2', True),
 "NIM": (_g('nim'), 'pct2', True),
 "CASA": (_g('casa'), 'pct', True),
 "Nợ xấu": (_g('npl'), 'pct2', False),
 "Bao phủ nợ xấu": (_g('cov'), 'int_pct', True),
 "CIR": (_g('cir'), 'pct', False),
 "Thị phần HOSE": (_g('ms'), 'pct2', True),
 "Vốn chủ (nghìn tỷ)": (_g('eq'), 'x1', True),
 "Margin / vốn chủ": (_g('mg'), 'x2', False),
 "Cổ phiếu tự doanh / vốn chủ": (_g('cp'), 'pct', False),
}
def f(v, k):
    if v is None: return '—'
    if k == 'pct_s': return ('+' if v >= 0 else '') + vn(v) + '%'
    if k == 'pct': return vn(v) + '%'
    if k == 'x1': return vn(v, 1)
    if k == 'x2': return vn(v, 2)
    if k == 'int': return f"{v:,.0f}".replace(',', '.')
    if k == 'pct2': return vn(v, 2) + '%'
    if k == 'int_pct': return f"{v:,.0f}".replace(',', '.') + '%'
QS = [(2024,4),(2025,1),(2025,2),(2025,3),(2025,4),(2026,1),(2026,2),(2026,3)]
RC = ['#E0E0E0']*4 + ['#BDBDBD','#8A8A8A','#4D4D4D','#111111']
PC = ['#F6CBCD']*4 + ['#EE9A9E','#E5585E','#D71920','#A50F15']

def bars(vals, colors, d):
    mx = max(vals)
    b = ''.join(f'<div style="flex: 1; height: {max(2, round(v/mx*100))}%; background: {c}; border-radius: 3px 3px 0 0"></div>\n' for v, c in zip(vals, colors))
    labs = ''.join((f'<span style="flex: 1; font-weight: 700; color: #111111">{vn(v, d)}</span>' if i == 7 else f'<span style="flex: 1">{vn(v, d)}</span>') for i, v in enumerate(vals))
    return b, labs

SEGC = [('#111111','#111111'),('#D71920','#A50F15'),('#999999','#666666'),('#8A8A8A','#4D4D4D')]
CTX = {'Thuận lợi': ('#E8F5EC','#0B7A35','#08602A'), 'Trung tính': ('#F4F4F4','#555555','#333333'), 'Bất lợi': ('#FDECEC','#A50F15','#A50F15')}

def render(T):
    p = PAGES[T]; m = MX[T]['hdr'] if T in MX else M[T]
    head = open(SRC, encoding='utf-8').read()
    head = head[:head.index('<header')]
    head = head.replace('<title>Hồ sơ mã HPG</title>', f'<title>Hồ sơ mã {T}</title>')
    price = m[10]*1e9/m[11]; price = round(price/50)*50
    if T in MX: price = MX[T]['price']
    o = [head]
    o.append(f'''<header style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px; padding-bottom: 8px; border-bottom: 1px solid #E5E5E5">
<div style="display: flex; flex-direction: column; gap: 6px">
<div style="display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap">
<h1 style="margin: 0; font-size: 36px; font-weight: 700; letter-spacing: -0.5px">{T}</h1>
<span style="font-size: 18px; font-weight: 500">{p["name"]}</span>
</div>
<div style="display: flex; gap: 8px; flex-wrap: wrap">
<span class="tag" style="background: #F4F4F4; color: #111111">{p["ind_tag"]}</span>
<span class="tag" style="background: #F4F4F4; color: #333333">{p["exch"]}</span>
{f'<span class="tag" style="background: #F7F7F7; color: #D71920">Hệ sinh thái {p["eco"]}</span>' if p["eco"] else ''}<span class="tag" style="background: #F4F4F4; color: #333333">Cập nhật {DATE}</span>
</div>
</div>
<div style="display: flex; gap: 28px; flex-wrap: wrap">
<div><p class="sub">Giá ({p.get("pdate","30/11")})</p><p style="margin: 2px 0 0; font-size: 24px; font-weight: 700">{f"{price:,.0f}".replace(",", ".")} đ</p></div>
<div><p class="sub">Vốn hóa</p><p style="margin: 2px 0 0; font-size: 24px; font-weight: 700">{f"{m[10]:,.0f}".replace(",", ".")} tỷ</p></div>
<div><p class="sub">P/E</p><p style="margin: 2px 0 0; font-size: 24px; font-weight: 700">{vn(m[8])}</p></div>
<div><p class="sub">P/B</p><p style="margin: 2px 0 0; font-size: 24px; font-weight: 700">{vn(m[9], 2)}</p></div>
</div>
</header>
''')
    # khối 1
    segblock = ''
    if p['seg']:
        segbar = ''.join(f'<div style="width: {w}%; background: {SEGC[i][0]}"></div>\n' for i, (n, w) in enumerate(p['seg']))
        seglab = ''.join(f'<span><b style="color: {SEGC[i][1]}">■</b> {n} {w}%</span>' for i, (n, w) in enumerate(p['seg']))
        segblock = f'<div>\n<div style="display: flex; height: 12px; border-radius: 6px; overflow: hidden">\n{segbar}</div>\n<div style="display: flex; gap: 16px; margin-top: 8px; font-size: 13px; color: #333333; flex-wrap: wrap">\n{seglab}\n<span class="src">{p["seg_note"]}</span>\n</div>\n</div>\n'
    # khối 2
    d = 0 if p['fmt0'] else 1
    rv = [Q[T][q][0]/p['scale'] for q in QS]
    praw = [Q[T][q][2] for q in QS]
    if max(praw) < 2e12: pv, punit, pd = [x/1e9 for x in praw], 'tỷ', 0
    else: pv, punit, pd = [x/1e12 for x in praw], 'nghìn tỷ', 1
    rb, rl = bars(rv, RC, d); pb, pl = bars(pv, PC, pd)
    tags = ''.join(f'<span class="tag {c}">{t}</span>' for c, t in p['tags'])
    o.append(f'''
<div style="display: flex; flex-wrap: wrap; gap: 20px">
<section class="card" style="flex: 1 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 14px">
<div><p class="sub" style="font-weight: 600; letter-spacing: 0.5px">1 · DOANH NGHIỆP VÀ VỊ THẾ</p></div>
<p style="margin: 0; font-size: 15px; line-height: 1.6">{p["biz"]}</p>
{segblock}<p style="margin: 0; font-size: 15px; line-height: 1.6"><b>Vị thế:</b> {p["pos"]}</p>
</section>

<section class="card" style="flex: 1 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px">
<p class="sub" style="font-weight: 600; letter-spacing: 0.5px">2 · KẾT QUẢ KINH DOANH</p>
<div style="display: flex; gap: 6px; flex-wrap: wrap">
{tags}
</div>
</div>
<p style="margin: 0; font-size: 15px; line-height: 1.6">{p["kq"]}</p>
<p class="src" style="margin: 0">{p["kq_note"]}</p>
<div style="display: flex; gap: 24px; flex-wrap: wrap">
<div style="flex: 1 1 220px">
<p class="sub" style="margin-bottom: 8px; height: 32px">{p.get("rlabel","Doanh thu")} theo quý ({p["unit"]} đồng)</p>
<div style="display: flex; align-items: flex-end; gap: 6px; height: 130px; border-bottom: 1px solid #D4D4D4">
{rb}</div>
<div style="display: flex; gap: 6px; font-size: 11px; color: #555555; margin-top: 4px; text-align: center">
{rl}
</div>
</div>
<div style="flex: 1 1 220px">
<p class="sub" style="margin-bottom: 8px; height: 32px">{p.get("plabel","Lợi nhuận công ty mẹ")} theo quý ({punit} đồng)</p>
<div style="display: flex; align-items: flex-end; gap: 6px; height: 130px; border-bottom: 1px solid #D4D4D4">
{pb}</div>
<div style="display: flex; gap: 6px; font-size: 11px; color: #555555; margin-top: 4px; text-align: center">
{pl}
</div>
</div>
</div>
<p class="src" style="margin: 0">Q4/2024 → Q3/2026 · BCTC hợp nhất, Q3/2026 chưa kiểm toán · Nguồn số liệu: {p.get("qsrc","WiData")}</p>
</section>
</div>
''')
    # khối 3
    lis = []
    for i, (t, body, srcs) in enumerate(p['thesis'], 1):
        s = ' · '.join(f'<a href="{u if u.startswith("http") else W + u}" target="_blank" rel="noopener">{html.escape(n)}</a>' for n, u in srcs)
        lis.append(f'''<li style="display: flex; gap: 16px; padding: 14px 0; border-top: 1px solid #EEEEEE">
<span style="flex: 0 0 32px; height: 32px; border-radius: 16px; background: #D71920; color: #FFFFFF; font-weight: 700; display: flex; align-items: center; justify-content: center">{i}</span>
<div style="display: flex; flex-direction: column; gap: 4px"><p style="margin: 0; font-size: 16px; font-weight: 700">{t}</p>
<p style="margin: 0; font-size: 15px; line-height: 1.6; color: #222222">{body}</p>
<p class="src" style="margin: 0">{s}</p></div>
</li>''')
    o.append(f'''
<section class="card" style="border: 2px solid #111111; display: flex; flex-direction: column; gap: 16px">
<div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 8px">
<div>
<p class="sub" style="font-weight: 600; letter-spacing: 0.5px; color: #D71920">3 · LUẬN ĐIỂM ĐẦU TƯ</p>
</div>
<p class="src" style="margin: 0">{p.get("src_line") or ("Tổng hợp từ báo cáo của " + str(p["n_ctck"]) + " CTCK, " + p["src_range"])}</p>
</div>
<ol style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 0">
{chr(10).join(lis)}
</ol>
</section>
''')
    # khối 4
    rk = ''.join(f'''<div style="background: #FDF3F3; border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 6px">
<p style="margin: 0; font-size: 15px; font-weight: 700">{t}</p>
<p style="margin: 0; font-size: 14px; line-height: 1.55">{b}</p>
</div>
''' for t, b in p['risks'])
    o.append(f'''
<section class="card" style="display: flex; flex-direction: column; gap: 12px">
<p class="sub" style="font-weight: 600; letter-spacing: 0.5px; color: #A50F15">4 · RỦI RO</p>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px">
{rk}</div>
</section>
''')
    # khối 5
    cols = p['cols']; peers = p['peers']
    excl = p.get('excl') or ({'P/E': ['DXG']} if T == 'KDH' else {})
    def val(sym, c): return COL[c][0](D(sym))
    avg = {}
    for c in cols:
        vs = [val(s, c) for s in peers if s not in excl.get(c, []) and val(s, c) is not None]
        if len(vs) >= 3:
            vs = sorted(vs); n = len(vs); avg[c] = vs[n//2] if n % 2 else (vs[n//2-1]+vs[n//2])/2
        else:
            avg[c] = sum(vs)/len(vs) if vs else None
    def cls(c):
        a = avg[c]
        if a is None: return ''
        v = val(T, c); hi = COL[c][2]
        if v is None: return ''
        if abs(v - a) < 1e-9: return ''
        return 'g' if (v > a) == hi else 'b'
    th = ''.join(f'<th>{c}</th>' for c in cols)
    me = ''.join(f'<td class="{cls(c)}">{f(val(T, c), COL[c][1])}</td>' for c in cols)
    pr = ''.join(f'<tr><td>{s}</td>' + ''.join(f'<td>{f(val(s, c), COL[c][1])}</td>' for c in cols) + '</tr>\n' for s in peers)
    av = ''
    if len(peers) > 1:
        av = f'<tr><td style="color: #555555">{p["cmp_label"]}</td>' + ''.join(f'<td style="color: #555555">{f(avg[c], COL[c][1])}</td>' for c in cols) + '</tr>\n'
    bg, tagc, txc = CTX[p['ctx'][0]]
    legend = f'Xanh: tốt hơn {p["cmp_label"].replace("Trung bình ", "trung bình ").replace("Trung vị ", "trung vị ")} · đỏ: kém hơn'
    ct, c1, c2 = p['cycle']
    o.append(f'''
<section class="card" style="display: flex; flex-direction: column; gap: 16px">
<div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px">
<div>
<p class="sub" style="font-weight: 600; letter-spacing: 0.5px">5 · SO SÁNH VỚI NGÀNH {p["sector"]}</p>
<p class="src" style="margin: 4px 0 0">{p.get("cmp_head","12 tháng gần nhất đến Q3/2026 · Định giá ngày 30/11/2026")} · {legend}</p>
</div>
<div style="display: flex; align-items: center; gap: 10px; background: {bg}; border-radius: 10px; padding: 10px 14px; max-width: 520px">
<span class="tag" style="background: {tagc}; color: #FFFFFF; white-space: nowrap">Bối cảnh: {p["ctx"][0]}</span>
<span style="font-size: 13px; line-height: 1.5; color: {txc}">{p["ctx"][1]} <a href="ViMo.dc.html">Xem Vĩ mô →</a></span>
</div>
</div>
<div style="overflow-x: auto">
<table class="tbl">
<thead><tr><th>Mã</th>{th}</tr></thead>
<tbody>
<tr style="background: #F7F7F7"><td style="font-weight: 700">{T}</td>{me}</tr>
{pr}{av}</tbody>
</table>
</div>
<div style="border: 1px solid #E5E5E5; background: #F7F7F7; border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 6px">
<p style="margin: 0; font-size: 15px; font-weight: 700; color: #D71920">{ct}</p>
<p style="margin: 0; font-size: 14px; line-height: 1.6; color: #222222">{c1}</p>
<p style="margin: 0; font-size: 14px; line-height: 1.6; color: #222222">{c2}</p>
</div>
<p class="src" style="margin: 0">{p["cmp_note"]}</p>
</section>
''')
    # khối 6
    cards = []
    for sym, nm, line, link in p['top']:
        inner = f'<div><p style="margin: 0; font-size: 16px; font-weight: 700">{sym} · {nm}</p><p style="margin: 4px 0 0; font-size: 13px; color: #555555">{line}</p></div>'
        if link:
            cards.append(f'<a href="{"Main" if sym == "HPG" else sym}.dc.html" style="display: flex; justify-content: space-between; align-items: center; gap: 12px; border: 1px solid #E5E5E5; border-radius: 10px; padding: 16px; color: #111111">\n{inner}\n<span style="color: #D71920; font-weight: 600">Xem →</span>\n</a>')
        else:
            cards.append(f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; border: 1px solid #E5E5E5; border-radius: 10px; padding: 16px; color: #111111">\n{inner}\n<span style="color: #999999; font-size: 13px">Chưa có trang</span>\n</div>')
    o.append(f'''
<section class="card" style="display: flex; flex-direction: column; gap: 12px">
<p class="sub" style="font-weight: 600; letter-spacing: 0.5px">6 · MÃ CÙNG NGÀNH NỔI BẬT THEO CHỈ TIÊU</p>
<p style="margin: 0; font-size: 14px; color: #333333">{p["top_intro"]}</p>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px">
{chr(10).join(cards)}
</div>
<p class="src" style="margin: 0">Xếp theo điểm chỉ tiêu ngành và số CTCK có báo cáo tích cực trong 90 ngày.</p>
</section>

<footer style="padding: 14px 0 0; border-top: 1px solid #E5E5E5; font-size: 13px; line-height: 1.55; color: #888888">Thông tin tổng hợp từ báo cáo tài chính doanh nghiệp và báo cáo phân tích của các công ty chứng khoán, không phải khuyến nghị đầu tư.</footer>

</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1280,"height":3000}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
''')
    s = ''.join(o)
    s = s.replace('.b{background:#FDECEC;color:#A50F15;font-weight:600}', '.b{background:#FDECEC;color:#A50F15;font-weight:600}\n.m{background:#F4F4F4;color:#333333;font-weight:600}')
    from valblock import apply as _val
    s = _val(T, s)
    open(f'{OUT}/{p["file"]}', 'w', encoding='utf-8').write(s)
    return s

if __name__ == '__main__':
    for T in (sys.argv[1:] or PAGES):
        s = render(T); print(T, len(s), s.count('<li '), 'risks', s.count('#FDF3F3'))
