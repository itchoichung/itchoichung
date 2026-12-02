"""Đổi giao diện web từ navy/xanh lá sang ĐỎ – ĐEN – TRẮNG (branding 01/12/2026)."""
import re, sys
LOGO_IMG = re.compile(r'<img src="/_blob/c74f099aec657ca4ebace463f27fb1e8" alt="" style="height: (\d+)px; width: auto; display: block">')
def svg(h):
    return (f'<svg viewBox="0 0 120 120" width="{h}" height="{h}" role="img" aria-label="itchoichung" style="display: block; flex: 0 0 auto">'
            '<rect width="120" height="120" rx="26" fill="#111111"/><g transform="translate(2.5 0)"><rect x="28" y="52" width="17" height="42" fill="#FFFFFF"/>'
            '<polygon points="36.5,21 50,42 23,42" fill="#D71920"/><path d="M66.5 28 V76 a9.5 9.5 0 0 0 9.5 9.5 H92" fill="none" stroke="#FFFFFF" stroke-width="17"/>'
            '<rect x="52" y="49" width="38" height="14" fill="#FFFFFF"/></g></svg>')
SPEC = [  # thay cụ thể trước bảng màu chung
 ('a{color:#0B3F6E;text-decoration:none}a:hover{color:#06223F;text-decoration:underline}', 'a{color:#D71920;text-decoration:none}a:hover{color:#A50F15;text-decoration:underline}'),
 ('<div style="background: #FFFFFF; border-bottom: 1px solid #E3E6EB">', '<div style="background: #FFFFFF; border-bottom: 3px solid #D71920">'),
 ('background: #0B3F6E; color: #FFFFFF; font-weight: 700; display: flex; align-items: center; justify-content: center">', 'background: #D71920; color: #FFFFFF; font-weight: 700; display: flex; align-items: center; justify-content: center">'),
 ('letter-spacing: 0.5px; color: #0B3F6E">3 · LUẬN ĐIỂM', 'letter-spacing: 0.5px; color: #D71920">3 · LUẬN ĐIỂM'),
 ('<span style="color: #16A34A">it</span>', '<span style="color: #D71920">it</span>'),
 ('color: #A6EC3A', 'color: #FF3B3F'),
 ('<span style="color: #0B3F6E; font-weight: 600">Xem →</span>', '<span style="color: #D71920; font-weight: 600">Xem →</span>'),
 ('<span style="color: #0B3F6E; font-weight: 600">Chi tiết →</span>', '<span style="color: #D71920; font-weight: 600">Chi tiết →</span>'),
]
RC_OLD = ['#C9DCEC','#8DB3D6','#5B8FC0','#1E5F96','#0B3F6E']; RC_NEW = ['#E0E0E0','#BDBDBD','#8A8A8A','#4D4D4D','#111111']
PC_OLD = ['#B7EDC4','#7ED99A','#2FBF5A','#0E8A3A','#0B6B31']; PC_NEW = ['#F6CBCD','#EE9A9E','#E5585E','#D71920','#A50F15']
BAR = re.compile(r'(height: \d+%; background: )(#[0-9A-F]{6})(; border-radius: 3px 3px 0 0)')
MAP = {
 '#0B3F6E':'#111111','#06223F':'#111111','#063263':'#111111','#0B1B2E':'#111111','#14263D':'#222222',
 '#334155':'#333333','#475569':'#555555','#64748B':'#666666','#8A94A3':'#888888','#94A3B8':'#999999',
 '#E3E6EB':'#E5E5E5','#EEF0F3':'#EEEEEE','#CBD5E1':'#D4D4D4','#F1F5F9':'#F4F4F4','#F8FAFC':'#F7F7F7',
 '#F4F8FC':'#F7F7F7','#EAF2F9':'#F4F4F4','#DCE8F3':'#EEEEEE','#F5FAF4':'#F4F4F4',
 '#1E5F96':'#4D4D4D','#5B8FC0':'#8A8A8A','#8DB3D6':'#BDBDBD','#C9DCEC':'#E0E0E0','#16A34A':'#0B7A35',
 '#0E8A3A':'#0B7A35','#0B6B31':'#08602A','#2FBF5A':'#2E9E55','#7ED99A':'#9BD4AE','#B7EDC4':'#CDEBD6',
 '#E9F8EC':'#E8F5EC','#EFFAF1':'#E8F5EC','#179F37':'#0B7A35','#0E5A3A':'#08602A',
 '#9B1C1C':'#A50F15','#B42318':'#A50F15','#FDECEA':'#FDECEC','#FEF6F5':'#FDF3F3','#FDF1EF':'#FDF3F3',
 '#FFF8EC':'#F7F7F7','#FCD9A8':'#E5E5E5','#7C2D12':'#D71920','#F59E0B':'#D71920','#B45309':'#A50F15',
}
def convert(s):
    s = LOGO_IMG.sub(lambda m: svg(int(m.group(1))), s)
    for a, b in SPEC: s = s.replace(a, b)
    def bar(m):
        c = m.group(2).upper()
        if c in RC_OLD: c = RC_NEW[RC_OLD.index(c)]
        elif c in PC_OLD: c = PC_NEW[PC_OLD.index(c)]
        return m.group(1) + c + m.group(3)
    s = BAR.sub(bar, s)
    s = re.sub(r'#[0-9A-Fa-f]{6}\b', lambda m: MAP.get(m.group(0).upper(), m.group(0)), s)
    return s
if __name__ == '__main__':
    for fn in sys.argv[1:]:
        t = open(fn, encoding='utf-8').read(); n = convert(t)
        open(fn, 'w', encoding='utf-8').write(n); print(fn, 'logo' if 'aria-label="itchoichung"' in n else '-')
