/* Bản đồ vĩ mô dạng thành phố (trang Vĩ mô) — đặc tả dac-ta/vi-mo-thanh-pho.md
   Mượn phần dựng lô của assets/nganh-pho.js (window.ITCC_VE); ô, quan hệ, tình huống, thuật toán lan truyền và số liệu lấy của sơ đồ lan truyền (window.ITCC_VM trong build/vimo.js).
   Không thêm ô hay quan hệ ở đây: sửa NUT, CANH trong vimo.js thì cả sơ đồ và bản đồ đổi theo. */
(function(){
'use strict';
var goc=document.getElementById('vmp'), VE=window.ITCC_VE, VM=window.ITCC_VM; if(!goc||!VE||!VM) return;
var ve=document.getElementById('vmp-ve'), the=document.getElementById('vmp-the'), loi=document.getElementById('vmp-loi'), dk=document.getElementById('vmp-dk');
var P=VE.P, da=VE.da, phang=VE.phang, f1=VE.f1, PP=VE.PP, G=VE.G, LE=VE.LE, NANG=VE.NANG, Z=VE.Z;
var RONG=matchMedia('(min-width:900px)'), GIAM=matchMedia('(prefers-reduced-motion:reduce)').matches;
var BAC=['Rất thuận','Thuận','Trung tính','Căng','Rất căng'];
/* ô -> [cảnh, chữ trên biển, tên ngắn trên nhãn, hướng căng (+1 cao là căng, −1 thấp là căng, 0 không xếp), bộ màu tường, trang ngành] */
var CAU={fed:['ngan_hang','FED','Lãi suất Fed',1,2],us10y:['bao_hiem','UST','Trái phiếu Mỹ 10 năm',1,1],dxy:['dc','DXY','USD (DXY)',1,0],brent:['hoa_chat','DẦU','Dầu Brent',1,0],thue:['cang','THUẾ','Thuế Mỹ',0,1],
  usd:['san_gd','USD','Tỷ giá USD/VND',1,3],ngoai:['may_bay','NGOẠI','Khối ngoại',0,1],lai:['ngan_hang','LNH','Lãi suất liên ngân hàng',1,3],tpcp:['tai_tao','TPCP','Trái phiếu VN 10 năm',1,0],
  cpi:['nha_may_tp','CPI','Lạm phát (CPI)',1,0],td:['chung_cu','VAY','Tín dụng',-1,2],dtc:['cong_trinh','ĐTC','Đầu tư công',0,0],xk:['kcn','PMI','Sản xuất (PMI)',-1,1],gdp:['can_thep','GDP','GDP',-1,2],
  nNH:['ngan_hang','NH','Ngân hàng',0,0,'nganh-ngan-hang.html'],nCK:['san_gd','CK','Chứng khoán',0,0,'nganh-chung-khoan.html'],nBDS:['chung_cu','BĐS','Bất động sản',0,0,'nganh-bat-dong-san.html'],nTHEP:['can_thep','THÉP','Thép, xây dựng',0,0,'nganh-thep.html'],
  nXK:['kcn','KCN','Xuất khẩu, KCN',0,0,'nganh-khu-cong-nghiep.html'],nBL:['cua_hang','BÁN LẺ','Bán lẻ',0,0,'nganh-ban-le.html'],nVT:['may_bay','BAY','Vận tải, hàng không',0,0,'nganh-hang-khong.html'],nDK:['gian_khoan','DK','Dầu khí',0,0,'nganh-dau-khi.html']};
var NUT=VM.NUT.filter(function(n){ return CAU[n[0]]; }), CANH=VM.CANH, TEN={}, SOID={}, COT={}, VT={}, SO={}, DL={};
var TEN_COT=['Thế giới','Tiền và tỷ giá','Kinh tế trong nước','Nhóm ngành'];
/* lưới: mỗi cột của sơ đồ là một dãy lô; nhóm ngành chia 2 dãy. Dãy ít lô lệch nửa ô cho so le. */
(function(){ var day=[[],[],[],[],[]]; NUT.forEach(function(n){ TEN[n[0]]=n[1]; COT[n[0]]=n[2]; SOID[n[0]]=n[2]<3?n[3]:null; var k=n[2]<3?n[2]:(day[3].length<4?3:4); day[k].push(n[0]); });
  var dai=Math.max.apply(0,day.map(function(d){ return d.length; })); /* mỗi khu vực là một đảo riêng, cách nhau một dải biển, để nhìn ra 4 chặng của chuỗi; trong một đảo các lô cách nhau rộng hơn ở thành phố ngành (Hưng 25/12/2026: nới khoảng cách cho dễ nhìn) */
  var COT_U=[0,1.85,3.7,5.55,6.72], BUOC_V=1.18; day.forEach(function(d,c){ var lech=(dai-d.length)/2; d.forEach(function(id,r){ VT[id]=[COT_U[c],(r+lech)*BUOC_V]; }); }); })();
var st={chon:null,ghim:null,kb:null,s:0,max:0,chay:false,hen:0,ve:false};

function so(v,n){ return Math.abs(v).toFixed(n).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.'); }
function dau(v,n){ v=+(+v).toFixed(n); return (v>0?'+':v<0?'−':'')+so(v,n); }
function esc(t){ return String(t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function chiSo(id){ return SOID[id]?SO[SOID[id]]:null; }
function giaTri(c,ngan){ var dv=c.dv==='%'?'%':c.dv==='điểm'||!c.dv?(ngan?'':' điểm'):' '+(ngan?c.dv.replace(/\/.*/,''):c.dv); return (c.gt<0?'−':'')+so(c.gt,c.so_le||0)+dv; }
/* bậc: vị trí số mới nhất trong khoảng đã ghi nhận, tính theo hướng bất lợi (đặc tả mục 2.3) */
function xep(id){ var c=chiSo(id), h=CAU[id][3], k=c&&c.khoang;
  if(!c||typeof c.gt!=='number') return {b:2,ly:'Chưa có số trên trang nên không xếp bậc.',vt:.3};
  if(!h||!k||k[3]<3||!(k[1]>k[0])) return {b:2,ly:'Chưa đủ số đã ghi nhận để xếp bậc.',vt:.3};
  var vt=Math.max(0,Math.min(1,(c.gt-k[0])/(k[1]-k[0]))), cang=h>0?vt:1-vt, b=cang<=.15?0:cang<=.4?1:cang<=.6?2:cang<=.85?3:4, them='';
  if(id==='xk'&&c.gt<50&&b<3){ b=3; them=' PMI dưới 50 điểm nên ít nhất là Căng.'; }
  return {b:b,vt:vt,ly:'Số mới nhất nằm ở '+Math.round(vt*100)+'% khoảng đã ghi nhận từ '+k[2]+' (thấp nhất '+so(k[0],c.so_le||0)+', cao nhất '+so(k[1],c.so_le||0)+'). Với chỉ số này '+(h>0?'cao':'thấp')+' là căng.'+them}; }

/* ---------- dựng hình ---------- */
var KHUNG=[0,0,100,100], NEO={}, DUONG=[];
function tam(id){ return [VT[id][0]*PP,VT[id][1]*PP]; }
function veHinh(){
  var ids=NUT.map(function(n){ return n[0]; }), M=G+2.2, x0=1e9,x1=-1e9,y0=1e9,y1=-1e9, s='', nen='', nha='', nhan='', i;
  ids.forEach(function(id){ var t=tam(id); [[t[0]-M,t[1]-M],[t[0]+10+M,t[1]-M],[t[0]+10+M,t[1]+10+M],[t[0]-M,t[1]+10+M]].forEach(function(q){ var p=P(q[0],q[1],-1.5); x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); }); });
  /* đảo nằm lệch trái, chừa thêm 13% bề ngang bên phải; cùng với góc trên phải vốn trống của đảo hình thoi là chỗ cho thẻ chỉ số, góc dưới trái trống là chỗ cho lời kể */
  var cao=y1-y0+150+30, dao=x1-x0+50, rong=dao/.87, wb=ve.clientWidth||goc.clientWidth||1200, hMax=Math.max(440,innerHeight-40); if(cao*(wb/rong)>hMax) rong=cao*wb/hMax;
  KHUNG=[f1(x0-25),f1(y0-150),f1(rong),f1(cao)]; ve.style.aspectRatio=KHUNG[2]+'/'+KHUNG[3];
  s='<svg viewBox="'+KHUNG.join(' ')+'" role="group" aria-label="Bản đồ vĩ mô: mỗi công trình là một chỉ số, mỗi đường dây là một quan hệ tác động"><rect class="bien-n" x="'+KHUNG[0]+'" y="'+KHUNG[1]+'" width="'+KHUNG[2]+'" height="'+KHUNG[3]+'" rx="18"/>';
  var w=''; for(i=0;i<60;i++) w+='M'+f1(KHUNG[0]+18+(i*211)%(KHUNG[2]-50))+' '+f1(KHUNG[1]+16+(i*127)%(KHUNG[3]-28))+'q4 -2.500 8 0q4 2.500 8 0'; s+='<path class="song" d="'+w+'"/>';
  var O=ids.map(function(id){ var t=tam(id); return [id,t[0],t[1]]; }).sort(function(a,b){ return (a[1]+a[2])-(b[1]+b[2])||a[1]-b[1]; });
  O.forEach(function(x){ var u=x[1],v=x[2]; nen+=da([[u-M,v-M,-1.5],[u+10+M,v-M,-1.5],[u+10+M,v+10+M,-1.5],[u-M,v+10+M,-1.5]],'bai'); });
  O.forEach(function(x){ var u=x[1]-G,v=x[2]-G,n=10+2*G; nen+=da([[u,v+n,0],[u+n,v+n,0],[u+n,v+n,-1.5],[u,v+n,-1.5]],'de l')+da([[u+n,v+n,0],[u+n,v,0],[u+n,v,-1.5],[u+n,v+n,-1.5]],'de r')+phang(u,v,n,n,'nhua'); });
  /* tên 4 khu vực của sơ đồ, viết trên bãi cát đầu mỗi dãy */
  O.forEach(function(x){ var id=x[0], C=CAU[id], X=xep(id), H=f1(3+4*X.vt), r=VE.lo(C[0],H,X.b,C[1],C[4]), t=P(x[1],x[2]), ty=f1(t[1]-NANG*Z), c=chiSo(id), q=P(5,5,Math.min(H,5.2)+1.6); NEO[id]=[f1(t[0]+q[0]),f1(ty+q[1])];
    nha+='<a '+(C[5]?'href="'+C[5]+'#tp"':'href="#vm-chi-so" role="button"')+' class="b'+X.b+'" data-id="'+id+'" aria-label="'+esc(TEN[id]+(c?': '+giaTri(c)+', ngày '+c.ngay+', '+BAC[X.b]:C[5]?'. Mở trang ngành.':': chưa có số trên trang'))+'"><g transform="translate('+t[0]+' '+ty+')">'+r[0]+'</g></a>';
    var n=P(x[1]+10+LE,x[2]+10+LE);
    nhan+='<g class="nhan b'+X.b+'" data-n="'+id+'" transform="translate('+n[0]+' '+f1(n[1]+3)+')"><g class="nk"><rect x="-30" y="-7" width="60" height="14" rx="7"/><g><circle r="4.800"/><path transform="scale(.580)" d="'+VE.BAC[X.b][2]+'"/></g><text class="tnh" y="3.100" style="text-anchor:start">'+esc(C[2])+'</text>'+(c?'<text class="pt" y="3.100" style="text-anchor:end">'+giaTri(c,1)+'</text>':'')+'</g></g>'; });
  /* đường dây quan hệ: vồng từ nóc nguồn tới nóc đích, mũi tên ở đích */
  DUONG=CANH.map(function(k,i){ var A=NEO[k[0]], B=NEO[k[1]]; if(!A||!B) return null; var dx=B[0]-A[0], dy=B[1]-A[1], d=Math.sqrt(dx*dx+dy*dy), cx=f1((A[0]+B[0])/2), cy=f1(Math.min(A[1],B[1])-24-d*.16);
    var bx=B[0], by=B[1]-4, tx=bx-cx, ty=by-cy, tl=Math.sqrt(tx*tx+ty*ty)||1; tx/=tl; ty/=tl; var ex=f1(bx-tx*2), ey=f1(by-ty*2);
    var dd='M'+A[0]+' '+A[1]+'Q'+cx+' '+cy+' '+ex+' '+ey, m='M'+f1(bx)+' '+f1(by)+'L'+f1(bx-tx*9-ty*4.2)+' '+f1(by-ty*9+tx*4.2)+'L'+f1(bx-tx*9+ty*4.2)+' '+f1(by-ty*9-tx*4.2)+'Z';
    return {d:dd,m:m,gx:f1(A[0]*.25+cx*.5+bx*.25),gy:f1(A[1]*.25+cy*.5+by*.25),nganh:COT[k[1]]===3}; });
  var dg='', vb='';
  DUONG.forEach(function(D,i){ if(!D) return; var k=CANH[i]; dg+='<g class="vq'+(k[2]<0?' ng':'')+(D.nganh?' xa':'')+'" data-e="'+i+'"><path class="vq-d" d="'+D.d+'"/><path class="vq-m" d="'+D.m+'"/><g class="vq-dau" transform="translate('+D.gx+' '+D.gy+')"><circle r="6.500"/><path d="'+(k[2]<0?'M-3.300 0h6.600':'M-3.300 0h6.600M0 -3.300v6.600')+'"/></g></g>'; });
  ids.forEach(function(id){ var A=NEO[id]; vb+='<g class="vb" data-b="'+id+'" transform="translate('+A[0]+' '+f1(A[1]-15)+')"><circle r="10"/><path class="len" d="M0 -6l5.500 6.500h-3.300v5h-4.400v-5h-3.300z"/><path class="xuong" d="M0 6l5.500 -6.500h-3.300v-5h-4.400v5h-3.300z"/><path class="ca" d="M0 -7l4 4.500h-8zM0 7l4 -4.500h-8z"/></g>'; });
  ve.innerHTML=s+nen+nha+'<g class="vq-lop">'+dg+'</g>'+nhan+'<g class="vb-lop">'+vb+'</g><g class="vq-cham"></g></svg>';
  canNhan();
}
/* nhãn: đo hết bề rộng chữ rồi mới ghi vị trí (đo và ghi xen kẽ thì mỗi nhãn bắt trình duyệt dàn lại chữ) */
function canNhan(){ var sc=ve.clientWidth/KHUNG[2]; if(sc) ve.style.setProperty('--k',(Math.min(12,Math.max(10,12*sc/.9))/(9*sc)).toFixed(3));
  var ds=[]; [].forEach.call(ve.querySelectorAll('.nhan .nk'),function(g){ var tn=g.querySelector('.tnh'), pt=g.querySelector('.pt'); if(!tn.getComputedTextLength) return; var a=tn.getComputedTextLength(), b=pt?pt.getComputedTextLength():0; if(a) ds.push([g,tn,pt,a,b]); });
  ds.forEach(function(o){ var g=o[0], w=14.6+o[3]+(o[4]?5+o[4]:0)+6, x=-w/2, r=g.querySelector('rect'); r.setAttribute('x',x.toFixed(1)); r.setAttribute('width',w.toFixed(1)); g.querySelector('g').setAttribute('transform','translate('+(x+7.6).toFixed(1)+' 0)');
    o[1].setAttribute('x',(x+14.6).toFixed(1)); if(o[2]) o[2].setAttribute('x',(x+w-6).toFixed(1)); }); }
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){ if(st.ve) canNhan(); });

/* ---------- trạng thái: ô đang chọn, tình huống, bước ---------- */
function chieuChu(a){ return !a?'':a.length>1?'chịu cả lực tăng và lực giảm':a[0]>0?'tăng':'giảm'; }
function mucCanh(i){ return st.kb.kq.xa[CANH[i][0]]+1; }
function capNhat(){
  var id=st.chon, kb=st.kb, lq={}, sang={}, i;
  if(kb){ kb.kq.buoc.forEach(function(e){ if(mucCanh(e)<=st.s){ sang[e]=mucCanh(e)===st.s?2:1; } }); Object.keys(kb.kq.xa).forEach(function(n){ if(kb.kq.xa[n]<=st.s) lq[n]=1; }); }
  else if(id){ lq[id]=1; CANH.forEach(function(k,e){ if(k[0]===id||k[1]===id){ sang[e]=2; lq[k[0]]=lq[k[1]]=1; } }); }
  goc.classList.toggle('co-chon',!!(kb||id));
  [].forEach.call(ve.querySelectorAll('a[data-id]'),function(a){ var n=a.getAttribute('data-id'); a.classList.toggle('lq',!!lq[n]); a.classList.toggle('chon',n===id); });
  [].forEach.call(ve.querySelectorAll('.nhan'),function(g){ var n=g.getAttribute('data-n'); g.classList.toggle('lq',!!lq[n]); g.classList.toggle('chon',n===id); });
  [].forEach.call(ve.querySelectorAll('.vq'),function(g){ var e=+g.getAttribute('data-e'); g.classList.toggle('sang',!!sang[e]); g.classList.toggle('moi',sang[e]===2); });
  [].forEach.call(ve.querySelectorAll('.vb'),function(g){ var n=g.getAttribute('data-b'), a=kb&&kb.kq.xa[n]<=st.s?kb.kq.kq[n]:null; g.setAttribute('class','vb'+(a?(a.length>1?' ca':a[0]>0?' len':' xuong')+(COT[n]===3?' ng':'')+' hien':'')); });
  /* chấm chạy dọc các đường vừa sáng */
  var cham=ve.querySelector('.vq-cham'), h=''; if(cham){ if(!GIAM) Object.keys(sang).forEach(function(e){ if(sang[e]!==2||!DUONG[e]) return; for(var j=0;j<2;j++) h+='<circle class="vq-c'+(CANH[e][2]<0?' ng':'')+'" r="3" style="offset-path:path(\''+DUONG[e].d+'\');animation-delay:-'+(j*.8)+'s"/>'; }); cham.innerHTML=h; }
  veThe(); veLoi(); veDk();
}
function veThe(){ var id=st.chon||(st.kb&&st.kb.goc); if(!id){ the.hidden=true; return; } var C=CAU[id], c=chiSo(id), X=xep(id), ra=[], vao=[], h;
  CANH.forEach(function(k){ if(k[0]===id) ra.push(k); if(k[1]===id) vao.push(k); });
  function dong(k,kia){ return '<li><i class="'+(k[2]>0?'cung':'nguoc')+'" aria-hidden="true">'+(k[2]>0?'+':'−')+'</i><span><b>'+esc(TEN[kia])+'</b> '+(k[2]>0?'cùng chiều':'ngược chiều')+'. '+esc(k[3])+'</span></li>'; }
  h='<p class="vmp-cot">'+TEN_COT[COT[id]]+'</p><h3>'+esc(TEN[id])+'</h3>';
  if(c){ var td=c.truoc&&typeof c.truoc[1]==='number'?c.gt-c.truoc[1]:null;
    h+='<p class="vmp-so"><b>'+giaTri(c)+'</b><span>'+(c.ky==='tháng'||c.ky==='quý'?'kỳ '+c.ngay.slice(3):'ngày '+c.ngay)+'</span></p>'
      +(td!==null?'<p class="vmp-td">'+(td===0?'Không đổi':'<b class="'+(td>0?'len':'xuong')+'">'+dau(td,Math.max(c.so_le||0,c.dv==='%'?2:0))+(c.dv==='%'?' điểm %':'')+'</b>')+' so với lần ghi '+c.truoc[0]+'</p>':'')
      +'<p class="vmp-bac"><span class="chip b'+X.b+'"><svg class="ic b'+X.b+'" viewBox="-8 -8 16 16" aria-hidden="true"><path d="'+VE.BAC[X.b][2]+'"/></svg>'+BAC[X.b]+'</span></p><p class="vmp-ly">'+X.ly+'</p>'; }
  else h+='<p class="vmp-ly">'+(C[5]?'Nhóm ngành chịu tác động cuối chuỗi. Bấm công trình để mở trang ngành.':'Chưa có số trên trang cho ô này; chỉ hiện quan hệ.')+'</p>';
  if(ra.length) h+='<h4>Tăng thì tác động tới</h4><ul>'+ra.map(function(k){ return dong(k,k[1]); }).join('')+'</ul>';
  if(vao.length) h+='<h4>Chịu tác động từ</h4><ul>'+vao.map(function(k){ return dong(k,k[0]); }).join('')+'</ul>';
  if(ra.length) h+='<p class="vmp-nut2"><button type="button" class="tp-nut" data-kb="'+id+'" data-ch="1">Nếu tăng thì sao?</button><button type="button" class="tp-nut" data-kb="'+id+'" data-ch="-1">Nếu giảm thì sao?</button></p>';
  the.innerHTML=h; the.hidden=false;
}
/* kết quả của tình huống: 8 ngành lợi hay hại, bên dưới là cả chuỗi xếp theo bước (thay cho Sơ đồ lan truyền trên máy tính) */
function ketNganh(kq,id){ var a=kq.kq[id]; return !a?['ngoai','Ngoài chuỗi này']:a.length>1?['lan','↕ Lợi và hại đan xen']:a[0]>0?['loi','▲ Có lợi']:['hai','▼ Bất lợi']; }
function veLoi(){ var kb=st.kb; loi.hidden=!kb; if(!kb){ loi.innerHTML=''; st.loiCua=null; return; }
  if(st.loiCua!==kb){ var mo=loi.querySelector('details'), dangMo=!!(mo&&mo.open), nhom=[], kq=kb.kq, i; st.loiCua=kb; for(i=0;i<st.max;i++) nhom.push('');
    kq.buoc.forEach(function(e){ var k=CANH[e], a=kq.kq[k[1]], ket=COT[k[1]]===3?ketNganh(kq,k[1]):[a.length>1?'lan':a[0]>0?'len':'xuong',a.length>1?'chịu lực hai chiều':a[0]>0?'tăng':'giảm'];
      nhom[mucCanh(e)-1]+='<li><b>'+esc(TEN[k[0]])+' → '+esc(TEN[k[1]])+': <span class="'+ket[0]+'">'+ket[1].replace(/^\S /,'').toLowerCase()+'</span></b>'+(kq.kq[k[0]].indexOf(-1)>=0?'Khi tăng: '+esc(k[3].charAt(0).toLowerCase()+k[3].slice(1)):esc(k[3]))+'</li>'; });
    loi.innerHTML='<h3>'+esc(TEN[kb.goc])+' '+(kb.chieu>0?'tăng':'giảm')+': ngành nào lợi, ngành nào hại?</h3><ul class="vmp-ng">'+NUT.filter(function(n){ return n[2]===3; }).map(function(n){ var k=ketNganh(kq,n[0]); return '<li class="'+k[0]+'"><b>'+esc(n[1])+'</b><span>'+k[1]+'</span></li>'; }).join('')+'</ul>'
      +'<details'+(dangMo?' open':'')+'><summary>Vì sao? Xem cả chuỗi ('+kq.buoc.length+' quan hệ)</summary><div class="vmp-chuoi">'+nhom.map(function(h,b){ return '<div data-b="'+(b+1)+'"><h4>Bước '+(b+1)+'</h4><ol>'+h+'</ol></div>'; }).join('')+'</div></details>'; }
  [].forEach.call(loi.querySelectorAll('[data-b]'),function(d){ d.classList.toggle('nay',+d.getAttribute('data-b')===st.s); }); }
function veDk(){ var kb=st.kb; [].forEach.call(dk.querySelectorAll('[data-i]'),function(b){ var k=VM.KB[+b.getAttribute('data-i')]; b.setAttribute('aria-pressed',!!(kb&&kb.goc===k[1]&&kb.chieu===k[2])); });
  var m=dk.querySelector('.vmp-may'); m.hidden=!kb; if(!kb) return; m.querySelector('[data-m="chay"]').textContent=st.chay?'Tạm dừng':(st.s>=st.max?'Phát lại':'Đi theo chuỗi'); m.querySelector('.vmp-dem').textContent='Bước '+st.s+'/'+st.max;
  m.querySelector('[data-m="lui"]').disabled=st.s<=1; m.querySelector('[data-m="toi"]').disabled=st.s>=st.max; }
function dung(){ clearTimeout(st.hen); st.chay=false; }
function hen(){ clearTimeout(st.hen); if(!st.chay) return; st.hen=setTimeout(function(){ if(st.s>=st.max){ st.chay=false; veDk(); return; } st.s++; capNhat(); hen(); },1600); }
function moKb(id,chieu,tuPhat){ dung(); var kq=VM.lan(id,chieu), max=0; kq.buoc.forEach(function(e){ max=Math.max(max,kq.xa[CANH[e][0]]+1); }); if(!max) return;
  st.kb={goc:id,chieu:chieu,kq:kq}; st.max=max; st.s=1; st.chon=null; st.ghim=null; st.chay=!!tuPhat&&!GIAM; capNhat(); hen(); }
function dongKb(){ dung(); st.kb=null; st.s=0; capNhat(); }
function chon(id){ if(st.chon===id) return; st.chon=id; capNhat(); }

/* ---------- sự kiện ---------- */
dk.innerHTML='<span class="vmp-neu">Nếu:</span>'+VM.KB.map(function(k,i){ return '<button type="button" class="tp-nut" data-i="'+i+'" aria-pressed="false">'+esc(k[0])+'</button>'; }).join('')
  +'<span class="vmp-may" hidden><button type="button" class="tp-nut" data-m="lui" aria-label="Bước trước">◀</button><button type="button" class="tp-nut vmp-chay" data-m="chay">Đi theo chuỗi</button><button type="button" class="tp-nut" data-m="toi" aria-label="Bước sau">▶</button><b class="vmp-dem"></b><button type="button" class="tp-nut" data-m="het">Xem hết</button><button type="button" class="tp-nut" data-m="xoa">Bỏ tình huống</button></span>';
dk.addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; var i=b.getAttribute('data-i'), m=b.getAttribute('data-m');
  if(i!==null){ var k=VM.KB[+i]; if(st.kb&&st.kb.goc===k[1]&&st.kb.chieu===k[2]) dongKb(); else moKb(k[1],k[2],true); return; }
  if(m==='xoa') return dongKb(); if(!st.kb) return;
  if(m==='lui'){ dung(); st.s=Math.max(1,st.s-1); } else if(m==='toi'){ dung(); st.s=Math.min(st.max,st.s+1); } else if(m==='het'){ dung(); st.s=st.max; }
  else if(m==='chay'){ if(st.chay) dung(); else { if(st.s>=st.max) st.s=1; st.chay=true; capNhat(); hen(); return; } }
  capNhat(); });
