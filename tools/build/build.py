import re, os, shutil, json
from PIL import Image
SRC='/home/claude/canvas'; OUT='/home/claude/itchoichung'
os.makedirs(OUT+'/assets/img',exist_ok=True)
PAGES={'Home.dc.html':('index.html','itchoichung — Phân tích cổ phiếu khách quan'),
 'Main.dc.html':('hpg.html','HPG — Hòa Phát | itchoichung'),
 'VCB.dc.html':('vcb.html','VCB — Vietcombank | itchoichung'),
 'Nganh.dc.html':('nganh.html','Các ngành | itchoichung'),
 'NganhNganHang.dc.html':('nganh-ngan-hang.html','Ngành Ngân hàng | itchoichung'),
 'NganhChungKhoan.dc.html':('nganh-chung-khoan.html','Ngành Chứng khoán | itchoichung'),
 'NganhBatDongSan.dc.html':('nganh-bat-dong-san.html','Ngành Bất động sản | itchoichung'),
 'ViMo.dc.html':('vi-mo.html','Vĩ mô và chính sách nóng | itchoichung'),
 'KDH.dc.html':('kdh.html','KDH — Khang Điền | itchoichung'),
 'MWG.dc.html':('mwg.html','MWG — Thế Giới Di Động | itchoichung'),
 'FPT.dc.html':('fpt.html','FPT — Tập đoàn FPT | itchoichung'),
 'FRT.dc.html':('frt.html','FRT — FPT Retail | itchoichung'),
 'GAS.dc.html':('gas.html','GAS — PV GAS | itchoichung'),
 'KBC.dc.html':('kbc.html','KBC — Kinh Bắc | itchoichung'),
 'VNM.dc.html':('vnm.html','VNM — Vinamilk | itchoichung'),
 'VJC.dc.html':('vjc.html','VJC — Vietjet | itchoichung'),
 'VHM.dc.html':('vhm.html','VHM — Vinhomes | itchoichung'),
 'VIC.dc.html':('vic.html','VIC — Vingroup | itchoichung'),
 'HSG.dc.html':('hsg.html','HSG — Hoa Sen | itchoichung'),
 'CTG.dc.html':('ctg.html','CTG — VietinBank | itchoichung'),
 'TCB.dc.html':('tcb.html','TCB — Techcombank | itchoichung'),
 'MBB.dc.html':('mbb.html','MBB — MB Bank | itchoichung'),
 'ACB.dc.html':('acb.html','ACB — Ngân hàng Á Châu | itchoichung'),
 'SSI.dc.html':('ssi.html','SSI — Chứng khoán SSI | itchoichung'),
 'TCX.dc.html':('tcx.html','TCX — Chứng khoán Kỹ Thương (TCBS) | itchoichung'),
 'VPX.dc.html':('vpx.html','VPX — Chứng khoán VPBank | itchoichung'),
 'VCI.dc.html':('vci.html','VCI — Chứng khoán Vietcap | itchoichung'),
 'VND.dc.html':('vnd.html','VND — VNDIRECT | itchoichung'),
 'MBS.dc.html':('mbs.html','MBS — Chứng khoán MB | itchoichung'),
 'BSI.dc.html':('bsi.html','BSI — Chứng khoán BIDV | itchoichung')}
BLOB={'c74f099aec657ca4ebace463f27fb1e8':'assets/logo.png',
 'e30ca390f6003e8cfe2bf88fc8b53c0d':('fed.jpg','fed.jpg'),
 'c8094b804dd1444ea6eb391d685a3152':('thue.jpg','thue.jpg'),
 'b0a8e9c9be4fa32233c9003518f41d72':('thanh khoan.jpg','thanh-khoan.jpg'),
 'fc354a171faa6a304348f1ab4cd0863c':('xăng.jpg','xang.jpg'),
 '29b2ddf99706fd9da2051d48efa02487':('laisuat.jpg','lai-suat.jpg'),
 'bb35510773077be40a4509a8839c54a5':('ty gia.jpg','ty-gia.jpg'),
 'e636eaf5d95df9a934fda0398ed7811d':('chungkhoan.jpg','chung-khoan.jpg'),
 'b0888e24cde5157b9232a0f553444d29':('dau tu cong.jpg','dau-tu-cong.jpg'),
 '5d3d7ad197f1ca7a73194070bdb1db9b':('/mnt/user-data/uploads/717cfde2-image.png','moodys-13-ngan-hang.png')}
