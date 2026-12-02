"""Chỉ số ngành fdata -> assets/data/nganh.json (cùng logic với capnhat-bieudo.ps1).
Dòng 'TEN=MA1+MA2+...' trong nganh-codes.txt = chỉ số tự tính: bình quân đều % thay đổi hằng ngày của các mã (gốc 100)."""
import struct, json
EOD='/mnt/user-data/uploads/FDATA/AmiBroker/EOD'; OUT='/home/claude/itchoichung/assets/data'
def rd(path, bars):
    b=open(path,'rb').read(); n=min(struct.unpack_from('<I',b,0)[0],(len(b)-40)//40); rows=[]
    for i in range(max(0,n-bars),n):
        o=40+40*i; d=struct.unpack_from('<I',b,o)[0]
        if 19900101<=d<=21000101: rows.append((d, struct.unpack_from('<f',b,o+20)[0]))
    return rows
def iso(d): s=str(d); return f'{s[:4]}-{s[4:6]}-{s[6:]}'
ser={}
for line in open(f'{OUT}/nganh-codes.txt').read().split():
    if '=' in line:
        name, mem = line.split('='); px={m:dict(rd(f'{EOD}/stock/{m}.dat',320)) for m in mem.split('+')}
        days=sorted(set().union(*[set(p) for p in px.values()]))[-300:]; v=100.0; out=[[iso(days[0]),v]]
        for a,b in zip(days,days[1:]):
            r=[px[m][b]/px[m][a]-1 for m in px if a in px[m] and b in px[m] and px[m][a]>0]
            if r: v*=1+sum(r)/len(r)
            out.append([iso(b),round(v,2)])
        ser[name]=out
    else:
        ser[line]=[[iso(d),round(c,2)] for d,c in rd(f'{EOD}/index/{line}.dat',300)]
last=max(r[-1][0] for r in ser.values())
json.dump({"source":"fdata","asof":f'{last[8:]}/{last[5:7]}/{last[:4]}',"series":ser},open(f'{OUT}/nganh.json','w'),separators=(',',':'))
for c,r in ser.items():
    ch=lambda n: round((r[-1][1]/r[-1-n][1]-1)*100,1)
    print(c, r[-1], '1T',ch(21),'3T',ch(63),'6T',ch(126),'1N',ch(250))
