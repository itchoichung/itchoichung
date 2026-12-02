"""Đổi file .dat của fdata sang assets/data/<ma>.json — cùng logic với capnhat-bieudo.ps1."""
import struct, json, sys
SRC='/mnt/user-data/uploads/FDATA/AmiBroker/EOD/stock'; OUT='/home/claude/itchoichung/assets/data'
def conv(sym, bars=500):
    b=open(f'{SRC}/{sym}.dat','rb').read()
    n=min(struct.unpack_from('<I',b,0)[0],(len(b)-40)//40); rows=[]
    for i in range(max(0,n-bars),n):
        o=40+40*i; d=struct.unpack_from('<I',b,o)[0]
        if not 19900101<=d<=21000101: continue
        p=[int(round(struct.unpack_from('<f',b,o+8+4*k)[0]*100)*10) for k in range(4)]
        v=round(struct.unpack_from('<f',b,o+24)[0]); ds=str(d)
        rows.append([f'{ds[:4]}-{ds[4:6]}-{ds[6:]}',*p,v])
    ds=rows[-1][0]; asof=f'{ds[8:]}/{ds[5:7]}/{ds[:4]}'
    json.dump({"symbol":sym,"source":"fdata","asof":asof,"adjusted":True,"bars":rows},open(f'{OUT}/{sym.lower()}.json','w'),separators=(',',':'))
    return len(rows),asof,rows[-1]
if __name__=='__main__':
    for s in open('/home/claude/itchoichung/assets/data/symbols.txt').read().split(): print(s,*conv(s))