the.addEventListener('click',function(e){ var b=e.target.closest('button[data-kb]'); if(b) moKb(b.getAttribute('data-kb'),+b.getAttribute('data-ch'),true); });
ve.addEventListener('pointerover',function(e){ if(e.pointerType==='touch'||st.ghim) return; var a=e.target.closest('a[data-id]'); if(a) chon(a.getAttribute('data-id')); });
ve.addEventListener('pointerleave',function(){ if(!st.ghim&&st.chon){ st.chon=null; capNhat(); } });
ve.addEventListener('focusin',function(e){ var a=e.target.closest('a[data-id]'); if(a) chon(a.getAttribute('data-id')); });
ve.addEventListener('click',function(e){ var a=e.target.closest('a[data-id]'); if(!a){ if(st.ghim){ st.ghim=null; st.chon=null; capNhat(); } return; } var id=a.getAttribute('data-id'); if(CAU[id][5]) return;   /* nhóm ngành: mở trang ngành */
  e.preventDefault(); if(st.ghim===id){ st.ghim=null; } else { st.ghim=id; st.chon=null; chon(id); } });
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&(st.kb||st.ghim||st.chon)&&goc.contains(document.activeElement)){ st.ghim=null; st.chon=null; if(st.kb) dongKb(); else capNhat(); } });