# images
shutil.copy(SRC+'/logo.png',OUT+'/assets/logo.png'); shutil.copy(SRC+'/favicon.png',OUT+'/assets/favicon.png')
for k,v in BLOB.items():
    if isinstance(v,tuple):
        src=v[0] if v[0].startswith('/') else '/mnt/user-data/uploads/Hình ảnh/'+v[0]
        if v[1].endswith('.png'): shutil.copy(src,OUT+'/assets/img/'+v[1])
        else:
            im=Image.open(src).convert('RGB'); im.thumbnail((1200,1200))
            im.save(OUT+'/assets/img/'+v[1],quality=80,optimize=True,progressive=True)
        BLOB[k]='assets/img/'+v[1]
LINKS={k:v[0] for k,v in PAGES.items()}
def fix(s):
    for k,v in LINKS.items(): s=s.replace('href="'+k,'href="'+v)
    for k,v in BLOB.items(): s=s.replace('/_blob/'+k,v)
    return s
HEAD='''<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="Phân tích cổ phiếu gọn, khách quan, tổng hợp từ báo cáo của các công ty chứng khoán. Không phải khuyến nghị đầu tư.">
<link rel="icon" type="image/png" href="assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{helmet}
<link rel="stylesheet" href="assets/site.css">
</head>
<body>
'''
# Ngày gốc của số P/E, P/B khi dòng ghi chú trên trang ghi ngày khác ngày giá thực dùng
GIAMOI_BASE={'nganh-chung-khoan.html':'2026-11-30','nganh-bat-dong-san.html':'2026-11-30'}
TAIL='<script src="assets/site.js"></script>\n{extra}</body>\n</html>\n'
for src,(dst,title) in PAGES.items():
    s=open(SRC+'/'+src,encoding='utf-8').read()
    helmet=re.search(r'<helmet>(.*?)</helmet>',s,re.S).group(1).strip()
    body=re.search(r'</helmet>(.*)</x-dc>',s,re.S).group(1).strip()
    extra=''
    if src=='ViMo.dc.html':
        script=re.search(r'const P = (\[.*?\n\]);',s,re.S).group(1)
        # build body from dc: replace dynamic regions
        b=re.search(r'</helmet>(.*)</x-dc>',s,re.S).group(1)
        b=re.sub(r'<sc-for list="\{\{shortList\}\}".*?</sc-for>','<!--short-->',b,flags=re.S)
        b=re.sub(r'<sc-for list="\{\{longList\}\}".*?</sc-for>','<!--long-->',b,flags=re.S)
        b=re.sub(r'<sc-if value="\{\{hasOpen\}\}".*?</sc-if>\s*</div>\s*$','</div>',b,flags=re.S)
        b=b.replace('<!--short-->','<div id="g-short" style="display: contents"></div>').replace('<!--long-->','<div id="g-long" style="display: contents"></div>')
        b=b.replace('<button onClick="{{openFed}}"','<button type="button" data-open="fed"')
        assert '{{' not in b and 'sc-' not in b, re.findall(r'.{40}(?:\{\{|sc-).{40}',b)[:3]
        body=b.strip()+'\n<div id="modal" hidden></div>'
        js=open('/home/claude/build/vimo.js',encoding='utf-8').read().replace('/*DATA*/',script)
        extra='<script>\n'+fix(js)+'\n</script>\n'
    if src=='Nganh.dc.html':
        import json as _j
        nc=open('/home/claude/build/nganhchart.html',encoding='utf-8').read().replace('__CFG__',open('/home/claude/build/nganh_cfg.json',encoding='utf-8').read())
        body=re.sub(r'<section class="card" data-block="suc-manh-nganh".*?</section>',lambda m:nc.strip(),body,count=1,flags=re.S)
    sym=dst[:-5]
    if sym.upper() in open(f'{OUT}/assets/data/symbols.txt').read().split() and '</header>' in body:
        cb=open('/home/claude/build/chartblock.html',encoding='utf-8').read().replace('__SYM__',sym)
        body=body.replace('</header>','</header>\n'+cb.strip(),1)
    # Tự cập nhật giá, vốn hóa, P/E, P/B, % so với giá mục tiêu theo file giá fdata (assets/giamoi.js)
    if 'P/E' in body:
        syms=open(f'{OUT}/assets/data/symbols.txt').read().split()
        ds=sym.upper() if sym.upper() in syms else ''
        db=GIAMOI_BASE.get(dst,'')
        extra+=f'<script src="assets/giamoi.js" data-sym="{ds}"'+(f' data-base="{db}"' if db else '')+'></script>\n'
    out=HEAD.format(title=title,helmet=helmet)+fix(body)+'\n'+TAIL.format(extra=extra)
    assert '.dc.html' not in out and '_blob' not in out, dst
    open(OUT+'/'+dst,'w',encoding='utf-8').write(out); print(dst,len(out))
