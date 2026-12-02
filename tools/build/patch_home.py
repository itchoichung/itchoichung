import json
s=open('Home.dc.html',encoding='utf-8').read()
s=s.replace('<b style="font-size: 17px">Bất động sản</b><span class="tag mid">Chưa đánh giá</span>','<b style="font-size: 17px">Bất động sản</b><span class="tag mid">Trung tính</span>',1)
for t in ['KDH','MWG','FRT','FPT']:
    s=s.replace(f'<span class="chip soon">{t}</span>',f'<a class="chip" href="{t}.dc.html">{t}</a>',1)
def card(t,name,price,tags,line):
    tg=''.join(f'<span class="tag {c}">{x}</span>' for c,x in tags)
    return f'''<a href="{t}.dc.html" class="card" style="display: flex; flex-direction: column; gap: 10px; color: #0B1B2E">
<span style="display: flex; justify-content: space-between; align-items: baseline"><span><b style="font-size: 20px">{t}</b> <span class="sub" style="display: inline">{name}</span></span><b>{price}</b></span>
<span style="display: flex; gap: 6px; flex-wrap: wrap">{tg}</span>
<span style="font-size: 14px; color: #334155; line-height: 1.5">{line}</span>
</a>
'''
new=card('MWG','Thế Giới Di Động · Bán lẻ','69.700 đ',[('pos','Tăng mạnh'),('pos','Đạt 99% kế hoạch lãi')],'Điện Máy Xanh hưởng chu kỳ thay máy, Bách Hóa Xanh mở 1.759 cửa hàng; P/E 9,2.')+\
    card('FRT','FPT Retail · Bán lẻ','148.000 đ',[('pos','Tăng mạnh'),('pos','Vượt kế hoạch LNTT')],'Long Châu lãi gấp đôi, FPT Shop lãi 5 quý liên tiếp; P/E 19,5.')+\
    card('FPT','FPT · Công nghệ','46.300 đ',[('pos','Tăng đều'),('mid','Đổi cách hợp nhất')],'Lãi công ty mẹ +13%, CNTT trong nước và AI tăng nhanh; P/E 8,5.')+\
    card('KDH','Khang Điền · Bất động sản','14.000 đ',[('neg','Lãi nhờ khoản một lần'),('neg','Doanh thu ở đáy')],'Gladia Heights bán 90%, doanh thu dự báo bật lại 2027; P/B 0,93.')
anchor='<a href="Main.dc.html" class="card" style="display: flex; flex-direction: column; gap: 10px; color: #0B1B2E">'
assert s.count(anchor)==1 and 'href="KDH.dc.html" class="card"' not in s
s=s.replace(anchor,new+anchor)
open('Home.dc.html','w',encoding='utf-8').write(s)
c=json.load(open('canvas.json',encoding='utf-8'))
for i,(f,t) in enumerate([('KDH.dc.html','Hồ sơ mã KDH'),('MWG.dc.html','Hồ sơ mã MWG'),('FPT.dc.html','Hồ sơ mã FPT'),('FRT.dc.html','Hồ sơ mã FRT')]):
    c['boards'][f]={"expand":"fill","h":3000,"title":t,"w":1280,"x":105+i*1360,"y":5600}
    if f not in c['order']: c['order'].append(f)
json.dump(c,open('canvas.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('ok', s.count('class="chip" href'), c['boards']['ViMo.dc.html']['x'])