/* ---------- dựng: chỉ khi đủ rộng; hẹp hơn thì ẩn khối ---------- */
var T_VE=0, W_CU=0;
/* có bản đồ thì ẩn Sơ đồ lan truyền (cùng nội dung); màn hình hẹp không có bản đồ thì sơ đồ hiện như cũ (Hưng duyệt 31/12/2026) */
function hienBanDo(co){ goc.hidden=!co; var sd=document.getElementById('vm-so-do'); if(sd) sd.hidden=co; }
function dungKhoi(lai){ var mn=goc.closest('main')||goc.parentNode, du=RONG.matches&&mn.clientWidth>=640; hienBanDo(du); if(!du){ st.ve=false; return; }
  var w=ve.clientWidth; if(st.ve&&!lai&&Math.abs(w-W_CU)<2) return; var t=performance.now(); W_CU=w; veHinh(); st.ve=true; capNhat(); ve.getBoundingClientRect(); T_VE=performance.now()-t;
  window.ITCC_VMP={mo:function(id,chieu){ moKb(id,chieu,true); goc.scrollIntoView({block:'start'}); var b=dk.querySelector('.vmp-chay'); if(b) b.focus({preventScroll:true}); },phan_tu:ve.querySelectorAll('svg *').length,ve_ms:+T_VE.toFixed(1),lo:NUT.length,day:DUONG.filter(Boolean).length,bac:NUT.map(function(n){ return n[0]+':'+xep(n[0]).b; }).join(' ')}; }
VM.tai.then(function(d){ (d.chi_so||[]).forEach(function(c){ SO[c.id]=c; }); var hen2; dungKhoi(true);
  addEventListener('resize',function(){ clearTimeout(hen2); hen2=setTimeout(function(){ dungKhoi(false); },150); }); }).catch(function(){ hienBanDo(false); });
})();
