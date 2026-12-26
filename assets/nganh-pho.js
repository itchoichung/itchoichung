/* Khối "Thành phố 18 ngành" trên nganh.html (dac-ta/thanh-pho-nganh.md). build/nganh_pho.py chép file này sang assets/nganh-pho.js.
   Số liệu nằm trong <script type="application/json" id="tp-so"> do build chèn. Màu khai ở token_css.MAU_PHO và nganh_pho.css. */
(function(){
'use strict';
var goc=document.getElementById('tp'), kho=document.getElementById('tp-so');
/* MUON: trang không có khối thành phố nhưng có khối #vmp (bản đồ vĩ mô, dac-ta/vi-mo-thanh-pho.md) thì chỉ cho mượn phần dựng lô qua window.ITCC_VE, không vẽ gì */
var MUON=!goc&&!!document.getElementById('vmp'); if((!goc||!kho)&&!MUON) return;
var SO=MUON?{ds:[],ngay:''}:JSON.parse(kho.textContent), DS=SO.ds, NGAY=SO.ngay, WEB='';
/* THI: chế độ thị trấn của một ngành (dac-ta/thi-tran-nganh.md): mỗi phần tử DS là một mã {ten: mã, trang, canh của ngành, o, dl: điểm lợi nhuận −2..+2, lv: lợi nhuận 4 quý so cùng kỳ (%), p, vh, gt, tk, nn5}. NEO: khu ở thành phố dẫn tới thị trấn */
var THI=SO.kieu==='tt', NEO=THI?'':'#tp', TEN_MA='', CO_BIEN=0;
/* DS: mỗi ngành {ten, trang, canh, o:[cột,hàng trên lưới đảo], pha, lv: lãi cốt lõi 4 quý so cùng kỳ (%), p: % giá 1 phiên, 1 tuần, 1 tháng, 3 tháng,
   vh: vốn hóa (tỷ đồng), gt: giá trị giao dịch phiên (tỷ đồng), tk: giao dịch phiên so bình quân 20 phiên trước (%), nn5: khối ngoại mua trừ bán 5 phiên (tỷ đồng), ma: 3 mã lớn nhất và % phiên} */
var PHA={tv:['Thịnh vượng','var(--bn-tot)',2],ph:['Phục hồi','var(--bn-1)',1],hn:['Hạ nhiệt','var(--bn-4)',-1],kk:['Khó khăn','var(--bn-xau)',-2]}, THU_PHA=['kk','hn','ph','tv'];
var KHUNG; function datNgay(n){ NGAY=n; KHUNG=[['1 phiên','Phiên '+NGAY,3],['1 tuần','1 tuần đến '+NGAY,7],['1 tháng','1 tháng đến '+NGAY,12],['3 tháng','3 tháng đến '+NGAY,20]]; } datNgay(NGAY);
var BAC=[['Bùng nổ','từ +5 điểm','M0 -6.2l1.8 4l4.4 .5l-3.3 3l.9 4.3l-3.8 -2.2l-3.8 2.2l.9 -4.3l-3.3 -3l4.4 -.5z'],['Khỏe','+2 đến +4','M-4.6 1.2l4.6 -5.6l4.6 5.6h-2.8v4h-3.6v-4z'],['Bình thường','−1 đến +1','M-4.6 -1.5h9.2v3h-9.2z'],['Suy yếu','−4 đến −2','M-4.6 -1.2l4.6 5.6l4.6 -5.6h-2.8v-4h-3.6v4z'],['Khủng hoảng','từ −5 điểm','M1.4 -6.4l-5.4 7.2h3.2l-1.4 5.6l6 -7.8h-3.5z']];
var PP=13, G=3, LE=.45, NANG=.6, BIEN_N=0, BIEN_MAX=9, KB4={gian_khoan:1,bao_hiem:1,rung_cs:1,san_gd:1,ngan_hang:1,trai_heo:1,tai_tao:1};
var st={k:0,chon:-1,kieu:'',rong:null,ep:{}}, KB=[-606,20,1438,620], KN=['1D','1W','1M','3M'], GIAM=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- số ---------- */
function so(v,n){ return Math.abs(v).toFixed(n).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.'); }
function dau(v,n){ n=n===undefined?1:n; v=+(+v).toFixed(n); return (v>0?'+':v<0?'−':'')+so(v,n); }
function pt(v){ return '<span class="'+(v>0?'len':v<0?'xuong':'')+'">'+dau(v,1)+'%</span>'; }
function vh(v){ return v>=1e6?so(v/1e6,2)+' triệu tỷ':so(v/1e3,0)+' nghìn tỷ'; }
function ic(b){ return '<svg class="ic b'+b+'" viewBox="-8 -8 16 16" aria-hidden="true"><path d="'+BAC[b][2]+'"/></svg>'; }
function chip(b){ return '<span class="chip b'+b+'">'+ic(b)+BAC[b][0]+'</span>'; }

/* ---------- xếp bậc: điểm = giá 1 tuần (−1..+1) + 1 tháng (−2..+2) + 3 tháng (−2..+2) + pha (−2..+2) ---------- */
function nac(v,a,b){ return v>=b?2:v>=a?1:v<=-b?-2:v<=-a?-1:0; }
var MAU_LN={'2':'var(--bn-tot)','1':'var(--bn-1)','0':'var(--muc-3)','-1':'var(--bn-4)','-2':'var(--bn-xau)'};
function mauCo(d){ return THI?MAU_LN[d.dl]:PHA[d.pha][1]; }
function xepBac(d){ var c=[d.p[1]>=3?1:d.p[1]<=-3?-1:0,nac(d.p[2],3,7),nac(d.p[3],5,12),THI?d.dl:PHA[d.pha][2]], s=c[0]+c[1]+c[2]+c[3];
  return {s:s,ct:c,b:s>=5?0:s>=2?1:s>=-1?2:s>=-4?3:4}; }
DS.forEach(function(d){ d.x=xepBac(d); });
function bac(i){ return st.ep[i]!==undefined?st.ep[i]:DS[i].x.b; }

/* ---------- phép chiếu: u sang phải-xuống, v sang trái-xuống, w lên ---------- */
var C=10,Z=11,B=2,TAT=0;
function f1(n){ return Math.round(n*10)/10; }
function P(u,v,w){ return [f1((u-v)*C),f1((u+v)*C/2-(w||0)*Z)]; }
function ds(a){ return a.map(function(p){ return P(p[0],p[1],p[2]).join(','); }).join(' '); }
function da(a,c){ return '<polygon class="'+c+'" points="'+ds(a)+'"/>'; }
function net(a,c){ return '<polyline class="'+c+'" points="'+ds(a)+'"/>'; }
function hop(u,v,du,dv,h,m,z){ z=z||0; var t=z+h,s='';
  if(!z&&h>=.9){ var k=Math.min(3,h*.42); s=da([[u+du,v],[u+du+k,v+k*.3],[u+du+k,v+dv+k*.3],[u+k,v+dv+k*.3],[u,v+dv],[u+du,v+dv]],'bg'); }
  return s+da([[u,v+dv,z],[u+du,v+dv,z],[u+du,v+dv,t],[u,v+dv,t]],m+' l')+da([[u+du,v+dv,z],[u+du,v,z],[u+du,v,t],[u+du,v+dv,t]],m+' r')+da([[u,v,t],[u+du,v,t],[u+du,v+dv,t],[u,v+dv,t]],m+' t'); }
function phang(u,v,du,dv,c,z){ z=z||0; return da([[u,v,z],[u+du,v,z],[u+du,v+dv,z],[u,v+dv,z]],c); }
function mai(u,v,du,dv,z,hr,m,doc,tuong){ tuong=tuong||'a';
  if(doc) return da([[u,v,z],[u,v+dv,z],[u+du/2,v+dv,z+hr],[u+du/2,v,z+hr]],m+' t')+da([[u+du,v,z],[u+du,v+dv,z],[u+du/2,v+dv,z+hr],[u+du/2,v,z+hr]],m+' r')+da([[u,v+dv,z],[u+du,v+dv,z],[u+du/2,v+dv,z+hr]],tuong+' l');
  return da([[u,v,z],[u+du,v,z],[u+du,v+dv/2,z+hr],[u,v+dv/2,z+hr]],m+' t')+da([[u,v+dv,z],[u+du,v+dv,z],[u+du,v+dv/2,z+hr],[u,v+dv/2,z+hr]],m+' l')+da([[u+du,v,z],[u+du,v+dv,z],[u+du,v+dv/2,z+hr]],tuong+' r'); }
/* cửa sổ một mặt gộp thành tối đa 2 path (sáng, tắt). TAT: 0 sáng hết, .5 tắt một nửa, 1 tắt hết */
function cs(f,u,v,du,dv,z,h,c,r,cl){ var L=f==='l'?du:dv,cw=L/c,ch=h/r,d='',e='';
  function q(s,t){ var p=f==='l'?P(u+s,v+dv,z+t):P(u+du,v+dv-s,z+t); return p[0]+' '+p[1]; }
  for(var i=0;i<c;i++) for(var j=0;j<r;j++){ var s0=(i+.2)*cw,s1=(i+.8)*cw,t0=(j+.28)*ch,t1=(j+.74)*ch,k='M'+q(s0,t0)+'L'+q(s1,t0)+'L'+q(s1,t1)+'L'+q(s0,t1)+'Z';
    if(!cl&&(TAT===1||(TAT===.5&&(i*7+j*3)%2))) e+=k; else d+=k; }
  return (d?'<path class="'+(cl||(B===0?'w s':'w'))+' '+f+'" d="'+d+'"/>':'')+(e?'<path class="wt '+f+'" d="'+e+'"/>':''); }
function cs2(u,v,du,dv,z,h,c,r,cl){ return cs('l',u,v,du,dv,z,h,c,r,cl)+cs('r',u,v,du,dv,z,h,c,r,cl); }
function mat(f,u,v,du,dv,z,a,cl){ return '<polygon class="'+cl+'" points="'+a.map(function(p){ return (f==='l'?P(u+p[0],v+dv,z+p[1]):P(u+du,v+dv-p[0],z+p[1])).join(','); }).join(' ')+'"/>'; }
function tru(u,v,r,h,m,z,mt){ z=z||0; var p=P(u,v,z),t=P(u,v,z+h),rx=f1(r*C*1.414),ry=f1(rx/2),x=p[0];
  return '<path class="'+m+' l" d="M'+(x-rx)+' '+t[1]+'V'+p[1]+'A'+rx+' '+ry+' 0 0 0 '+(x+rx)+' '+p[1]+'V'+t[1]+'Z"/><path class="'+m+' r" d="M'+f1(x+rx*.25)+' '+t[1]+'V'+f1(p[1]+ry*.968)+'A'+rx+' '+ry+' 0 0 0 '+(x+rx)+' '+p[1]+'V'+t[1]+'Z"/><ellipse class="'+(mt||m)+' t" cx="'+x+'" cy="'+t[1]+'" rx="'+rx+'" ry="'+ry+'"/>'; }
function non(u,v,r,h,m,z){ var p=P(u,v,z||0),rx=f1(r*C*1.414),ry=f1(rx/2),x=p[0],y=p[1],a=f1(y-h*Z);
  return '<path class="'+m+' l" d="M'+(x-rx)+' '+y+'L'+x+' '+a+'L'+(x+rx)+' '+y+'A'+rx+' '+ry+' 0 0 1 '+(x-rx)+' '+y+'Z"/><path class="'+m+' r" d="M'+x+' '+a+'L'+(x+rx)+' '+y+'A'+rx+' '+ry+' 0 0 1 '+f1(x+rx*.2)+' '+f1(y+ry*.98)+'Z"/>'; }
function cau(u,v,r,z,m){ var p=P(u,v,z),R=f1(r*C*1.25); return '<circle class="'+m+' l" cx="'+p[0]+'" cy="'+p[1]+'" r="'+R+'"/><path class="'+m+' r" d="M'+p[0]+' '+(p[1]-R)+'A'+R+' '+R+' 0 0 1 '+p[0]+' '+(p[1]+R)+'A'+f1(R*.45)+' '+R+' 0 0 0 '+p[0]+' '+(p[1]-R)+'Z"/>'; }
function day(a,c){ return net(a,'day'+(c?' '+c:'')); }
function sp(u,v,z,trong,s,cl){ var p=P(u,v,z||0); return '<g transform="translate('+p[0]+' '+p[1]+')'+(s&&s!==1?' scale('+s+')':'')+'">'+(cl?'<g class="'+cl+'">'+trong+'</g>':trong)+'</g>'; }
/* cây, người, biển, xe, hiệu ứng */
function cay(u,v,s,m){ s=s||1; return day([[u,v,0],[u,v,.5*s]],'nau')+non(u,v,.5*s,1.5*s,m||'g',.3*s); }
function caytron(u,v,s,m){ s=s||1; return day([[u,v,0],[u,v,1.1*s]],'nau')+cau(u,v,.55*s,1.5*s,m||'g'); }
function caykho(u,v,s){ s=s||1; return sp(u,v,0,'<path class="day nau" style="stroke-width:1.5" d="M0 0v-15M0 -8l-6 -6M0 -10l6 -5M0 -15l-3 -5M0 -15l4 -4"/>',s); }
function codai(u,v){ return sp(u,v,0,'<path class="cd" d="M-4 0l-1 -5l2.5 3l1 -6.5l1.5 6l2.5 -4l-.5 6.500z"/>'); }
function nguoi(u,v,m,z){ var p=P(u,v,z||0),x=p[0],y=p[1]; return '<path class="ao '+(m||'')+'" d="M'+f1(x-1.6)+' '+y+'v-5.200q1.6 -1.5 3.2 0v5.200z"/><circle class="da" cx="'+x+'" cy="'+f1(y-7.5)+'" r="2"/>'; }
function hang(u,v,n,du,dv,ms){ var s='',M=ms||['x','d','v','','t','l']; for(var i=0;i<n;i++) s+=nguoi(u+i*du,v+i*dv,M[i%M.length]); return s; }
function bien(u,v,z,t,cl,cot){ if(BIEN_N++>=BIEN_MAX) return ''; var p=P(u,v,z||0),w=t.length*4.9+9,x=p[0],y=p[1]-(cot===undefined?11:cot); return '<path class="cot cb" d="M'+x+' '+p[1]+'V'+y+'"/><rect class="bn '+(cl||'')+'" x="'+f1(x-w/2)+'" y="'+f1(y-12)+'" width="'+f1(w)+'" height="12" rx="2.500"/><text class="bt" x="'+x+'" y="'+f1(y-3.3)+'">'+t+'</text>'; }
function bienNha(u,v,du,dv,z,dong,nen,co,chu,them){ if(THI) return ''; if(TEN_MA){ CO_BIEN=1; dong=[TEN_MA]; nen='#fff'; chu='#1B1F27'; them=''; co=TEN_MA.length>3?8:10; } var p=P(u+du/2,v+dv,z), w=Math.max.apply(0,dong.map(function(t){ return t.length; }))*co*.62+5, h=dong.length*(co+1.5)+2.5;
  return '<g transform="matrix(1 .5 0 1 '+p[0]+' '+p[1]+')"><rect x="'+f1(-w/2)+'" y="'+f1(-h)+'" width="'+f1(w)+'" height="'+f1(h)+'" rx="1.5" style="fill:'+nen+';stroke:'+(chu||'#fff')+';stroke-width:.6"/>'+dong.map(function(t,i){ return '<text class="bt" y="'+f1(-h+(i+1)*(co+1.5)-.6)+'" style="font-size:'+co+'px;letter-spacing:0'+(chu?';fill:'+chu:'')+'">'+t+'</text>'; }).join('')+(them||'')+'</g>'; }
function trom(u,v,s,k){ k=k||1; return sp(u,v,0,'<ellipse class="bg" cx="'+(k*3)+'" cy="1" rx="10" ry="3"/><path style="fill:#C9963F;stroke:#8A5A16;stroke-width:.600" d="M'+(k*4)+' -1q'+(k*9)+' 1 '+(k*8)+' -6q'+(-k*1)+' -5 '+(-k*4)+' -7l'+(k*1.5)+' -2.500l'+(-k*4)+' .300l'+(-k*.5)+' 2.400q'+(-k*5)+' 4 '+(-k*4)+' 12z"/><text class="bt" x="'+(k*8)+'" y="-3.500" style="font-size:6px;fill:#6B4200">đ</text>'
  +'<path class="den" d="M-2.800 0v-4h2.300v4zM.500 0v-4h2.300v4z"/><path class="ao" style="fill:#fff" d="M-3.300 -3.500v-7q3.300 -2.600 6.600 0v7z"/><path class="day" style="stroke:#15181E;stroke-width:1.300" d="M-3.300 -5h6.600M-3.300 -7.600h6.600M-3 -10h6"/><circle class="da" cy="-14" r="3.300"/><path class="den" d="M-3.300 -14.600a3.300 3.300 0 0 1 6.600 0z"/><path class="den" d="M-3.400 -14.800h6.800v2.200h-6.800z"/><circle cx="-1.300" cy="-13.700" r=".700" fill="#fff"/><circle cx="1.300" cy="-13.700" r=".700" fill="#fff"/>',s,'lac'); }
function oto(u,v,m){ return hop(u,v,1.3,.7,.42,m||'a')+hop(u+.3,v+.08,.62,.54,.3,'k',.42); }
function xt(u,v,m,cab){ return hop(u,v,1.5,.8,.85,m||'a')+hop(u+1.55,v+.05,.6,.7,.6,cab||'b'); }
function xecs(u,v){ var p=P(u+.6,v+.35,.8); return oto(u,v,'a')+mat('l',u,v,1.3,.7,0,[[0,.12],[1.3,.12],[1.3,.3],[0,.3]],'x l')+'<circle class="nhay" cx="'+(p[0]-2.5)+'" cy="'+p[1]+'" r="2.200"/><circle class="nhay x" cx="'+(p[0]+2.5)+'" cy="'+p[1]+'" r="2.200"/>'; }
function khoi(u,v,z,n,cl,r){ var p=P(u,v,z),s=''; n=n||3; r=r||5; for(var i=0;i<n;i++) s+='<circle class="khoi'+(cl?' '+cl:'')+'" cx="'+f1(p[0]+(i%2?3:-2)*(i?1:0))+'" cy="'+f1(p[1]-5-i*r*1.5)+'" r="'+f1(r+i*1.2)+'" style="animation-delay:-'+f1(i*4.5/n)+'s"/>'; return s; }
function lua(u,v,z,s){ return sp(u,v,z,'<path class="l1" d="M0 0c-8 -5 -5 -10 -1.500 -17c1 4 3 5 4 2c5 6 6 11 -2.500 15z"/><path class="l2" d="M0 -1c-3 -3 -2 -6 0 -9c2 3 3 6 0 9z"/>',s||1); }
function no(u,v,z,s){ var d='',i,a,r; for(i=0;i<16;i++){ a=i*Math.PI/8; r=i%2?6:13; d+=(i?'L':'M')+f1(Math.cos(a)*r)+' '+f1(Math.sin(a)*r); } return sp(u,v,z,'<path class="no" d="'+d+'Z"/>',s||1); }
function phao(u,v,z,m,tre){ var p=P(u,v,z),d=''; for(var i=0;i<10;i++){ var a=i*Math.PI/5; d+='M'+f1(p[0]+Math.cos(a)*4)+' '+f1(p[1]+Math.sin(a)*4)+'L'+f1(p[0]+Math.cos(a)*13)+' '+f1(p[1]+Math.sin(a)*13); } return '<path class="phao '+(m||'')+'" style="animation-delay:-'+(tre||0)+'s" d="'+d+'"/>'; }
function may(u,v,z,s,cl){ return sp(u,v,z,'<path class="may '+(cl||'')+'" d="M-16 0a7 7 0 0 1 3 -13a10 10 0 0 1 18 -3a8 8 0 0 1 9 16z"/>',s||1); }
function mua(u,v,z,n){ var p=P(u,v,z),d=''; for(var i=0;i<n;i++) d+='M'+f1(p[0]-22+i*46/n)+' '+(p[1]+(i%2)*5)+'l-6 26'; return '<path class="mua" d="'+d+'"/>'; }
function set(u,v,z,s){ return sp(u,v,z,'<path class="set nhap" d="M2 0l-8 14h5l-4 13l11 -17h-5l5 -10z"/>',s||1); }
function tien(u,v,n){ return tru(u,v,.3,.13*n,'v'); }
function ruoi(u,v,z){ var p=P(u,v,z),s=''; [[-6,-3],[4,-8],[9,-2],[-1,-11]].forEach(function(q,i){ s+='<circle class="ruoi lac" style="animation-delay:-'+i*.6+'s" cx="'+(p[0]+q[0])+'" cy="'+(p[1]+q[1])+'" r=".900"/>'; }); return s; }
var CO_DANG=['l12 4l-12 4z','h12v8h-12z','h13l-4 4l4 4h-13z','l11 2.500l-11 2.500zm0 6l11 2.500l-11 2.500z'];
function co(a,k,sao){ var p=P(a[0],a[1],a[2]); return '<path class="cot" d="M'+p[0]+' '+p[1]+'v-19"/><path class="co" d="M'+p[0]+' '+(p[1]-19)+CO_DANG[(k||0)%4]+'"/>'+(sao?'<path class="vang" transform="translate('+p[0]+' '+f1(p[1]-26)+')" d="'+BAC[0][2]+'"/>':''); }
function bongbong(a,b){ var p=P(a[0],a[1],a[2]); return '<g transform="translate('+(p[0]+2)+' '+(p[1]-40)+')"><g class="bb nhun b'+b+'"><path style="fill:var(--cb)" d="M-4 9l4 7l4 -7z"/><circle r="10.500"/><path transform="scale(1.250)" d="'+BAC[b][2]+'"/></g></g>'; }
/* Xe chạy theo làn. tr: trục đường 'u' hoặc 'v'; sg: +1 chạy về phía trục tăng (phía người xem), -1 ngược lại; tọa độ dọc xe tính theo hướng chạy. */
var XE_CAO={bus:1,cont:1,bon:1,ben:1,tai:1}, XE_NGANH={ngan_hang:['oto','may'],san_gd:['oto','may'],bao_hiem:['oto','may'],chung_cu:['oto','may','bus'],kcn:['cont','oto'],cong_trinh:['ben','tai'],can_thep:['tai','ben'],hoa_chat:['bon','tai'],gian_khoan:['bon','oto'],tai_tao:['oto','tai'],rung_cs:['tai','may'],trai_heo:['tai','may'],cua_hang:['may','oto','bus'],nha_may_tp:['tai','may'],dc:['oto','may'],may_bay:['bus','oto'],cang:['cont','tai'],ao_ca:['tai','may']};
function xeLan(loai,tr,sg,m){ var ph=[],banh,w=.5,tru=-.95,sau='';
  function q(a,ng,z){ return tr==='u'?P(sg*a,ng,z):P(ng,sg*a,z); }
  var cab=[[.42,.95,.5,.26,m,.12],[.5,.95,.46,.2,'k',.38],[.5,.95,.46,.05,m,.58]];
  if(loai==='may'){ ph=[[-.24,.24,.14,.16,'b',.1]]; banh=[-.2,.2]; w=.14; tru=-.24; var c=q(0,0,.26); sau='<path class="ao '+m+'" d="M'+f1(c[0]-1.3)+' '+c[1]+'v-3.600q1.3 -1.2 2.6 0v3.600z"/><circle class="da" cx="'+c[0]+'" cy="'+f1(c[1]-5.2)+'" r="1.500"/>'; }
  else if(loai==='oto'){ ph=[[-.6,.6,.5,.2,m,.1],[-.38,.22,.44,.2,'k',.3],[-.38,.22,.44,.05,m,.5]]; banh=[-.36,.36]; tru=-.6; }
  else if(loai==='bus'){ ph=[[-.95,.95,.52,.2,m,.1],[-.9,.9,.5,.26,'k',.3],[-.95,.95,.52,.08,m,.56]]; banh=[-.6,.6]; w=.52; }
  else { banh=[-.7,-.45,.68];
    if(loai==='cont') ph=[[-.95,.36,.5,.56,m,.16]].concat(cab.map(function(x){ x=x.slice(); if(x[4]===m) x[4]='a'; return x; }));
    else if(loai==='bon') ph=[[-.95,.36,.5,.08,'b',.12],[-.95,.36,.44,.42,'a',.2],[-.42,-.2,.16,.06,'b',.62]].concat(cab);
    else if(loai==='ben'){ ph=[[-.9,.36,.5,.3,'v',.14]].concat(cab); sau=tr==='u'?non(sg*-.27,0,.2,.28,'nau',.44):non(0,sg*-.27,.2,.28,'nau',.44); }
    else ph=[[-.9,.36,.5,.5,'a',.14]].concat(cab); }
  var s=ph.map(function(x,i){ return [Math.min(sg*x[0],sg*x[1]),i,x]; }).sort(function(a,b){ return a[0]-b[0]||a[1]-b[1]; }).map(function(o){ var x=o[2],a=o[0],L=x[1]-x[0];
    return tr==='u'?hop(a,-x[2]/2,L,x[2],x[3],x[4],x[5]):hop(-x[2]/2,a,x[2],L,x[3],x[4],x[5]); }).join('')+sau;
  banh.forEach(function(a){ var c=q(a,w/2,.1); s+='<circle class="bx" cx="'+c[0]+'" cy="'+c[1]+'" r="'+(loai==='may'?1.1:1.5)+'"/>'; });
  if(loai!=='may'){ var E=sg>0?.95:-tru, cuoi=loai==='oto'?(sg>0?.6:.6):E; [-.3,.3].forEach(function(k){ var c=tr==='u'?P(cuoi,k*w,.24):P(k*w,cuoi,.24); s+='<circle class="'+(sg>0?'dx':'dx h')+'" cx="'+c[0]+'" cy="'+c[1]+'" r=".900"/>'; }); }
  return s; }
/* khung nhà dở, cần cẩu tháp, máy bay, heo, bò */
function khungnha(u,v,w,n,m,kinh,z0){ var s='',c=[[u,v],[u+w-.36,v],[u,v+w-.36],[u+w-.36,v+w-.36]];
  for(var k=0;k<n;k++){ var z=(z0||0)+k*1.2; c.forEach(function(p){ s+=hop(p[0],p[1],.36,.36,1,m||'b',z); });
    if(k<kinh) s+=mat('l',u,v,w,w,z,[[.4,.1],[w-.4,.1],[w-.4,.95],[.4,.95]],'k l')+mat('r',u,v,w,w,z,[[.4,.1],[w-.4,.1],[w-.4,.95],[.4,.95]],'k r');
    s+=hop(u-.1,v-.1,w+.2,w+.2,.2,'a',z+1); }
  return s; }
function cauthap(u,v,M,L,gay){ var s=hop(u,v,.42,.42,M,'v');
  if(gay) return s+da([[u+.2,v+.2,M+.15],[u-L*.72,v+.2,M-3.3],[u-L*.72,v+.2,M-3.75],[u+.2,v+.2,M-.45]],'v l')+day([[u-.3,v+.2,M-.5],[u-.8,v+.2,M-.33],[u-1.3,v+.2,M-1.15],[u-1.8,v+.2,M-.95],[u-2.3,v+.2,M-1.8],[u-2.8,v+.2,M-1.55],[u-3.2,v+.2,M-2.35]])+day([[u-L*.72+.1,v+.2,M-3.7],[u-L*.72+.1,v+.2,M-5.2]])+hop(u-L*.72-.15,v,.5,.4,.3,'v',M-5.5)+hop(u+.4,v,1.1,.42,.6,'b',M-.2)+sp(u,v,M+.3,'<path class="set nhap" d="M-8 -12l-6 7h4l-3 6l8 -8h-4z"/>',1.7)+hop(u-L-.4,v+4.6,L+.6,.34,.3,'v',0)+da([[u-L-.4,v+4.94,.3],[u+.2,v+4.94,.3],[u+.2,v+4.94,1.2],[u-L+.6,v+4.94,.3]],'v l')+day([[u-L+.2,v+4.94,.3],[u-L+1.4,v+4.94,.9],[u-L+2.2,v+4.94,.3],[u-L+3.2,v+4.94,.9],[u-L+4,v+4.94,.3]]);
  return s+hop(u-L,v+.06,L+.5,.3,.28,'v',M)+hop(u+.4,v,1.2,.42,.6,'b',M-.2)+day([[u-L+1,v+.2,M],[u-L+1,v+.2,M-1.6]])+hop(u-L+.75,v,.5,.4,.3,'v',M-1.9)+day([[u+.2,v+.2,M+1],[u-L+.5,v+.2,M+.28]])+day([[u+.2,v+.2,M],[u+.2,v+.2,M+1]]); }
function mb(u,v,z,cl,m){ m=m||'a'; return '<g'+(cl?' class="'+cl+'"':'')+'>'+da([[u+.9,v-1.25,z],[u+1.35,v-1.25,z],[u+1.75,v,z],[u+1.35,v+1.25,z],[u+.9,v+1.25,z],[u+1.15,v,z]],m==='bat'?'bat':m+' r')+da([[u,v-.5,z],[u+.3,v-.5,z],[u+.5,v,z],[u+.3,v+.5,z],[u,v+.5,z]],m==='bat'?'bat':m+' r')+da([[u,v-.2,z],[u+2.3,v-.2,z],[u+2.75,v,z],[u+2.3,v+.2,z],[u,v+.2,z]],m==='bat'?'bat':m+' t')+da([[u,v,z],[u+.6,v,z],[u,v,z+.65]],m==='bat'?'bat':'d l')+'</g>'; }
function heo(u,v,chet,s){ return sp(u,v,.2,chet?'<path class="day" style="stroke:#C96A80;stroke-width:1.700" d="M-2.500 -2.500l-.800 -3.500M-.500 -3l-.300 -3.500M1.800 -3l.300 -3.500M3.800 -2.500l.800 -3.500"/><ellipse class="heo" rx="5.800" ry="3.200" stroke="#C96A80" stroke-width=".500"/><circle class="heo2" cx="-6.300" cy=".300" r="2.700"/><path class="day" style="stroke-width:.800" d="M-7.600 -.800l1.300 1.300M-6.300 -.800l-1.300 1.300"/><path d="M-5.200 1.500q.800 1.800 1.600 .200" fill="#E5343A"/>'
  :'<path class="day" style="stroke:#DD8497;stroke-width:1.300" d="M-3 2v3M3 2v3"/><ellipse class="heo" rx="5.500" ry="3.500"/><circle class="heo" cx="5" cy="-1" r="2.700"/><ellipse class="heo2" cx="7" cy="-.500" rx="1.300" ry="1"/><path class="heo2" d="M3.500 -3l1 -2.200l1.200 2z"/><circle class="den" cx="5.300" cy="-1.700" r=".450"/>',s||1); }
function bo(u,v,gay){ return sp(u,v,.2,'<path class="day" style="stroke-width:1.200" d="M-5 '+(gay?0:1)+'v4M-2.500 1v4M2.500 1v4M5 1v4"/><rect class="bo" x="-7" y="'+(gay?-3.5:-5)+'" width="14" height="'+(gay?4.5:7)+'" rx="2.500"/><circle class="den" cx="-2.500" cy="-2" r="1.600"/><circle class="den" cx="2.500" cy="-.500" r="1.200"/><rect class="bo" x="6" y="-7.500" width="5" height="4.500" rx="1.800"/><path class="day" style="stroke-width:.800" d="M7 -7.500l-1 -1.800M10 -7.500l1 -1.800"/>',1.15); }

/* ---------- 18 khu: toạ độ trong khu 0..10; H = chiều cao công trình chính; b = bậc (0 Bùng nổ … 4 Khủng hoảng); o = vẽ riêng (ô phóng to).
   Chỉ dựng cảnh của bậc hiện tại. Trả [hình, đỉnh cắm cờ] ---------- */
var NG=[8,6,4,2,0];
/* phóng đại bậc xấu: lớp phủ cỡ cả khu. Khủng hoảng = tận thế riêng theo kiểu của ngành, Suy yếu = mây xám, mưa nhẹ, khói mỏng */
var TT={ngan_hang:'sap',san_gd:'dien',bao_hiem:'ngap',chung_cu:'sap',kcn:'chay',cong_trinh:'sap',can_thep:'chay',hoa_chat:'doc',gian_khoan:'chay',tai_tao:'dien',rung_cs:'chay',trai_heo:'doc',cua_hang:'chay',nha_may_tp:'doc',dc:'dien',may_bay:'chay',cang:'ngap',ao_ca:'doc'};
function cot(u,v,z,n,cl,r){ var p=P(u,v,z),s=''; for(var i=0;i<n;i++) s+='<circle class="khoi '+cl+'" cx="'+f1(p[0]+i*2.2+(i%2?2.5:-2.5))+'" cy="'+f1(p[1]-4-i*r*1.25)+'" r="'+f1(r+i*1.5)+'" style="animation-delay:-'+f1(i*4.5/n)+'s"/>'; return s; }
function nut(a){ var d=''; a.forEach(function(q){ for(var k=0;k<q.length;k+=2){ var t=P(q[k],q[k+1]); d+=(k?'L':'M')+t[0]+' '+t[1]; } }); return '<path class="nut" d="'+d+'"/>'; }
function vung(u,v,rx,cl){ var p=P(u,v); return '<ellipse class="'+cl+'" cx="'+p[0]+'" cy="'+p[1]+'" rx="'+rx+'" ry="'+f1(rx/2)+'"/>'; }
function tanThe(canh,b,H){ var k=TT[canh]||'chay', zc=Math.min(Math.max(H,3.2)+2,7.5), tr, sa;
  if(b===3) return [phang(0,0,10,10,'tt3'), may(6,4.4,zc,1.4,'xam')+mua(6,4.4,zc-.6,5)+khoi(2.2,7.6,1.2,3,'',3)];
  if(b!==4) return ['',''];
  tr=phang(0,0,10,10,'tt4')+nut([[.4,6,2.2,5.2,3,6.4,4.6,5.6,5.4,7.2],[5,9.6,6.2,8.2,7.6,8.8,9.6,7],[6.4,.4,7.2,2,8.6,2.4,9.6,4.2],[1,2.6,2.4,3.4,2,4.6]]);
  sa=may(4.6,4.2,zc+.6,2.2,'den')+may(7.6,5.6,zc-.6,1.5,'den');
  if(k==='chay') sa+=lua(2,8.4,.2,1.6)+lua(8.4,6.6,.2,1.4)+lua(5.6,9,.2,1.1)+cot(2,8.2,1.6,6,'den',6)+cot(8.2,6.4,1.4,5,'den',5);
  else if(k==='doc'){ tr+=vung(2.6,8,15,'vd')+vung(7.6,6.6,11,'vd')+vung(5.2,9.2,7,'vd'); sa+=cot(2.4,8,.4,6,'doc',6)+cot(7.8,6.4,.4,5,'doc',5); }
  else if(k==='ngap'){ tr+=phang(0,0,10,10,'ngap',.3); sa+=mua(4.2,3,zc+.2,9)+mua(7.4,4.6,zc-1.2,6)+cot(3,8,1,4,'den',5); }
  else if(k==='dien') sa+=set(3.8,3.2,zc-.4,2)+set(7.6,5,zc-1.6,1.4)+no(2.4,8.2,1,.9)+no(8.2,6.6,1.2,.7)+cot(2.4,8.2,1.4,5,'den',5);
  else { tr+=hop(1.2,8.1,.9,.7,.4,'a')+hop(2.2,8.7,.6,.5,.3,'b')+hop(7.6,7.4,.8,.6,.35,'a'); sa+=cot(2.2,8.2,.4,5,'bui',6)+cot(8,7,.4,5,'bui',5)+cot(5.4,9,.3,4,'bui',4)+set(4.2,3,zc,1.5); }
  return [tr,sa]; }
var CANH={
ngan_hang:function(H,b){ TAT=0; var s=hop(1.2,1,3.8,3.8,H,'a')+cs2(1.2,1,3.8,3.8,.4,H-.6,4,Math.round(H*1.1))+hop(1,.8,4.2,4.2,.35,'mg',H);
  s+=bienNha(1.2,1,3.8,3.8,H-1.5,['VPBank'],'#fff',7.5,'#00A651','<path d="M-13 -1.800q13 2.200 27 -2.400" style="fill:none;stroke:#E5343A;stroke-width:1.100;stroke-linecap:round"/>');
  s+=sp(3.1,2.9,H+.35,'<path class="cot" d="M0 0v-3"/><circle class="vang" r="9.500" cy="-12"/><text class="bt" y="-8.500" style="font-size:11px;fill:#7A5600">đ</text>');
  s+=cay(6.3,1.2,.9)+cay(7.6,1,.8)+cay(9,1.5,.9);
  s+=hop(8.3,3.2,.9,.9,1.3,'x')+hop(8.2,3.1,1.1,1.1,.15,'a',1.3)+mat('l',8.3,3.2,.9,.9,0,[[.2,.6],[.7,.6],[.7,1.05],[.2,1.05]],'w l');
  s+=b===4?'':xt(5.6,4.3,'b','dn')+(b===0?xt(7.6,4.9,'b','dn'):'');
  s+=hop(1.8,6.2,6.2,2.4,1.9,'a')+cs('r',1.8,6.2,6.2,2.4,.3,1.3,2,1);
  s+=sp(8,7.4,.95,b===4?'<ellipse class="den" rx="5" ry="6.500" transform="skewY(-26.600)"/><ellipse class="b r" cx="9" cy="-4" rx="2" ry="6.500"/>':'<ellipse class="b t" rx="5" ry="6.500" transform="skewY(-26.600)"/><path class="day tr" style="stroke-width:.900" d="M-3 1.500l6 -3M0 -4.500v9"/>');
  for(var i=0;i<5;i++) s+=hop(2.05+i*1.3,8.7,.34,.34,1.9,'a');
  s+=mai(1.6,6,6.6,3.2,1.9,1.15,'mg',1,'mg')+hop(1.5,9.1,6.8,.5,.22,'a');
  if(b===0){ [[8.5,6.3,5],[9.2,6.8,7],[8.6,7.6,4],[9.3,8.2,6],[8.7,8.9,3]].forEach(function(t){ s+=tien(t[0],t[1],t[2]); }); s+=hang(1.6,9.8,8,.8,0)+phao(3,3,H+4.5,'',0)+phao(5.5,1.5,H+2.5,'d',1.1)+phao(1,4.5,H+3,'x',.5); }
  else if(b===4){ s+=xecs(5.7,4.4)+xecs(.3,9.2)+trom(9.5,5.3,2.3,1)+trom(9.4,8.3,2.5,1)
    +sp(8.9,6.6,3.4,'<path class="doc lac" d="M0 0h5v2.500h-5zM9 -7h5v2.500h-5zM-9 -9h5v2.500h-5zM-20 2h5v2.500h-5z"/>')+sp(3.1,2.9,H+.35,'<circle class="nhay" cy="-26" r="4.500"/>'); }
  else s+=hang(2,9.8,NG[b],.9,0);
  return [s,[1.4,4.4,H+.35]]; },

san_gd:function(H,b){ TAT=b>=4?.5:0; var s=hop(1,1,3.4,3.4,H,'b')+cs2(1,1,3.4,3.4,.3,H-.5,3,Math.round(H*1.2))+hop(.8,.8,3.8,3.8,.3,'mg',H)+day([[2.7,2.7,H+.3],[2.7,2.7,H+1.6]])+bienNha(1,1,3.4,3.4,H-1.6,['SSI'],'#fff',10.5,'#D71920');
  s+=cay(5.6,1.2,.9)+cay(6.9,1.1,.8);
  /* tượng bò vàng (ngã khi khủng hoảng) */
  var bo_v='<path class="vang" d="M-10 -7q1 -3 5 -3h9l3 -3l1 -3l1.500 3l2.500 1v4l-3 1v7h-3v-4h-8v4h-3v-6z"/>';
  s+=hop(7.6,2.4,2,1.4,.5,'a')+sp(8.6,3.1,.5,b===4?'<g transform="rotate(80) translate(-2 -8)">'+bo_v+'</g>':bo_v,1.25);
  if(b>=3) s+=sp(6.6,4.3,0,'<path class="gau" d="M-8 0v-8q0 -5 6 -5h6q5 0 5 5v8h-3v-4h-8v4z"/><circle class="gau" cx="8" cy="-12" r="4"/><circle class="gau" cx="5.500" cy="-15.500" r="1.500"/><circle class="gau" cx="10.500" cy="-15.500" r="1.500"/><circle class="den" cx="9.500" cy="-12.500" r=".700"/>',b===4?1.2:.9);
  /* sàn có bảng điện */
  s+=hop(1.2,5.4,7,3,2.2,'a')+hop(1,5.2,7.4,3.4,.28,'mg',2.2)+mat('l',1.2,5.4,7,3,0,[[.4,.35],[6.6,.35],[6.6,1.95],[.4,1.95]],'bang');
  var dg=b<=1?[[.8,.6],[1.6,.9],[2.3,.8],[3.1,1.2],[3.8,1.1],[4.6,1.5],[5.3,1.4],[6.2,1.8]]:b===2?[[.8,1.1],[1.6,1.3],[2.3,1],[3.1,1.4],[3.8,1.1],[4.6,1.3],[5.3,1.1],[6.2,1.3]]:[[.8,1.8],[1.6,1.5],[2.3,1.6],[3.1,1.2],[3.8,1.3],[4.6,.9],[5.3,1],[6.2,.5]];
  s+='<polyline class="net '+(b<=1?'len':b>=3?'xuong':'')+'" points="'+dg.map(function(p){ return P(1.2+p[0],8.4,p[1]).join(','); }).join(' ')+'"/>'+cs('r',1.2,5.4,7,3,.4,1.4,2,1);
  if(b===0){ s+=hang(1.4,9.2,8,.85,0)+hang(2,9.8,6,.9,0,['v','x','d'])+phao(2.7,2.7,H+4,'l',0)+phao(6,2,H+1,'',.9)+phao(8.6,3.1,5.5,'d',1.5)
    +sp(4.7,8.4,3.2,'<path class="phao d lac" style="animation:none" d="M-30 0l3 4M-18 -6l3 4M-6 2l3 4M8 -5l3 4M20 1l3 4"/><path class="phao x" style="animation:none" d="M-24 6l3 -4M-10 -8l3 -4M2 8l3 -4M14 -2l3 -4"/><path class="phao l" style="animation:none" d="M-14 0l4 0M-2 -4l4 0M12 6l4 0M26 -6l4 0"/>'); }
  else if(b===4){ s+=sp(7.6,7.6,0,'<ellipse class="bg" cx="0" cy="1" rx="16" ry="5"/><ellipse class="den" cx="0" cy="-6" rx="13" ry="7.500"/><path class="dn t" d="M-12 -8q6 -9 16 -3q-8 0 -12 7z"/><path class="tn" d="M10 -9c6 -4 7 -11 3 -16c-3 -4 -9 -3 -9 2"/><circle class="den" cx="4" cy="-23" r="3.600"/><path class="d t" d="M1 -24.500l-6.500 1.800l6.500 1.800z"/><circle cx="4.600" cy="-23.800" r=".800" fill="#fff"/>',2.5)
    +sp(9.2,9.4,0,'<ellipse class="den" cx="0" cy="-3" rx="6" ry="3.500"/><path class="tn" style="stroke-width:1.800" d="M5 -4c3 -2 3 -6 1 -8"/><circle class="den" cx="5.500" cy="-12.500" r="2"/>')
    +nguoi(1.6,9.7,'x')+nguoi(2.6,9.9,'v')+nguoi(.8,9.3,'d')+sp(3.6,9.6,1,'<path class="sua lac" d="M0 0h4v5h-4zM9 -7h4v5h-4zM-10 -5h4v5h-4z"/>')+bien(5.4,9.8,0,'BÁN THÁO','d'); }
  else s+=hang(2,9.4,NG[b],.9,0);
  return [s,[2.7,2.7,H+1.6]]; },

bao_hiem:function(H,b){ TAT=b===4?.5:0; var s='';
  if(b===4) s+=phang(.15,.15,9.7,9.7,'lu',.35);
  if(b===0) s+=sp(5,5,0,'<path fill="none" stroke="#E5343A" stroke-width="3" d="M-95 30a95 95 0 0 1 190 0"/><path fill="none" stroke="#F2A600" stroke-width="3" d="M-92 30a92 92 0 0 1 184 0"/><path fill="none" stroke="#22B45F" stroke-width="3" d="M-89 30a89 89 0 0 1 178 0"/><path fill="none" stroke="#2F8DF0" stroke-width="3" d="M-86 30a86 86 0 0 1 172 0"/>',1);
  s+=hop(1.5,1.5,3.6,3.6,H,'a')+cs2(1.5,1.5,3.6,3.6,.4,H-.6,3,Math.round(H*1.1))+hop(1.3,1.3,4,4,.3,'x',H);
  /* chiếc ô lớn trên nóc: nan đỏ trắng, cán cong; khủng hoảng thì ô lật ngược */
  var o_='<path class="cot" style="stroke-width:1.800" d="M0 0v-30"/>'+(b===4?'<path class="d t" d="M-30 -46q30 26 60 0q-8 5 -15 0q-7 5 -15 0q-8 5 -15 0q-7 5 -15 0z"/><path class="a t" d="M-15 -46q15 20 15 16q0 4 15 -16q-8 5 -15 0q-7 5 -15 0z"/>'
    :'<path class="d t" d="M-32 -24q32 -40 64 0q-8 -5 -16 0q-8 -5 -16 0q-8 -5 -16 0q-8 -5 -16 0z"/><path class="a t" d="M-16 -24q8 -22 16 -30q8 8 16 30q-8 -5 -16 0q-8 -5 -16 0z"/><circle class="d t" cy="-54" r="2"/>');
  s+=sp(3.3,3.3,H+.3,o_,b===0?1.2:1);
  s+=cay(8.3,1.4)+cay(8.8,3.2,.85)+cay(6.6,1.2,.8);
  /* nhà giao dịch có huy hiệu khiên */
  s+=hop(1.5,6,5.6,2.4,1.9,'a')+hop(1.3,5.8,6,2.8,.25,'x',1.9)+mat('l',1.5,6,5.6,2.4,0,[[2.1,1.65],[3.5,1.65],[3.5,.95],[2.8,.3],[2.1,.95]],'x l')+mat('l',1.5,6,5.6,2.4,0,[[2.45,1.15],[2.75,.85],[3.2,1.4],[2.75,1.05]],'a t')+cs('r',1.5,6,5.6,2.4,.3,1.2,2,1)+cs('l',1.5,6,1.8,2.4,.3,1.2,2,1)+cs('l',5.3,6,1.8,2.4,.3,1.2,2,1);
  /* xe cứu thương, xe cứu hộ */
  s+=xt(7.6,5.6,'a','a')+sp(8.4,6.4,.5,'<path class="d t" d="M-1.500 -6h3v2.500h2.500v3h-2.500v2.500h-3v-2.500h-2.500v-3h2.500z" transform="skewY(26.600) scale(.800)"/>');
  if(b===0){ s+=sp(.6,.6,H+5,'<circle class="vang" r="11"/><path class="phao" style="animation:none" d="M-17 0h-6M17 0h6M0 -17v-6M0 17v6M-12 -12l-4 -4M12 -12l4 -4M-12 12l-4 4M12 12l4 4"/>')+hang(1.6,9.3,8,.85,0)+hang(2,9.9,5,.95,0,['d','t','x']); }
  else if(b===4){ s+=may(-.5,1.5,H+8.5,1.3,'x')+may(8,1.5,H+8,1.2,'x')+mua(3,3,H+3,12)+mua(6,6,H+2.5,10)+set(6.4,3.2,H+3.4,1.2)+set(2.6,6.6,H+3.6,.9)
    +sp(8.2,8,.35,'<path class="v l" d="M-12 -2l3 5h18l4 -5z"/><path class="ao d" d="M-1.500 -2v-5q1.500 -1.500 3 0v5z"/><circle class="da" cy="-9.500" r="2"/><path class="day" d="M5 -2l6 -7"/>',1.2,'lac')
    +sp(4,9,.35,'<path class="d t" d="M-7 0l1 -4h10l2 4z" transform="rotate(-14)"/>',1.2,'lac')+bien(7.2,9.6,.35,'NGẬP LỤT','d'); }
  else { s+=oto(7.4,7.6,'d')+hang(1.8,9.3,NG[b],.9,0); if(b===3) s+=may(3.3,3.3,H+6.5,1.3,'x')+mua(3.3,3.3,H+4.5,7); }
  return [s,[1.7,4.9,H+.3]]; },

chung_cu:function(H,b){ var s='',T=[[.9,.9,3,H],[5,1.1,2.9,H*.74]];
  T.forEach(function(t,i){
    s+=hop(t[0],t[1],t[2],t[2],t[3],'a')+cs2(t[0],t[1],t[2],t[2],.3,t[3]-.5,3,Math.max(2,Math.round(t[3]*1.25)))+hop(t[0]-.15,t[1]-.15,t[2]+.3,t[2]+.3,.3,'mg',t[3])+hop(t[0]+.9,t[1]+.9,1,1,.5,'a',t[3]+.3)+(!i?bienNha(t[0],t[1],t[2],t[2],t[3]-2.6,['OCEAN','PARK'],'#0B6E4F',6.5):''); });
  if(b===0) s+=khungnha(5,1.1,2.9,2,'b',0,H*.74+.8)+cauthap(8.6,1.8,H*.74+5,3.2);
  if(b===4) s+=sp(5,4,H*.74-.5,'<g transform="skewY(26.570)"><rect x="3.500" y="0" width="22" height="31" fill="var(--giam)" stroke="#fff" stroke-width=".800"/><text class="bt" x="14.500" y="13" style="font-size:8px;fill:#fff">BÁN</text><text class="bt" x="14.500" y="24" style="font-size:8px;fill:#fff">GẤP</text><path d="M3.500 31l5.500 5l5.500 -5l5.500 5l5.500 -5z" fill="var(--giam)"/></g>')+sp(.9,3.9,H-2.7,'<g transform="skewY(26.570)"><rect x="4" y="0" width="22" height="26" fill="var(--giam)" stroke="#fff" stroke-width=".800"/><text class="bt" x="15" y="12" style="font-size:8px;fill:#fff">CẮT</text><text class="bt" x="15" y="22" style="font-size:8px;fill:#fff">LỖ</text></g>');
  /* công viên có hồ, biệt thự liền kề, nhà mẫu */
  s+=phang(.8,4.6,3.2,2.2,'thamco',.02)+sp(2.3,5.7,.03,'<ellipse class="n" rx="13" ry="6"/>')+caytron(1.2,5,.8)+caytron(3.6,6.3,.8)+cay(1.1,6.4,.7);
  [[4.9,5.2],[6.6,5.2],[8.3,5.2]].forEach(function(p){ s+=hop(p[0],p[1],1.4,1.5,1,'a')+cs('l',p[0],p[1],1.4,1.5,.15,.75,2,1)+mai(p[0]-.1,p[1]-.1,1.6,1.7,1,.7,'mg',0,'a'); });
  s+=hop(1,7.6,2.2,1.5,1.1,'k')+hop(.9,7.5,2.4,1.7,.18,'a',1.1);
  if(b===0) s+=bien(2.1,9.2,0,'MỞ BÁN','l',16)+bien(7,7.6,0,'HẾT HÀNG','d',13)+hang(3.6,8.4,7,.8,0)+hang(3.4,9.5,7,.85,0,['v','d','x','t'])+phao(2.4,2.4,H+4,'',0)+phao(6.4,2.6,H+6.5,'d',.8)+phao(.6,5,H+1,'x',1.4);
  else if(b===4){ [[.6,3.9],[3,4.3],[4.6,4.2],[8.6,4.5],[4,7.3],[5.6,7.6],[7,8.6],[8.8,7.4],[9.3,9.2],[3.9,9.4],[6,9.3],[.7,9.5]].forEach(function(p){ s+=codai(p[0],p[1]); });
    s+=day([[4.6,4.4,0],[4.6,4.4,.6],[8.4,4.4,.6],[8.4,4.4,0]],'nau')+sp(6.4,2.5,H*.74+.85,'<path class="den" d="M-5 -2q3 -4 5 0q2 -4 5 0q-3 -1 -5 2q-2 -3 -5 -2z"/>',1,'lac'); }
  else { s+=hang(3.6,8.6,NG[b],.85,0)+oto(5.6,8.2,'x')+(b<=1?oto(7.4,8.6,'d')+bien(2.1,9.2,0,'NHÀ MẪU','l',14):''); if(b===3) s+=bien(2.6,9.2,0,'GIẢM GIÁ','v',15)+codai(8.8,8.8)+codai(4.4,9.4); }
  return [s,[2.4,2.4,H+.8]]; },

kcn:function(H,b){ var s='';
  function xuong(u,v,n,dv,hong){ var w=1.9,t=hop(u,v,n*w,dv,1.6,'a')+cs('l',u,v,n*w,dv,.3,.9,n*2,1); for(var i=0;i<n;i++){ var x=u+i*w; t+=da([[x,v,1.6],[x,v+dv,1.6],[x+w,v+dv,2.4],[x+w,v,2.4]],(hong?'nau':'x')+' t')+da([[x,v+dv,1.6],[x+w,v+dv,1.6],[x+w,v+dv,2.4]],'a l'); if(hong&&i!==1) t+=da([[x+.5,v+.6,1.82],[x+1.2,v+.5,2.1],[x+1.3,v+1.4,2.15],[x+.6,v+1.6,1.85]],'den'); } return t+da([[u+n*w,v,1.6],[u+n*w,v+dv,1.6],[u+n*w,v+dv,2.4],[u+n*w,v,2.4]],'k r'); }
  s+=xuong(.8,.8,3,2.6,b===4)+hop(8,1.4,.5,.5,H-1,'b')+tru(8.25,1.65,.7,.9,'a',H-1,'d')+(b<=2?khoi(8.25,1.65,H,b===0?4:2):'');
  if(b===4){ s+=xuong(.8,4.6,3,2.6,1);
    [[1.4,7.6],[2.6,7.9],[3.8,7.5],[5,8],[6,7.6],[7.6,7.4],[9,6.8]].forEach(function(p){ s+=codai(p[0],p[1]); }); s+=bien(5.4,8.2,0,'CHO THUÊ','d',20)+hop(7.4,5.4,1.6,.75,.75,'nau'); }
  else { s+=hop(.8,4.6,2.7,2.6,1.5,'a')+cs('l',.8,4.6,2.7,2.6,.3,.8,3,1)+hop(.7,4.5,2.9,2.8,.22,'x',1.5)+tru(1.5,5.3,.22,1.1,'a',1.72)+hop(3.9,4.6,2.6,2.6,1.2,'a')+cs('l',3.9,4.6,2.6,2.6,.25,.7,3,1)+mai(3.8,4.5,2.8,2.8,1.2,.85,'v',0,'a')+hop(7.4,5.2,1.6,.75,.75,'d')+hop(7.4,6.1,1.6,.75,.75,'x')+hop(7.4,5.2,1.6,.75,.75,'v',.75); }
  if(b===0) s+=hop(7,3.2,.25,.25,2.2,'a')+hop(9.3,3.2,.25,.25,2.2,'a')+hop(7,4.4,.25,.25,2.2,'a')+hop(9.3,4.4,.25,.25,2.2,'a')+hop(6.9,3.1,2.75,.25,.22,'a',2.2)+hop(6.9,4.4,2.75,.25,.22,'a',2.2)+nguoi(8.2,4,'v')+nguoi(8.8,3.8,'v');
  else s+=cay(8.9,3.6,.8)+cay(7.4,3.8,.7);
  /* cổng và hàng rào trước khu */
  s+=hop(9.55,.5,.2,8.7,.55,'a')+hop(3.9,9,5.85,.2,.55,'a')+hop(.5,8.85,.5,.5,2.1,'a')+hop(3.4,8.85,.5,.5,2.1,'a')+hop(.4,8.8,3.6,.6,.55,b===4?'dn':'x',2.1)+day([[1,9.1,.5],[3.4,9.1,.5]],b===4?'do':'v');
  if(b===4) s+=sp(2.2,9.1,.6,'<path class="day do" style="stroke-width:1.800" d="M-5 -5l10 10M5 -5l-10 10"/>')+codai(5.6,8.4)+codai(8.6,8.2)+codai(7,9.5);
  else { var n=b===0?4:b===1?2:b===2?1:0; for(var i=n-1;i>=0;i--) s+=xt(4.2+(i%2)*2.3,i>1?7.3:8.2,['x','d','a','v'][i]); s+=hang(4.4,9.6,NG[b],.9,0,['v','x']); if(b===0) s+=bien(2.2,8.9,2.65,'KÍN CHỖ','l',6); if(b===3) s+=bien(2.2,8.9,2.65,'CÒN TRỐNG','v',6); }
  return [s,[8.25,1.65,H-.1]]; },

cong_trinh:function(H,b){ var s='',n=Math.max(2,Math.round(H/1.2))+(b===0?2:0);
  s+=khungnha(1.2,1.2,4.6,n,b===4?'nau':'b',b===4?0:Math.ceil(n/2));
  if(b===4) s+=da([[1.3,5.9,n*1.2],[4,5.9,n*1.2],[4.2,5.9,n*.62],[3,5.9,n*.5],[2.2,5.9,n*.66],[1.3,5.9,n*.55]],'bat')+da([[5.9,4.6,n*1.2-1.2],[5.9,2,n*1.2-1.2],[5.9,2.2,n*.3],[5.9,3.4,n*.22],[5.9,4.6,n*.34]],'bat')+day([[2,5.9,n*1.2],[2.2,5.9,n*1.2+.9]],'nau')+day([[4.6,5.9,n*1.2],[4.6,5.9,n*1.2+.8]],'nau')+day([[5.9,3,n*1.2],[5.9,3,n*1.2+.9]],'nau');
  var M=n*1.2+2;
  s+=cauthap(7.6,2.2,M,5,b===4)+(b===0?cauthap(9.2,7.7,M-1.5,3):'');
  /* bãi vật liệu, lán, xe bồn */
  s+=non(7.6,5,.9,.75,'v')+non(8.9,5.6,.7,.55,'a')+hop(6.6,6.6,1.9,1,.8,'a')+cs('l',6.6,6.6,1.9,1,.15,.5,2,1)+hop(6.5,6.5,2.1,1.2,.15,'x',.8);
  s+=tru(2,7.2,.22,.9,'a')+tru(2.5,7.5,.22,.9,'a')+tru(1.7,7.8,.22,.9,'a')+hop(3.4,7.2,1.6,.3,.25,'nau')+hop(3.4,7.6,1.6,.3,.25,'nau')+hop(3.5,7.4,1.6,.3,.25,'nau',.25);
  function xebon(u,v){ return hop(u,v+.05,.6,.7,.6,'x')+sp(u+1.5,v+.4,.75,'<ellipse class="a l" rx="9" ry="6" transform="rotate(26)"/><path class="day do" style="stroke-width:.900" d="M-5 -5l8 9M0 -6l6 7"/>'); }
  if(b===4){ s+=bien(4,9.3,0,'TẠM DỪNG','d',16); [[.8,6.6],[2.8,8.8],[5.4,8.4],[8.8,7.8],[9.2,9.2],[6.6,9.4],[.9,9.4],[6.6,4.2]].forEach(function(p){ s+=codai(p[0],p[1]); }); s+=sp(7.6,2.4,M,'<path class="den" d="M-5 -2q3 -4 5 0q2 -4 5 0q-3 -1 -5 2q-2 -3 -5 -2z"/>',1,'lac')+nguoi(8.4,8.8,'v'); }
  else { var k=b===0?3:b===1?2:b===2?1:0; for(var i=0;i<k;i++) s+=xebon(1.6+i*2.5,8.7); s+=hang(4.2,6.4,NG[b],.5,.25,['v']); if(b===0) s+=hang(6.2,8,5,.6,.1,['v'])+phao(3.5,3.5,n*1.2+4,'',.4); if(b===3) s+=bien(8,8.6,0,'CHẬM TIẾN ĐỘ','v',12); }
  return [s,[7.8,2.4,M+.28]]; },

can_thep:function(H,b){ TAT=b===4?1:0; var s='';
  /* lò cao, ống dẫn, xưởng cán, hai ống khói */
  s+=tru(8.2,1.9,1.05,3.1,'b')+non(8.2,1.9,1.05,.8,'b',3.1)+tru(8.2,1.9,1.07,.3,'nau',1.6)+day([[8.2,1.9,3.9],[6.3,3.4,2.5]],'s');
  if(b<=1) s+=(b===0?sp(8.2,1.9,5.6,'<path class="phao lac" style="animation:none;stroke:#FF8A2B" d="M-12 -2l-3 -4M-5 -9l-1 -5M6 -8l2 -5M12 -1l4 -3M0 -14v-5"/>'):'');
  s+=hop(2.4,3,5.6,3,1.9,'b')+mai(2.4,3,5.6,3,1.9,.95,'x',0,'b')+mat('l',2.4,3,5.6,3,0,[[.6,0],[2.1,0],[2.1,1.2],[.6,1.2]],b===4?'den':'l1')+(b===4?sp(3.7,6,.6,'<path class="day tr" style="stroke-width:.600;opacity:.800" d="M-12 -4l24 9M-12 5l24 -9M0 -8v15M-9 -3q9 4 18 0M-6 3q6 -3 12 0"/>'):mat('l',2.4,3,5.6,3,0,[[.9,0],[1.8,0],[1.8,.7],[.9,.7]],'l2'))+cs('l',5,3,3,3,.5,.9,3,1);
  var a=H+1.5,c=H+.6; s+=tru(1.2,6.2,.36,a,'a')+tru(1.2,6.2,.37,.45,'d',a*.78)+tru(1.2,7.8,.36,c,'a')+tru(1.2,7.8,.37,.45,'d',c*.78);
  if(b<=3) s+=khoi(1.2,6.2,a,b===0?5:b===3?1:3)+(b<=2?khoi(1.2,7.8,c,b===0?4:2):'');
  function cuon(u,v,z,m){ var q=P(u,v,(z||0)+.55); return tru(u,v,.56,.55,m,z||0)+'<ellipse class="bang" cx="'+q[0]+'" cy="'+q[1]+'" rx="3.300" ry="1.650"/>'; }
  var m=b>=4?'nau':'k', L=b===0?[[5.8,7.4]]:b===1?[[5.4,7.2],[6.8,7.2]]:b===2?[[5.4,7.2],[6.8,7.2],[6.1,8.2]]:[[3.2,6.9],[4.6,6.9],[6,6.9],[7.4,6.9],[8.8,6.9],[3.9,7.9],[5.3,7.9],[6.7,7.9],[8.1,7.9]];
  if(b===4) L=L.concat([[2.6,8.9],[4,8.9],[5.4,8.9],[6.8,8.9],[8.2,8.9]]);
  L.forEach(function(p){ s+=cuon(p[0],p[1],0,m); });
  if(b>=3) [[3.9,6.9],[5.3,6.9],[6.7,6.9],[8.1,6.9]].concat(b===4?[[4.6,7.9],[6,7.9],[7.4,7.9],[4.7,6.9],[6,6.9]]:[]).forEach(function(p,i){ s+=cuon(p[0],p[1]+(i>3?0:.45),i>6?1.1:.55,m); });
  if(b===4) s+=bien(2,9.5,0,'TỒN KHO','d',14)+codai(9.4,8.8)+codai(1.4,9.2);
  else if(b<=1){ var k=b===0?3:1; for(var i=0;i<k;i++) s+=xt(2.4+i*2.4,8.9,'b','d')+cuon(3.1+i*2.4,9.3,.85,'k'); s+=hang(8.4,8.2,NG[b]-2,.4,.3,['v']); if(b===0) s+=bien(8.6,7,0,'HẾT HÀNG','l',14); }
  else s+=hang(8.2,8.6,NG[b],.5,.2,['v']);
  return [s,[1.2,6.2,a]]; },

hoa_chat:function(H,b){ var s='',h=H+1.2;
  [[3.1,2.2],[5.5,2.2]].forEach(function(p,i){ s+=day([[p[0]-.7,p[1],0],[p[0]-.7,p[1],1.1]])+day([[p[0]+.7,p[1],0],[p[0]+.7,p[1],1.1]])+cau(p[0],p[1],.95,1.5,'a');
    if(b===4&&i===0){ var q=P(p[0],p[1],1.5); s+='<path class="day" style="stroke-width:1" d="M'+(q[0]-5)+' '+(q[1]-6)+'l4 5l-3 4l5 5"/><path class="doc" d="M'+(q[0]-1)+' '+(q[1]+7)+'q-5 12 -10 22q-10 4 -8 9q14 7 30 -1q3 -6 -6 -9q-4 -9 -2 -21z"/>'; } });
  s+=tru(8.3,1.9,.78,2.6,'a')+non(8.3,1.9,.78,.6,'x',2.6)+tru(8.3,3.9,.78,2.6,'a')+non(8.3,3.9,.78,.6,'x',2.6);
  s+=day([[1.8,6.2,h*.8],[3.1,2.2,2.4],[5.5,2.2,2.4],[8.3,1.9,3.1]],'s');
  s+=hop(.9,5.4,1.8,1.8,h,'a')+cs2(.9,5.4,1.8,1.8,.3,h-.5,2,Math.round(h))+hop(.75,5.25,2.1,2.1,.3,'x',h)+(b<=2?khoi(1.8,6.3,h+.3,b===0?4:2):'');
  /* ruộng thử nghiệm phía trước, kho bao phân */
  s+=phang(5.6,5.8,3.9,3.6,b===4?'kho':'thamco',.02)+'<path class="luong'+(b===4?' ua':b===0?' chin':'')+'" d="'+[6.2,6.9,7.6,8.3,9].map(function(v){ return 'M'+P(5.8,v).join(' ')+'L'+P(9.3,v).join(' '); }).join('')+'"/>';
  if(b<=1) [6.2,7.6,9].forEach(function(v,i){ s+=cay(6.4+i*.9,v,.45)+cay(8.3-i*.4,v,.45); });
  function bao(u,v,z){ return hop(u,v,.9,.6,.3,'v',z); }
  var nb=b===0?3:b===4?0:b===3?4:2; for(var i=0;i<nb;i++){ s+=bao(3.2,6.4+i*.7)+bao(3.2,6.4+i*.7,.3)+(i%2?'':bao(3.2,6.4+i*.7,.6)); }
  if(b===0) s+=xt(1.6,8.6,'v','d')+xt(3.9,8.9,'v','x')+bao(1.8,8.7,.85)+bao(4.1,9,.85)+hang(4.4,6.6,5,.25,.5,['x','v','l'])+bien(7.4,5.8,0,'ĐƯỢC MÙA','l',12);
  else if(b===4){ s+=khoi(3.1,2.2,2.6,4,'doc',6)+khoi(4.4,4.4,.4,3,'doc',5)+sp(2.6,4.6,.1,'<circle class="doc lac" cx="-4" cy="-2" r="1.800"/><circle class="doc lac" style="animation-delay:-.800s" cx="5" cy="1" r="1.300"/>')
    +sp(6.4,4.6,0,'<path class="cot" d="M0 0v-8"/><path class="vang" d="M0 -26l10 17h-20z"/><path class="den" d="M-1.200 -20h2.400l-.600 6h-1.200zM-1.100 -13h2.200v2.200h-2.200z"/>',1.2)+nguoi(4.4,6.8,'t')+nguoi(5.2,7.6,'t')+sp(4.6,7.2,0,'<path class="day do" style="stroke-width:1.600;stroke-dasharray:3 2" d="M-30 0l34 17"/>')+bien(2.4,9.4,0,'RÒ RỈ','d',14); }
  else s+=xt(1.6,8.6,'v','d')+hang(4.4,6.8,NG[b],.25,.5,['x','v']);
  return [s,[1.8,6.3,h+.3]]; },

gian_khoan:function(H,b,o){ TAT=0; var s=(o?phang(-.6,-3.4,11.2,3.4,'n'):'');
  /* giàn khoan ngoài khơi */
  [[3,-2.6],[5,-2.6],[3,-1.1],[5,-1.1]].forEach(function(p){ s+=day([[p[0],p[1],0],[p[0],p[1],1.1]]); });
  s+=hop(2.7,-2.9,2.6,2.1,.4,'v',1.1)+day([[3.4,-2,1.5],[4,-1.85,4.2],[4.6,-2,1.5]],'do')+day([[3.4,-1.6,1.5],[4,-1.85,4.2],[4.6,-1.6,1.5]],'do')+day([[3.6,-1.85,2.5],[4.4,-1.85,2.5]],'do')+hop(4.5,-1.6,.7,.6,.5,'a',1.5);
  if(b===0) s+=sp(4,-1.85,4.2,'<path class="den lac" d="M-2 0q-1 -16 -9 -22q6 0 8 6q0 -9 3 -14q3 5 3 14q2 -6 8 -6q-8 6 -9 22z"/><circle class="den" cx="-12" cy="-14" r="1.500"/><circle class="den" cx="12" cy="-12" r="1.500"/><circle class="den" cx="-7" cy="-27" r="1.200"/>',1.2);
  /* bồn chứa, tháp chưng cất, đuốc */
  var Bn=[[2.2,2.4],[5.4,2.2],[3.4,5.8]];
  Bn.forEach(function(p,i){ s+=tru(p[0],p[1],1.4,1.5,b===4&&i<2?'dn':'a',0,b===4&&i<2?'dn':'d'); });
  s+=day([[2.2,2.4,1.2],[5.4,2.2,1.2],[7.8,3.4,1.2]],'s')+tru(7.8,3.4,.5,H,'a')+['.35','.6','.85'].map(function(t){ var q=P(7.8,3.4,H*t); return '<ellipse class="b t" cx="'+q[0]+'" cy="'+q[1]+'" rx="9.600" ry="4.800"/>'; }).join('');
  s+=tru(9.1,1.5,.16,H+1,'b')+(b<=3?lua(9.1,1.5,H+1,b===0?1.4:b===3?.6:1):'');
  s+=hop(6.6,6,2,1.2,1.1,'a')+cs('l',6.6,6,2,1.2,.2,.7,3,1)+hop(6.5,5.9,2.2,1.4,.15,'d',1.1);
  function xebon(u,v,m){ return hop(u+1.6,v+.05,.6,.7,.6,m||'d')+sp(u+.8,v+.4,.55,'<rect class="a t" x="-10" y="-5" width="20" height="9" rx="4.500" transform="rotate(26.600)"/>'); }
  function thung(u,v,m){ return tru(u,v,.3,.6,m||'x'); }
  if(b===4){ s+=khoi(2.2,2.4,1.5,6,'den',9)+khoi(5.4,2.2,1.5,5,'den',8)+lua(2.2,2.4,1.5,2.6)+lua(1.4,3,1.5,1.6)+lua(5.4,2.2,1.5,2.2)+lua(6,1.6,1.5,1.4)+lua(3,1.8,1.5,1.5)+no(4,2.6,3.4,1.5)
    +sp(5.4,2.2,4.6,'<ellipse class="dn t lac" rx="13" ry="5" transform="rotate(-24)"/>')+sp(3,4.6,.1,'<path class="dn t" d="M0 0l5 -2l2 3l-5 2zM14 4l4 -1l1 3l-4 1z"/>')
    +hop(4.6,8.4,1.9,.8,.85,'d')+hop(6.55,8.45,.6,.7,.6,'d')+day([[4.8,8.8,.85],[6.2,8.8,1.5]],'s')+'<path class="nuoc" d="M'+P(6.2,8.8,1.5).join(' ')+'Q'+P(5.6,6,6).join(' ')+' '+P(4.2,3.6,2).join(' ')+'"/>'
    +nguoi(7.4,8.9,'d')+nguoi(4,9.2,'d')+bien(8.4,9.2,0,'CHÁY NỔ','d',12); }
  else { var k=b===0?3:b===1?2:b===2?1:0; for(var i=0;i<k;i++) s+=xebon(.8+i*2.6,8.5,['d','x','v'][i]);
    var t=b===0?8:b===3?1:4; for(var j=0;j<t;j++) s+=thung(8.2+(j%2)*.7,7.6+Math.floor(j/2)*.55,j%3?'x':'d'); s+=hang(6.8,7.6,NG[b],.25,.4,['v','d']);
    if(b===0) s+=bien(3.4,5.8,1.5,'ĐẦY BỒN','l',8)+phao(7.8,3.4,H+3,'',.6); if(b===3) s+=bien(3.4,5.8,1.5,'GIẢM CÔNG SUẤT','v',8); }
  return [s,[7.8,3.4,H]]; },

tai_tao:function(H,b){ TAT=b===4?1:0; var s='';
  if(b===4) s+=phang(.15,.15,9.7,9.7,'phutoi',.02);
  function quat(u,v,h,tq){ var p=P(u,v,h),x=p[0],y=p[1],bb=P(u,v,0); return '<path class="a r" d="M'+(bb[0]-2.6)+' '+bb[1]+'L'+(x-1.2)+' '+y+'h2.400L'+(bb[0]+2.6)+' '+bb[1]+'Z"/><g'+(b===4?'':' class="quat" style="--tq:'+tq+'s"')+'><path class="a t" d="M'+x+' '+y+'l-2.200 -23l2.200 -3l2.200 3zM'+x+' '+y+'l21 9.600l3.700 -.400l-1.500 -3.400zM'+x+' '+y+'l-21 9.600l-3.700 -.400l1.500 -3.400z"/><circle cx="'+x+'" cy="'+y+'" r="26.200" fill="none"/></g><circle class="d t" cx="'+x+'" cy="'+y+'" r="2.600"/>'; }
  var tq=[2.2,5,7,12,0][b];
  /* hồ thủy điện có đập */
  s+=phang(.5,.5,4.4,2.6,b===4?'kho':'n',.02)+(b===4?'<path class="nut-dat" d="M'+P(1,1).join(' ')+'l14 3l6 9l12 -2M'+P(2.5,.8).join(' ')+'l8 10l-4 8M'+P(4,1.2).join(' ')+'l-6 6l10 6"/>':'<path class="song" d="M'+P(1.2,1.2).join(' ')+'l9 4.500M'+P(2.6,1.4).join(' ')+'l9 4.500M'+P(1.6,2.2).join(' ')+'l9 4.500"/>')+hop(.4,3.1,4.6,.5,1,'a')+(b<=2?mat('l',.4,3.1,4.6,.5,0,[[1.6,0],[2.2,0],[2.2,.85],[1.6,.85]],'n')+mat('l',.4,3.1,4.6,.5,0,[[2.8,0],[3.4,0],[3.4,.85],[2.8,.85]],'n'):'');
  s+=quat(8.6,1.6,H+1.4,tq)+quat(6.4,1.2,H+.4,tq*1.2);
  for(var i=0;i<3;i++){ var v=4.6+i*1.2; s+=da([[2,v,.25],[5.6,v,.25],[5.6,v-.8,.95],[2,v-.8,.95]],'x l')+'<path class="net" style="stroke-width:.700;opacity:.700" d="'+[1,2,3].map(function(j){ var a=P(2+j*.9,v,.25),c=P(2+j*.9,v-.8,.95); return 'M'+a.join(' ')+'L'+c.join(' '); }).join('')+'"/>'; }
  /* cột điện cao thế và dây */
  function cotdien(u,v){ return day([[u-.3,v-.3,0],[u,v,2.8],[u+.3,v-.3,0]])+day([[u+.3,v+.3,0],[u,v,2.8],[u-.3,v+.3,0]])+day([[u-.8,v,2.2],[u+.8,v,2.2]])+day([[u-.6,v,1.6],[u+.6,v,1.6]]); }
  s+=cotdien(7.4,4.4);
  if(b===4) s+=day([[7.4,4.4,2.2],[6.8,5.6,.9],[6.6,6.2,.2]])+no(6.7,6,.5,1.1)+day([[7.4,4.4,2.2],[8.4,6,1.9],[9,8,2.2]]);
  else s+=day([[7.4,4.4,2.2],[7.6,6.4,1.7],[7.7,8.2,2.2]])+day([[7.4,4.4,2.2],[8.4,6,1.9],[9,8,2.2]])+(b===0?sp(7.6,6.4,1.9,'<path class="set lac" d="M1 -8l-5 8h3.500l-2 7l6.500 -9.500h-3.500z"/>',1.9)+sp(8.5,6.2,2.1,'<path class="set lac" style="animation-delay:-1.200s" d="M1 -8l-5 8h3.500l-2 7l6.500 -9.500h-3.500z"/>',1.9):'');
  function bong(sang){ return sp(3.4,6.3,2.3,(sang?'<circle r="17" cy="-13" fill="#FFD873" opacity=".350"/><path class="day" style="stroke:#F2A900;stroke-width:1.300" d="M0 -29v-5M-13 -24l-4 -3.500M13 -24l4 -3.500M-17 -12h-5M17 -12h5"/>':'')+'<path d="M-4 0h8v-3.500q6 -3.500 6 -10a10 10 0 0 0 -20 0q0 6.500 6 10z" fill="'+(sang?'#FFD23F':'#59616F')+'" stroke="'+(sang?'#B87B00':'#2B303A')+'" stroke-width=".900"/><rect x="-4" y="0" width="8" height="4.500" rx="1" fill="#8792A2" stroke="#3A4252" stroke-width=".600"/>'+(sang?'<path class="day" style="stroke:#B87B00;stroke-width:1" d="M-3 -4l1.500 -6l1.500 4l1.500 -4l1.500 6"/>':'<path class="day" style="stroke:#E5343A;stroke-width:1.600" d="M-5 -19l10 10M5 -19l-10 10"/>'),1.5); }
  s+=b===4?day([[8.4,8.2,0],[8.4,8.2,.5]])+day([[8.3,8.3,.3],[6,9.5,.12]])+day([[8.6,8.5,.3],[6,9.5,.12]])+day([[6.3,8.9,.12],[6.9,9.8,.12]])+day([[6.9,8.6,.15],[7.5,9.5,.15]])+no(8.4,8.3,.5,.9):cotdien(8.4,8.2);
  /* xóm nhà dùng điện */
  [[1.2,7],[3,7.4],[4.9,7],[6.4,8.2]].forEach(function(p){ s+=hop(p[0],p[1],1.3,1.2,.9,'a')+cs('l',p[0],p[1],1.3,1.2,.1,.75,2,1)+mai(p[0]-.1,p[1]-.1,1.5,1.4,.9,.65,'mg',0,'a'); });
  s+=hop(4.4,3.8,1.4,.5,.8,'a');
  if(b===4) s+=sp(1.9,8.2,.5,'<circle class="vang nhay" style="animation-duration:1.300s;stroke:none" r="1.300"/>')+sp(5.5,8.2,.5,'<circle class="vang nhay" style="animation-duration:1.700s;stroke:none" r="1.300"/>')+bien(3,9.5,0,'MẤT ĐIỆN','d',11)+nguoi(4.6,9.2,'')+bong(0);
  else { s+=hang(1.6,9.3,NG[b],.9,0)+cay(.9,5.2,.7)+cay(9.2,4.4,.7); if(b===0) s+=sp(3.6,8,1.6,'<circle r="26" fill="#FFD873" opacity=".250"/>')+bong(1)+bien(3.2,9.6,0,'THỪA ĐIỆN','l',10); if(b===3) s+=bien(3.2,9.6,0,'TIẾT GIẢM','v',10); }
  return [s,[4.4,3.3,1]]; },

rung_cs:function(H,b){ var s='',t=.8+H*.07,k=0;
  if(b===4) s+=phang(.4,.4,6.6,9.2,'kho',.02);
  for(var v=1.1;v<9.4;v+=1.45) for(var u=1;u<6.6;u+=1.45){ k++;
    if(b===4&&v<7.5){ s+=caykho(u,v,t*.9)+(k%4===1?lua(u,v,.9,1.1):''); continue; }
    s+=caytron(u,v,b===0?t*1.15:t,b>=3&&(k%2||b===4)?'gv':'g'); var q=P(u,v,.2); s+='<path class="day" style="stroke:#fff;stroke-width:1.100" d="M'+(q[0]-2.2)+' '+(q[1]-8.5)+'l4.400 2.400M'+(q[0]-2.2)+' '+(q[1]-6)+'l4.400 2.400"/><path class="sua" style="stroke:#3A4252;stroke-width:.600" d="M'+(q[0]-.5)+' '+(q[1]-2.6)+'h5.600q0 4.200 -2.800 4.200q-2.800 0 -2.800 -4.200z"/>'; }
  if(b===4) s+=khoi(2.4,2.5,1.4,5,'den',8)+khoi(5.3,6.9,1.4,4,'den',7)+khoi(1,8.3,1.4,3,'den',6);
  /* nhà sơ chế mủ, bồn, chồng lốp */
  s+=hop(7.4,1.2,2,2,1.3,'a')+cs('l',7.4,1.2,2,2,.2,.8,2,1)+mai(7.2,1,2.4,2.4,1.3,.8,'mg',0,'a')+tru(8.3,4.4,.6,H*.72,'a',0,'x');
  function lop(u,v,n,z0){ var x=''; for(var i=0;i<n;i++){ var q=P(u,v,(z0||0)+i*.3+.15); x+='<ellipse class="den" cx="'+q[0]+'" cy="'+q[1]+'" rx="6" ry="3.200"/><ellipse class="b t" cx="'+q[0]+'" cy="'+(q[1]-.8)+'" rx="2.600" ry="1.300"/>'; } return x; }
  var nl=b===0?5:b===1?4:b===2?3:2; s+=lop(7.6,6.2,nl)+lop(8.6,6.6,Math.max(1,nl-1))+(b<=1?lop(8,7.2,nl-1):'');
  for(var i=0;i<(b===4?0:b===0?4:2);i++) s+=tru(7.4+i*.6,8.2+(i%2)*.4,.24,.5,'a');
  if(b===0) s+=day([[6.9,7.9,0],[6.9,7.9,1.5]],'nau')+day([[9.6,7.9,0],[9.6,7.9,1.5]],'nau')+day([[6.9,7.9,1.5],[9.6,7.9,1.5]],'nau')+[0,1,2,3].map(function(i){ return da([[7.05+i*.63,7.9,1.5],[7.6+i*.63,7.9,1.5],[7.6+i*.63,7.9,.45],[7.05+i*.63,7.9,.45]],'sua'); }).join('')+xt(7.2,9,'l','d')+lop(7.9,9.4,2,.85)+hang(7.2,5.2,4,.6,0,['l','v'])+bien(8.2,2.6,1.3,'MỦ ĐẦY THÙNG','l',12);
  else if(b===4) s+=bien(8.4,8.4,0,'CHÁY RỪNG','d',14)+nguoi(7.6,8.9,'d')+nguoi(9,9.2,'v');
  else { s+=hang(7.4,5.4,NG[b],.6,0,['l','v']); if(b===3) s+=bien(8.4,8.6,0,'MỦ RỚT GIÁ','v',12); }
  return [s,[8.3,4.4,H*.72]]; },

trai_heo:function(H,b){ var s='';
  s+=hop(1,1.2,4.6,2.8,1.5,'a')+cs('l',1,1.2,4.6,2.8,.3,.8,4,1)+mai(.8,1,5,3.2,1.5,1,'mg',0,'a');
  s+=tru(7.5,2,.85,H,'a')+non(7.5,2,.85,.7,'d',H)+tru(9,3,.5,H*.6,'a')+non(9,3,.5,.5,'d',H*.6);
  /* ruộng lúa */
  s+=phang(.6,4.9,4.8,4.6,b===4?'kho':'thamco',.02)+'<path class="luong'+(b===0?' chin':b===4?' ua':'')+'" style="stroke-width:'+(b===0?2.6:1.6)+'" d="'+[5.3,5.9,6.5,7.1,7.7,8.3,8.9].map(function(v){ return 'M'+P(.8,v).join(' ')+'L'+P(5.2,v).join(' '); }).join('')+'"/>';
  /* chuồng heo */
  s+=phang(5.9,4.4,3.7,3.6,'kho',.02)+day([[5.9,4.4,.5],[9.6,4.4,.5],[9.6,8,.5],[5.9,8,.5],[5.9,4.4,.5]],'nau')+day([[5.9,4.4,0],[5.9,4.4,.5]],'nau')+day([[9.6,4.4,0],[9.6,4.4,.5]],'nau')+hop(6.1,4.6,1.6,.4,.25,'nau');
  var Hs=b===0?[[6.6,5.4,1.25],[7.8,5.2,1.25],[8.9,5.6,1.2],[6.4,6.4,1.2],[7.6,6.3,1.3],[8.8,6.7,1.2],[6.9,7.4,.7],[7.7,7.5,.7],[8.5,7.6,.7]]:b===1?[[6.6,5.4,1.1],[7.9,5.4,1.1],[6.6,6.6,1.1],[8,6.6,1.1],[8.9,7.4,.7]]:b===2?[[6.6,5.5,1],[7.9,5.8,1],[7,6.8,1]]:b===3?[[6.8,5.6,.8],[8,6.6,.8]]:[[6.9,5.3,2.5],[8.6,6.2,2.5],[7.1,7.3,2.5],[3.6,8.6,2.5]];
  Hs.forEach(function(p){ s+=heo(p[0],p[1],b===4,p[2]); });
  if(b===0) s+=sp(2.6,6.8,.2,'<rect class="d t" x="-9" y="-9" width="14" height="8" rx="1.500"/><rect class="k t" x="-2" y="-14" width="7" height="6" rx="1"/><circle class="den" cx="-6" cy="0" r="3.200"/><circle class="den" cx="4" cy="0" r="2.400"/><path class="vang" d="M-17 -6h8v6h-8z"/>',1.2)+[0,1,2].map(function(i){ return hop(3.4+i*.75,9.2,.65,.5,.35,'v')+(i<2?hop(3.75+i*.75,9.2,.65,.5,.35,'v',.35):''); }).join('')+hang(6.2,8.6,4,.8,0,['l','v','x'])+bien(2,4.9,0,'ĐƯỢC MÙA','l',10);
  else if(b===4) s+=ruoi(6.8,5.6,.8)+ruoi(8.4,6.4,.8)+ruoi(7.4,7.4,.8)+nguoi(6.2,8.7,'t')+sp(6.5,8.6,.5,'<path class="khoi doc" style="animation:none;opacity:.600" d="M0 0q8 -8 16 -4q-2 6 -16 4z"/>')+nguoi(9.2,8.9,'t')+bien(7.8,4.4,.5,'DỊCH BỆNH','d',14);
  else { s+=hang(6.2,8.7,NG[b],.8,0,['l','v'])+(b<=2?sp(2.6,9.2,.2,'<rect class="d t" x="-9" y="-9" width="14" height="8" rx="1.500"/><circle class="den" cx="-6" cy="0" r="3.200"/><circle class="den" cx="4" cy="0" r="2.400"/>'):''); if(b===3) s+=bien(7.8,4.4,.5,'GIÁ HEO GIẢM','v',12); }
  return [s,[7.5,2,H+.7]]; },

cua_hang:function(H,b){ TAT=b===4?1:b===3?.5:0; var s='';
  /* đại siêu thị: mái hiên sọc, biển xe đẩy trên nóc */
  s+=hop(.8,.8,8,3.2,2.2,'a')+(b===4?mat('l',.8,.8,8,3.2,0,[[.4,.1],[7.6,.1],[7.6,1.4],[.4,1.4]],'bat')+'<path class="day" style="stroke-width:.600;opacity:.600" d="'+[.35,.6,.85,1.1].map(function(z){ return 'M'+P(1.2,4,z).join(' ')+'L'+P(8.4,4,z).join(' '); }).join('')+'"/>':mat('l',.8,.8,8,3.2,0,[[.4,.1],[7.6,.1],[7.6,1.4],[.4,1.4]],'k l')+cs('l',.8,.8,8,3.2,.15,1.2,8,1))+cs('r',.8,.8,8,3.2,.3,1.4,2,1)+hop(.6,.6,8.4,3.6,.28,'mg',2.2);
  for(var i=0;i<8;i++) s+=da([[.8+i,4,1.55],[1.8+i,4,1.55],[1.8+i,4.7,1.25],[.8+i,4.7,1.25]],(i%2?'a':'d')+' t');
  s+=sp(4.8,2.4,2.5,'<rect class="'+(b===4?'dn t':'d t')+'" x="-17" y="-24" width="34" height="22" rx="3"/><path class="cot" d="M-10 -2v2M10 -2v2"/><path fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" d="M-11 -19h3l3 10h9l2.500 -7h-13"/><circle cx="-4" cy="-6" r="1.500" fill="#fff"/><circle cx="3" cy="-6" r="1.500" fill="#fff"/>',1.1);
  s+=hop(1.1,5.7,.3,.3,H+.6,'b')+sp(1.25,5.85,H+.6,'<rect class="'+(b===4?'dn t':'d t')+'" x="-15" y="-20" width="30" height="20" rx="3"/><text class="bt" y="-7" style="font-size:8.500px">'+(b===4?'NGHỈ':'MART')+'</text>');
  /* bãi xe kẻ vạch, dãy cửa hàng nhỏ */
  s+=phang(2.6,5.2,7,2.3,'dg',.02)+'<path class="vach" style="stroke-dasharray:none;stroke-width:.900" d="'+[3.7,4.8,5.9,7,8.1,9.2].map(function(u){ return 'M'+P(u,5.3).join(' ')+'L'+P(u,6.3).join(' ')+'M'+P(u,6.5).join(' ')+'L'+P(u,7.4).join(' '); }).join('')+'"/>';
  var X=b===0?[[2.75,5.45,'d'],[3.85,5.45,'a'],[4.95,5.45,'x'],[6.05,5.45,'v'],[7.15,5.45,'a'],[8.25,5.45,'d'],[2.75,6.6,'x'],[3.85,6.6,'v'],[4.95,6.6,'a'],[6.05,6.6,'d'],[7.15,6.6,'x'],[8.25,6.6,'a']]:b===1?[[2.75,5.45,'d'],[4.95,5.45,'x'],[6.05,5.45,'v'],[8.25,5.45,'a'],[3.85,6.6,'v'],[6.05,6.6,'d'],[7.15,6.6,'x']]:b===2?[[2.75,5.45,'d'],[6.05,5.45,'x'],[4.95,6.6,'a'],[8.25,6.6,'v']]:b===3?[[4.95,5.45,'a']]:[];
  X.forEach(function(x){ s+=oto(x[0],x[1],x[2]); });
  for(var j=0;j<3;j++){ var u=2.8+j*2.2; s+=hop(u,8,2,1.3,1.3,'a')+(b===4?mat('l',u,8,2,1.3,0,[[.2,.05],[1.8,.05],[1.8,.85],[.2,.85]],'bat'):cs('l',u,8,2,1.3,.1,.8,2,1))+da([[u,9.3,1.25],[u+2,9.3,1.25],[u+2,9.85,.95],[u,9.85,.95]],['d','x','v'][j]+' t'); }
  function xeday(u,v,nga){ return sp(u,v,.1,'<g'+(nga?' transform="rotate(105)"':'')+'><path fill="none" stroke="#364152" stroke-width="1.100" stroke-linejoin="round" d="M-5 -6h2l1.500 5h6l1.500 -4h-8"/><circle class="den" cx="-1" cy="0" r="1"/><circle class="den" cx="3.500" cy="0" r="1"/></g>',nga?2.4:1.3); }
  if(b===0){ s+=hang(.8,8.4,3,.5,.35)+hang(1,9.6,2,.8,0)+xeday(2,9.2)+xeday(1.2,8.9)+bien(5.6,4.7,1.25,'KHAI TRƯƠNG','l',2);
    [[1.6,4.6,'d'],[2.2,4.8,'x'],[2.8,4.6,'v'],[8.2,4.6,'l'],[8.8,4.8,'d']].forEach(function(q,i){ s+=sp(q[0],q[1],1.3,'<path class="cot" style="stroke-width:.600" d="M0 0v-12"/><ellipse class="ao '+q[2]+'" cy="-16" rx="3.600" ry="4.400"/>',1,'lac'); }); s+=phao(4.8,2.4,6.5,'',.3)+phao(8,1.6,4.5,'d',1.2); }
  else if(b===4){ s+=sp(4.8,4,.9,'<path fill="none" stroke="#3A4252" stroke-width="2.200" d="M-4 -6v-4a4 4 0 0 1 8 0v4"/><rect class="vang" x="-6.500" y="-6" width="13" height="10" rx="1.500"/><circle class="den" cy="-2" r="1.500"/><path class="den" d="M-.700 -2h1.400v4h-1.400z"/>',2)+'<path class="day" style="stroke:#8A5A16;stroke-width:1.300" d="'+[1.5,3,6.6,8.1].map(function(u){ return 'M'+P(u,4,.2).join(' ')+'L'+P(u+.9,4,1.5).join(' ')+'M'+P(u+.9,4,.2).join(' ')+'L'+P(u,4,1.5).join(' '); }).join('')+'"/>'+bien(5,4.7,1.25,'SANG NHƯỢNG','d',2)+bien(3.8,9.85,.95,'ĐÓNG CỬA','d',2)+bien(8.2,9.85,.95,'TRẢ MẶT BẰNG','d',2)+xeday(4.6,6.4,1)+xeday(7.4,5.8,1)+codai(3.2,5.8)+codai(6.2,6.8)+codai(8.8,5.6)+codai(1.6,7.6)+codai(9.2,7.2)+sp(6,6,.1,'<path class="sua" d="M0 0l5 1l-1 4l-5 -1zM-22 6l4 -1l1 4l-4 1z"/>'); }
  else { s+=hang(.9,8.6,NG[b],.5,.3)+(b<=2?xeday(2,9.2):''); if(b===3) s+=bien(5.2,4.7,1.25,'XẢ HÀNG 50%','v',2); else if(b===1) s+=bien(5.2,4.7,1.25,'ƯU ĐÃI','l',2); }
  return [s,[7.6,1.4,2.48]]; },

nha_may_tp:function(H,b){ var s='',h=Math.max(3.2,H*.8);
  s+=hop(.8,.8,6.4,3.2,1.9,'a')+cs('l',.8,.8,6.4,3.2,.5,1,6,1)+cs('r',.8,.8,6.4,3.2,.5,1,3,1)+hop(.6,.6,6.8,3.6,.26,'x',1.9)+(b<=2?khoi(2,2,2.2,b===0?3:2):'');
  s+=tru(8.5,1.5,.7,2.9,'k')+tru(8.5,3.2,.7,2.4,'k');
  /* hộp sữa khổng lồ: đứng (bình thường) hoặc đổ ngang (khủng hoảng) */
  s+=hop(1,5.6,2.2,2.2,h,'a')+mat('l',1,5.6,2.2,2.2,0,[[0,h*.3],[2.2,h*.3],[2.2,h*.62],[0,h*.62]],'x l')+mat('r',1,5.6,2.2,2.2,0,[[0,h*.3],[2.2,h*.3],[2.2,h*.62],[0,h*.62]],'x r')+mai(1,5.6,2.2,2.2,h,1,'a',0,'a')+hop(1,6.6,2.2,.2,.35,'x',h+.95)
    +sp(2.1,7.8,h*.4,'<text class="bt" style="font-size:8.500px" transform="skewY(26.600)">SỮA</text>'); 
  if(b===4) s+='<path class="day" style="stroke:#3A4252;stroke-width:1.100" d="M'+P(1.5,7.8,h*.95).join(' ')+'l5 9l-5 7l7 9l-4 8l5 9"/>'+sp(1.9,7.8,h*.22,'<path class="sua" style="stroke:#5B9BE0;stroke-width:1.200" d="M-2 0q-2 8 -1 '+f1(h*.22*11)+'h5q1 -10 0 -'+f1(h*.22*11)+'z"/>')+sp(2.2,8.9,.05,'<path class="sua vung" d="M-22 -8q-18 4 -22 12q-2 9 16 11q30 3 52 -6q12 -7 2 -14q-12 -7 -48 -3z"/>');
  /* bãi cỏ nuôi bò */
  s+=phang(5.6,4.6,4,2.6,'thamco',.02)+day([[5.6,4.6,.4],[9.6,4.6,.4],[9.6,7.2,.4],[5.6,7.2,.4],[5.6,4.6,.4]],'tr');
  (b===0?[[6.6,5.3],[8.4,5.2],[7.4,6.3],[8.9,6.5]]:b===4?[[7.4,5.8]]:b>=3?[[6.8,5.4]]:[[6.6,5.3],[8.4,6]]).forEach(function(p){ s+=bo(p[0],p[1],b>=3); });
  function thung(u,v,z,m){ return hop(u,v,.7,.7,.5,m||'v',z); }
  if(b===0){ for(var i=0;i<3;i++) for(var z=0;z<3-i%2;z++) s+=thung(4.2+i*.8,8,z*.5,z%2?'a':'v'); s+=xt(5.8,8.9,'a','x')+xt(8,9.1,'a','d')+xt(3.6,9.1,'a','x')+hang(7,7.9,4,.6,0,['t','x'])+bien(5.4,4,2.16,'BÁN CHẠY','l',6)+phao(2.1,6.7,h+4.5,'x',.2); }
  else if(b===4){ [[5.2,8],[6.3,8.6],[7.6,8.1],[8.6,8.9],[6.8,9.4],[5.6,9.2],[4.4,8.8]].forEach(function(p,i){ s+=thung(p[0],p[1],0,i%2?'nau':'v')+(i<3?thung(p[0]+.15,p[1]+.1,.5,'nau'):''); }); s+=ruoi(6.4,8.6,1.2)+ruoi(3,8.2,.6)+bien(7.8,7.6,0,'HÀNG TỒN','d',13)+bien(2.4,9.6,0,'HẾT HẠN','d',9); }
  else { for(var j=0;j<(b===3?5:3);j++) s+=thung(4.2+(j%3)*.8,8,Math.floor(j/3)*.5); s+=(b<=2?xt(6,8.9,'a','x'):'')+(b===1?xt(8.2,9.1,'a','d'):'')+hang(7,7.9,NG[b],.6,0,['t','x']); if(b===3) s+=bien(7.8,8.6,0,'KHUYẾN MÃI','v',12); }
  return [s,b===4?[4,2.4,2.16]:[2.1,6.7,h+1]]; },

dc:function(H,b){ TAT=0; var s=hop(1.2,1.2,3.6,3.6,H,'k')+cs2(1.2,1.2,3.6,3.6,.2,H-.3,1,Math.round(H*1.5),'w2')+hop(1,1,4,4,.25,'b',H)+day([[3,3,H+.25],[3,3,H+1.9]]);
  if(b===4) s+=mat('l',1.2,1.2,3.6,3.6,0,[[.3,H*.35],[3.3,H*.35],[3.3,H*.9],[.3,H*.9]],'x l')+sp(3,4.8,H*.62,'<text class="bt" style="font-size:13px" transform="skewY(26.600)">:(</text>');
  /* biển vi mạch trên nóc */
  s+=sp(3,3,H+.25,'<rect class="'+(b===4?'dn t':'b t')+'" x="-9" y="-9" width="18" height="18" rx="2" transform="translate(0 -14)"/><path class="day '+(b===4?'do':'v')+'" style="stroke-width:1.300" d="M-5 -23v-3M0 -23v-3M5 -23v-3M-5 -5v3M0 -5v3M5 -5v3M-9 -19h-3M-9 -14h-3M-9 -9h-3M9 -19h3M9 -14h3M9 -9h3"/><rect x="-4" y="-18" width="8" height="8" rx="1" fill="'+(b===4?'#E5343A':'#35D07F')+'"/>');
  s+=hop(6.3,1.4,.3,.3,1.1,'b')+sp(6.6,1.7,1.9,'<ellipse class="a t" rx="13" ry="9" transform="rotate(-28)"/>')+day([[6.6,1.7,1.9],[7.3,2.2,2.5]])+cay(8.6,1.4,.8)+cay(9,3,.8);
  /* trung tâm dữ liệu: dãy đèn máy chủ */
  s+=hop(1.2,5.6,6.6,2.6,1.6,'b')+cs('l',1.2,5.6,6.6,2.6,.25,1.1,11,3,b>=4?'led4 nhay':b===3?'led3':'led0')+cs('r',1.2,5.6,6.6,2.6,.25,1.1,3,2,'w2')+hop(2,6.1,1.2,1,.4,'a',1.6)+hop(4.2,6.1,1.2,1,.4,'a',1.6)+hop(6.2,6.1,1.2,1,.4,'a',1.6);
  if(b===0) s+=hop(8.2,6.6,1.4,1.4,.3,'a')+sp(8.9,7.3,.4,'<path class="l1" d="M-3 4q3 14 6 0z"/><path class="a t" d="M-4 4v-16q4 -9 8 0v16z"/><path class="d t" d="M-4 -12q4 -9 8 0zM-4 4l-4 3v-8l4 -3zM4 4l4 3v-8l-4 -3z"/><circle class="k t" cy="-7" r="2.200"/>',1.5,'phong')+khoi(8.9,7.3,.3,3)+hang(1.6,9.2,7,.8,0,['x','t','v','l'])+bien(4.4,9.8,0,'LÊN SÀN','l',9)+phao(3,3,H+5.5,'x',.5)+phao(6,4,H,'',1.3)
    +sp(7.6,3.6,3.5,'<path class="b t" d="M-6 -1h12v2h-12z"/><circle class="b t" cx="-6" r="2.400"/><circle class="b t" cx="6" r="2.400"/><circle class="nhay" cy="2" r=".900"/>',1,'lac');
  else if(b===4) s+=khoi(5.4,6.8,2,2,'den',5)+khoi(7.2,6.8,2,3,'den',5)+lua(3.4,8.2,.6,.9)+no(5.6,8.2,1.1,.6)+sp(2,8.2,1.2,'<path class="set nhap" d="M1 -8l-5 8h3.500l-2 7l6.500 -9.500h-3.500z"/>')
    +nguoi(2.4,9.3,'x')+sp(2.4,9.3,0,'<path class="day" style="stroke:var(--da);stroke-width:1.200" d="M-1.500 -5l-1 -4M1.500 -5l1 -4"/>')+nguoi(5,9.5,'t')+sp(5,9.5,0,'<path class="day" style="stroke:var(--da);stroke-width:1.200" d="M-1.500 -5l-1 -4M1.500 -5l1 -4"/>')+sp(7.4,9.2,0,'<path class="d t" d="M-2 0v-8h4v8z"/><path class="day" d="M0 -8v-2h3"/>')+bien(8.6,7.6,0,'SẬP MẠNG','d',14);
  else { s+=hang(1.8,9.2,NG[b],.85,0,['x','t','v'])+hop(8.2,6.6,1.4,1.4,.3,'a')+oto(8.2,8.4,'x'); if(b===3) s+=bien(8.9,7.3,.3,'CẮT GIẢM','v',10); }
  return [s,[1.4,4.6,H+.25]]; },

may_bay:function(H,b){ TAT=b===4?1:0; var s=hop(1,1,5.8,2.6,1.4,'a')+mat('l',1,1,5.8,2.6,0,[[.3,.3],[5.5,.3],[5.5,1.1],[.3,1.1]],b===4?'dn l':'k l')+hop(.8,.8,6.2,3,.25,'x',1.4)+hop(2.6,1.6,2.6,1.2,.5,'k',1.65);
  s+=tru(8.5,2,.42,H,'a')+tru(8.5,2,.86,.75,b===4?'dn':'k',H)+non(8.5,2,.95,.45,'d',H+.75)+(b<=3?sp(8.5,2,H+1.2,'<path class="day do" style="stroke-width:1.400" d="M-7 -3h14"/>',1,b===4?'':'lac'):'');
  s+=phang(.3,6.4,9.4,2.4,'dg',.02)+'<path class="vach" style="stroke-dasharray:9 7;stroke-width:1.600" d="M'+P(.9,7.6).join(' ')+'L'+P(9.1,7.6).join(' ')+'"/>'+phang(4.2,3.8,1.1,2.6,'dg',.02)+phang(.6,3.8,8,1.6,'dg',.02);
  for(var i=0;i<3;i++) s+=hop(1.6+i*2.3,3.65,.3,1,.3,'a',.7);
  if(b===4){ s+=mb(1,4.9,.25,'','bat')+mb(3.4,4.9,.25,'','bat')+mb(5.8,4.9,.25,'','bat')+mb(2.2,7.6,.25,'','bat');
    [[1.2,4.9],[3.6,4.9],[6,4.9]].forEach(function(p){ s+=day([[p[0]+1,p[1]-1.25,.25],[p[0]+1,p[1]-1.5,0]],'nau')+day([[p[0]+1,p[1]+1.25,.25],[p[0]+1,p[1]+1.5,0]],'nau'); });
    s+=sp(6,7.6,.05,'<path class="day v" style="stroke-width:2.200" d="M-9 -4l18 9M9 -4l-18 9"/>')+sp(8.2,7.6,.05,'<path class="day v" style="stroke-width:2.200" d="M-9 -4l18 9M9 -4l-18 9"/>');
    [[.8,6.6],[4.6,6.8],[7,8.4],[9,6.8],[3.4,8.5],[5.4,7.4],[1.4,8.2]].forEach(function(p){ s+=codai(p[0],p[1]); }); s+=bien(3.9,1,1.65,'HỦY CHUYẾN','d',10)+nguoi(2,9.4,'')+sp(2.4,9.5,0,'<rect class="b t" x="-1.500" y="-4" width="3" height="4" rx=".600"/>'); }
  else { var k=b===0?3:b===1?2:1; for(var j=0;j<k;j++) s+=mb(1+j*2.4,4.9,.25);
    if(!GIAM){ s+='<g style="--tb:'+[7,12,18,30][b]+'s">'+mb(.9,7.6,.3,'bay')+'</g>'; if(b===0) s+='<g style="--tb:7s"><g class="bay" style="animation-delay:-3.500s">'+mb(.9,7.6,.3)+'</g></g>'; } else s+=mb(b<=1?5.4:.9,7.6,b<=1?2.6:.3);
    s+=hang(1.2,9.2,NG[b]+(b===0?3:0),.75,0)+(b<=1?sp(2,9.5,0,'<rect class="d t" x="-1.500" y="-4" width="3" height="4" rx=".600"/><rect class="x t" x="6" y="-4" width="3" height="4" rx=".600"/>'):'')+oto(7.4,9,'v')+(b<=1?oto(5.6,9,'v'):'');
    if(b===0) s+=bien(3.9,1,1.65,'KÍN CHUYẾN','l',10)+phao(8.5,2,H+4,'',.7); if(b===3) s+=bien(3.9,1,1.65,'HOÃN CHUYẾN','v',10); }
  return [s,[8.5,2,H+1.2]]; },

cang:function(H,b,o){ TAT=0; var s=(o?phang(-.6,-3.4,11.2,3.4,'n'):''),M=['d','x','a','k','v','d','x','v','a'];
  function tau(u,v,day_,m){ var z=day_?.1:.45,t=da([[u,v,z],[u+6.4,v,z],[u+7.3,v+.65,z],[u+6.4,v+1.3,z],[u,v+1.3,z]],m+' l')+da([[u,v+1.3,z],[u+6.4,v+1.3,z],[u+6.4,v+1.3,z+.6],[u,v+1.3,z+.6]],m+' l')+da([[u,v,z+.6],[u+6.4,v,z+.6],[u+7.3,v+.65,z+.6],[u+6.4,v+1.3,z+.6],[u,v+1.3,z+.6]],m+' t')+hop(u+.2,v+.2,1,.9,.9,'a',z+.6)+cs('l',u+.2,v+.2,1,.9,z+.9,.5,2,1);
    if(day_) for(var i=0;i<4;i++) for(var k=0;k<day_;k++) t+=hop(u+1.5+i*1.15,v+.25,1.05,.8,.6,M[(i+k*2)%9],z+.6+k*.6); return t; }
  s+=tau(1.2,-2.1,b===4?0:b===3?1:b===0?3:2,'b');
  if(b===4) s+=day([[2,-1.4,1],[1,-.2,-.2]])+sp(4.4,-1.4,1.05,'<path class="nut-dat" d="M-20 -6l14 7M-4 -10l14 7M10 -2l10 5"/>');
  /* hai cẩu bờ */
  [2,6].forEach(function(u,i){ s+=hop(u,.3,.3,.3,H,'v')+hop(u+1.5,.3,.3,.3,H,'v');
    s+=(b===4?da([[u+.75,.6,H],[u+.75,-1.6,H+2.6],[u+.75,-1.6,H+2.25],[u+.75,.6,H-.35]],'v r')+hop(u+.55,.3,.4,2,.35,'v',H):hop(u+.55,-2.3,.4,4.6,.35,'v',H));
    s+=hop(u,1.9,.3,.3,H,'v')+hop(u+1.5,1.9,.3,.3,H,'v')+hop(u+.45,.6,.6,.7,.5,'a',H-.5);
    if(b!==4) s+=day([[u+.75,-1.4,H],[u+.75,-1.4,b===0&&i?H-1.4:2]])+(b<=1&&i?hop(u+.25,-1.8,1.05,.8,.6,'d',H-2):'');
    else s+=sp(u+.75,-1.6,H+2.6,'<path fill="#fff" stroke="#5F6E82" stroke-width=".600" d="M-5 -1q3 -5 5 -1q2 -4 5 1q-3 0 -5 2q-2 -2 -5 -2z"/>'); });
  /* bãi container */
  var k=0,hang_=b===0?[3,3,3]:b===1?[2,3,2]:b===2?[1,2,2]:b===3?[1,1,0]:[0,0,0];
  [3.3,4.5,5.7,6.9].forEach(function(v,j){ [1,3.2,5.4].forEach(function(u,i){ var n=Math.max(0,hang_[(i+j)%3]-(j===3?1:0)); if(b===4&&((j===1&&i===0)||(j===2&&i===2))) n=1; for(var z=0;z<n;z++) s+=hop(u,v,2,.85,.72,b===4?'nau':M[k++%9],z*.72); }); });
  s+=hop(7.8,5.6,1.6,1.4,1.2,'a')+cs('l',7.8,5.6,1.6,1.4,.2,.8,2,1)+hop(7.7,5.5,1.8,1.6,.15,'x',1.2);
  function daukeo(u,v,m,co_){ return hop(u+2.1,v+.05,.6,.7,.6,m)+(co_?hop(u,v,2,.8,.72,co_,.15):hop(u,v,2,.8,.15,'b')); }
  if(b===4){ [[1.6,3.8],[4,4.8],[6.4,3.6],[2.4,6.2],[4.6,7.2],[6.6,6.4],[1.2,8.6],[5.4,9],[8.6,8.2],[3.4,9.4]].forEach(function(p){ s+=codai(p[0],p[1]); }); s+=bien(4.4,8.4,0,'VẮNG TÀU','d',14)+nguoi(7.6,8.6,'v'); }
  else { var nk=b===0?3:b===1?2:b===2?1:0; for(var i=0;i<nk;i++) s+=daukeo(.8+i*3,8.5,['d','x','v'][i],b===0||i===0?M[i+2]:''); s+=hang(8,7.6,NG[b],.25,.35,['v','x']); if(b===0) s+=bien(8.6,5.6,1.35,'KÍN BÃI','l',8)+phao(4.4,1.2,H+3,'x',.4); if(b===3) s+=bien(8.6,5.6,1.35,'ÍT HÀNG','v',8); }
  return [s,[2.15,.45,H+.35]]; },

ao_ca:function(H,b){ TAT=b===4?1:0; var s='';
  /* hai ao nuôi, chòi canh, ghe */
  [[.6,.6,4,3],[5.2,.6,4.2,3]].forEach(function(p,i){ s+=phang(p[0],p[1],p[2],p[3],b===4?'n chet':'n',.02)+(b===4?'':'<path class="song" d="M'+P(p[0]+.8,p[1]+1).join(' ')+'l9 4.500M'+P(p[0]+2,p[1]+1.9).join(' ')+'l9 4.500"/>');
    var c=b===4?[[1,1],[2.9,1],[1.8,2.2],[3.4,2.3]]:b===0?[[1,1],[2.4,1.4],[3.2,2.2]]:b<=2?[[1.6,1.4]]:[];
    c.forEach(function(q,j){ s+=sp(p[0]+q[0],p[1]+q[1],.05,b===4?'<ellipse rx="4.500" ry="2" fill="#fff" stroke="#8792A2" stroke-width=".500"/><path d="M4 0l3.500 -2v4z" fill="#fff" stroke="#8792A2" stroke-width=".500"/><path class="day" style="stroke-width:.600" d="M-3 -.800l1.200 1.200M-1.800 -.800l-1.200 1.200"/>'
      :'<path class="x t" d="M-5 0q5 -9 10 0q-5 4 -10 0z" transform="translate(0 -7) rotate(-30)"/><path class="x r" d="M4 -9l5 -4v6z" transform="rotate(-30 0 -7)"/><path class="song" d="M-6 1q6 3 12 0"/>',b===4?2.2:1.4,b===4?'':'lac'); }); });
  s+=day([[4.9,.6,0],[4.9,3.6,0]])+hop(4.5,1.6,.8,.6,.2,'nau',.5)+day([[4.6,1.7,0],[4.6,1.7,.5]],'nau')+day([[5.2,2.1,0],[5.2,2.1,.5]],'nau')+mai(4.4,1.5,1,.8,.7,.45,'v',0,'nau');
  if(b<=3) s+=sp(7.2,2.6,.05,'<path class="nau l" d="M-9 -2l3 5h12l3 -5z"/>'+(b<=2?'<path class="ao v" d="M-1.500 -2v-5q1.500 -1.500 3 0v5z"/><circle class="da" cy="-9.500" r="2"/>':''));
  /* xưởng may: mái bằng hồng, cuộn chỉ khổng lồ, biển áo */
  s+=hop(.8,4.6,5.6,2.8,1.9,'a')+(b===4?mat('l',.8,4.6,5.6,2.8,0,[[.3,.1],[2,.1],[2,1.3],[.3,1.3]],'bat'):cs('l',.8,4.6,1.9,2.8,.1,1.2,1,1,'k l'))+cs('l',2.9,4.6,3.5,2.8,.4,1,4,1)+cs('r',.8,4.6,5.6,2.8,.4,1,3,1)+hop(.6,4.4,6,3.2,.25,'mg',1.9);
  var z0=2.15; s+=tru(2,5.9,.75,.2,'a',z0)+tru(2,5.9,.5,Math.max(1.2,H*.5),b===4?'a':'d',z0+.2)+tru(2,5.9,.75,.2,'a',z0+.2+Math.max(1.2,H*.5));
  s+=sp(4.9,5.8,z0,'<path class="cot" d="M-8 0v-4M8 0v-4"/><rect class="'+(b===4?'dn t':'x t')+'" x="-13" y="-24" width="26" height="20" rx="2.500"/><path fill="#fff" d="M-5 -21l3 1.500h4l3 -1.500l4 3l-2.500 3l-1.500 -1v9h-10v-9l-1.500 1l-2.500 -3z"/>');
  /* dây phơi áo, kiện hàng */
  s+=day([[7,4.6,0],[7,4.6,1.4]])+day([[9.4,6.8,0],[9.4,6.8,1.4]])+day([[7,4.6,1.4],[9.4,6.8,1.4]]);
  var ao_=b===0?5:b===1?4:b===2?3:b===3?1:0; for(var i=0;i<ao_;i++){ var q=P(7.2+i*.45,4.8+i*.42,1.35); s+='<path class="ao '+['d','x','v','l','t'][i]+'" d="M'+(q[0]-3)+' '+q[1]+'l2 1h2l2 -1l1.500 2l-1.500 1v5h-6v-5l-1.500 -1z"/>'; }
  function kien(u,v,z,m){ return hop(u,v,.8,.7,.5,m||'a',z); }
  if(b===0){ for(var j=0;j<4;j++) s+=kien(1+j*.9,8,0,j%2?'x':'a')+kien(1+j*.9,8,.5,j%2?'a':'d'); s+=hop(5,8.6,2,.8,.72,'x',.15)+hop(7.1,8.65,.6,.7,.6,'d')+hang(4.8,7.8,5,.6,0,['d','x','t'])+day([[.8,9.5,0],[.8,9.5,1.7]])+day([[4.4,9.5,0],[4.4,9.5,1.7]])+day([[.8,9.5,1.7],[4.4,9.5,1.7]])+['d','x','v','l','t'].map(function(m,i){ return sp(1.2+i*.7,9.5,1.6,'<path class="ao '+m+'" stroke="#3A4252" stroke-width=".350" d="M-3 0l2 1h2l2 -1l1.500 2l-1.500 1v5h-6v-5l-1.500 -1z"/>',1.7); }).join('')+bien(8.4,8.2,0,'ĐƠN KÍN QUÝ','l',12)+phao(2,5.9,z0+4.5,'d',.9); }
  else if(b===4) s+=bien(1.6,7.4,0,'NGỪNG MÁY','d',9)+[[2.2,8.3,-20,'d'],[3.4,8.2,25,'x'],[4.5,8.5,-8,'v'],[2.8,8.9,12,'t'],[4,9.1,-30,'l'],[3.3,8.6,40,'d'],[3.7,8.7,-5,'x'],[3.5,8.75,18,'v']].map(function(a,i){ return sp(a[0],a[1],.1+i*.14,'<path class="ao '+a[3]+'" stroke="#3A4252" stroke-width=".350" transform="rotate('+a[2]+')" d="M-3 -4l2 1h2l2 -1l1.500 2l-1.500 1v5h-6v-5l-1.500 -1z"/>',2); }).join('')+codai(7.6,7.6)+codai(5.4,8.8)+codai(8.8,9.2)+nguoi(1.4,9.3,'')+ruoi(2.6,2,.6)+ruoi(7.4,1.6,.6);
  else { for(var k=0;k<(b===3?1:3);k++) s+=kien(1+k*.9,8,0,k%2?'x':'a'); s+=hang(4.8,7.8,NG[b],.6,0,['d','x','t'])+(b<=2?hop(5,8.6,2,.8,.72,'x',.15)+hop(7.1,8.65,.6,.7,.6,'d'):''); if(b===3) s+=bien(8.2,8.4,0,'THIẾU ĐƠN','v',12); }
  return [s,[2,5.9,z0+.6+Math.max(1.2,H*.5)]]; }
};

/* ---------- một khu ---------- */
var VMAX; function datVmax(){ VMAX=Math.max.apply(0,DS.map(function(d){ return d.vh; })); } datVmax();
function cao(d){ return 2.6+6.4*Math.sqrt(d.vh/VMAX); }
function soXe(tk){ return tk<75?1:tk<115?2:3; }
function khu(d,i,rieng,be){ B=be===undefined?bac(i):be; TAT=B===4?1:B===3?.5:0; BIEN_N=0; BIEN_MAX=(B===0||B===4)?(B===4&&KB4[d.canh]?0:1):9;
  var r=CANH[d.canh](cao(d),B,rieng), tt=tanThe(d.canh,B,cao(d)), tl=THI?f1(100*(.8+.2*Math.sqrt(d.vh/VMAX)))/100:1;
  var e=10+LE; return '<g style="--mn:var(--tp-n-'+d.canh.replace(/_/g,'-')+')">'+da([[-LE,e,0],[e,e,0],[e,e,-NANG],[-LE,e,-NANG]],'mt l')+da([[e,e,0],[e,-LE,0],[e,-LE,-NANG],[e,e,-NANG]],'mt r')+phang(-LE,-LE,e+LE,e+LE,'via')
    +'<polygon class="nen" points="'+ds([[0,0],[10,0],[10,10],[0,10]])+'"/>'+tt[0]+'<g class="canh'+(THI?' pv'+i%4:'')+'"'+(tl<1?' transform="translate(0 '+f1(100*(1-tl))+') scale('+tl+')"':'')+'>'+r[0]+(THI?co(r[1],i,i===0):'')+'</g>'+tt[1]+(THI?'':co(r[1]))+'</g>'; }
/* lô rời (loRoi): cảnh không có biển trên tường thì cắm một biển chữ ở góc trước bên trái lô. Thị trấn không ghi mã trong mô hình (Hưng 26/12/2026): mã nằm ở nhãn dưới lô */
function bienMa(t){ var p=P(.9,9.2,0),w=t.length*6.4+9,x=p[0],y=p[1]-15; return '<path class="cot cb" d="M'+x+' '+p[1]+'V'+y+'"/><rect class="bn ma" x="'+f1(x-w/2)+'" y="'+f1(y-13)+'" width="'+f1(w)+'" height="13" rx="2.500"/><text class="bt ma" x="'+x+'" y="'+f1(y-3.3)+'">'+t+'</text>'; }
function nhanAria(d,i){ var b=bac(i); return d.ten+': '+BAC[b][0]+' ('+dau(d.x.s,0)+' điểm); '+KHUNG.map(function(k,j){ return k[0]+' '+dau(d.p[j],1)+'%'; }).join(', ')+(THI?'. Mở trang mã.':'; pha '+PHA[d.pha][0]+'. Mở trang ngành.'); }

/* ---------- bản đồ thành phố ---------- */
/* ---------- môi trường quanh thành phố theo tâm lý thị trường (dac-ta/thanh-pho-nganh.md mục 6.5) ----------
   Script hằng đêm chọn môi trường và ghi vào nganh-pho.json mục mt {ma, ly, fed:{n, ls, doi12}}; trang chỉ vẽ môi trường đang bật.
   Không có mt (hoặc lỗi) thì là Biển xanh. Xem thử: ?mt=mua_bao|chien_tranh|sa_mac|hung_phan|zombie|thue_quan và ?fed=-5..5.
   Mọi vật đặt vào ô biển trống tính từ vị trí các khu (không che khu, nhãn), chia đều hai bên; chuyển động dùng lớp có sẵn nên tự tắt khi giảm chuyển động. */
var MT=SO.mt||null, MT_THU=(/[?&]mt=([a-z_]+)/.exec(location.search)||[])[1], FED_THU=(/[?&]fed=(-?\d)/.exec(location.search)||[])[1];
var MT_TEN={hung_phan:'Thị trường hưng phấn như trời có cầu vồng',mua_bao:'Thị trường suy yếu như mưa bão',chien_tranh:'Thị trường hoảng sợ như chiến tranh',sa_mac:'Thanh khoản cạn như sa mạc',zombie:'Đại dịch lan như zombie vây thành phố',thue_quan:'Thuế quan siết như quân Mỹ vây cảng'};
function mtMa(){ var m=MT_THU||(MT&&MT.ma)||''; return MT_TEN[m]?m:''; }
function mtFed(){ var n=FED_THU!==undefined?+FED_THU:(MT&&MT.fed&&MT.fed.n)||0, F=MT&&MT.fed, ly='';
  if(F&&typeof F.ls==='number'){ var d=Math.abs(F.doi12||0).toFixed(2).replace('.',','); ly='Fed: lãi suất '+F.ls.toFixed(2).replace('.',',')+'%, '+(F.doi12>0?'tăng '+d+' điểm %':F.doi12<0?'giảm '+d+' điểm %':'giữ nguyên')+' trong 12 tháng'; }
  return [Math.max(-5,Math.min(5,n||0)),ly]; }
function mtGhiChu(){ var ma=mtMa(), f=mtFed(), n=Math.abs(f[0]), a=[]; if(MT&&MT.ly&&!MT_THU) a.push(MT.ly); if(n) a.push(n+' '+(f[0]>0?'diều hâu':'bồ câu')+(f[1]?' ('+f[1]+')':'')); return [MT_TEN[ma]||'',a.join(' · ')]; }
var veMT=(function(){
  function g(x,y,s,t,cl){ return '<g'+(cl?' class="'+cl+'"':'')+' transform="translate('+x+' '+y+')'+(s&&s!==1?' scale('+s+')':'')+'">'+t+'</g>'; }
  var MAY='M-16 0a7 7 0 0 1 3 -13a10 10 0 0 1 18 -3a8 8 0 0 1 9 16z';
  function may(p,s,m){ return g(p[0],p[1],s,'<path d="'+MAY+'" fill="'+m+'"/>'); }
  function set(x,y,s){ return g(x,y,s,'<path class="nhap" d="M2 0l-8 14h5l-4 13l11 -17h-5l5 -10z" fill="#FFD32A" stroke="#C98600" stroke-width=".6"/>'); }
  function khoi(x,y,n,r,m){ var s=''; for(var i=0;i<n;i++) s+='<circle class="khoi" cx="'+(x+i*2+(i%2?3:-3))+'" cy="'+f1(y-4-i*r*1.3)+'" r="'+f1(r+i*1.6)+'" style="fill:'+m+';animation-delay:-'+(i*4.5/n).toFixed(1)+'s"/>'; return s; }
  function no(x,y,s){ var d='',i,a,r; for(i=0;i<16;i++){ a=i*Math.PI/8; r=i%2?6:13; d+=(i?'L':'M')+(Math.cos(a)*r).toFixed(1)+' '+(Math.sin(a)*r).toFixed(1); } return g(x,y,s,'<path class="no" d="'+d+'Z"/>'); }
  function tau(p,s,co){ return g(p[0],p[1],s*1.3,'<g class="troi" style="--tt:'+(30+Math.abs(p[0]+p[1])%25)+'s"><path d="M-36 0l9 10h46l13 -10z" fill="#4E5868"/><path d="M-27 10h46l3 -2.500h-51z" fill="#394250"/><rect x="-15" y="-9" width="24" height="9" fill="#76818F"/><rect x="-9" y="-17" width="11" height="8" fill="#8D98A6"/><path d="M-3.500 -17v-11M-7 -24h7" stroke="#394250" stroke-width="1.200" fill="none"/><rect x="11" y="-4.500" width="15" height="2.600" fill="#2B323D"/><rect x="-30" y="-3.500" width="11" height="2.400" fill="#2B323D"/><circle cx="12" cy="-3" r="3.200" fill="#5C6675"/>'+(co?'<g transform="translate(-3.500 -28)"><rect width="11" height="7" fill="#fff"/><path d="M0 1.200h11M0 3.500h11M0 5.800h11" stroke="#C8303A" stroke-width="1.100"/><rect width="4.800" height="3.600" fill="#2D4E9E"/></g>':'')+'</g>'); }
  function mb(p,s,lat){ return g(p[0],p[1],s,'<g'+(lat?' transform="scale(-1 1)"':'')+'><path d="M-46 4l30 -3" stroke="#fff" stroke-width="1.500" opacity=".7" stroke-dasharray="6 4"/><path d="M0 0l-16 5l-6 -1.500l-9 2.500l3 -6l-3 -5l9 1.500l4 -2.500z" fill="#465061"/><path d="M-10 -2.500l-9 -9h5l10 8z" fill="#343C49"/><path d="M-4 -.500l4 .500l-4 1.500z" fill="#9CC3E6"/></g>'); }
  function zombie(x,y,s,tre){ return g(x,y,s,'<g class="nhun" style="animation-delay:-'+(tre||0).toFixed(2)+'s"><ellipse cx="0" cy=".500" rx="4.500" ry="1.600" fill="#000" opacity=".16"/><path d="M-1.500 0v-3.500M1.500 0v-3.500" stroke="#3D4A52" stroke-width="1.500"/><rect x="-2.300" y="-9" width="4.600" height="6" rx="1" fill="#6C7A66"/><path d="M1.500 -7.800h5.500M1.500 -6h5" stroke="#9BC873" stroke-width="1.300" stroke-linecap="round"/><circle cx=".300" cy="-11" r="2.500" fill="#9BC873"/><path d="M-.500 -11.300h.01M1.300 -11.300h.01" stroke="#22301F" stroke-width="1" stroke-linecap="round"/></g>'); }
  function linh(x,y,s){ return g(x,y,s,'<ellipse cx="0" cy=".500" rx="4.500" ry="1.600" fill="#000" opacity=".16"/><path d="M-1.500 0v-3.500M1.500 0v-3.500" stroke="#3A4630" stroke-width="1.500"/><rect x="-2.300" y="-9" width="4.600" height="6" rx="1" fill="#6B7A4B"/><circle cx="0" cy="-11" r="2.300" fill="#E6C29A"/><path d="M-2.900 -11.300a2.900 2.900 0 0 1 5.800 0z" fill="#4B5A35"/><path d="M-3.500 -4.500l8 -5" stroke="#23272F" stroke-width="1.200" stroke-linecap="round"/>'); }
  function xuongrong(p,s){ return g(p[0],p[1],s,'<ellipse cx="0" cy="0" rx="7" ry="2.200" fill="#000" opacity=".12"/><path d="M0 0v-17M0 -8h-5.500v-5M0 -6h5.500v-6" stroke="#4E9B5B" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'); }
  function thuyenCan(p,s,r){ return g(p[0],p[1],s,'<g transform="rotate('+r+')"><path d="M-17 0l4 6h24l6 -6z" fill="#8A5A3B"/><path d="M-2 0v-17l10 14z" fill="#F4F6F9" stroke="#8792A2" stroke-width=".500"/></g>'); }
  function con(x,y,m){ return '<g transform="translate('+x+' '+y+')"><path d="M0 0l12 6v7l-12 -6z" fill="'+m+'"/><path d="M12 6l7 -3.500v7l-7 3.500z" fill="'+m+'" opacity=".75"/><path d="M0 0l7 -3.500l12 6l-7 3.500z" fill="'+m+'" opacity=".55"/></g>'; }
  function rao(x,y){ return '<g transform="translate('+x+' '+y+')"><path d="M0 0l16 8" stroke="#fff" stroke-width="3.200"/><path d="M0 0l16 8" stroke="#D71920" stroke-width="3.200" stroke-dasharray="3.500 3.500"/><path d="M1 0v5M15 8v5" stroke="#3C4450" stroke-width="1.200"/></g>'; }
  function bienChu(x,y,t,m){ var w=t.length*5.2+12; return '<g transform="translate('+x+' '+y+')"><path d="M0 0v14" stroke="#3C4450" stroke-width="1.400"/><rect x="'+(-w/2)+'" y="-13" width="'+w+'" height="13" rx="2.500" fill="'+m+'" stroke="#fff" stroke-width=".800"/><text x="0" y="-3.500" text-anchor="middle" style="font:800 8px var(--phong);fill:#fff">'+t+'</text></g>'; }
  function cay(x,y){ return '<ellipse class="bai" cx="'+x+'" cy="'+y+'" rx="20" ry="7"/><path d="M'+x+' '+y+'v-24m0 10l-12 -9m12 3l11 -8" stroke="#6B4A33" stroke-width="2.600" stroke-linecap="round" fill="none"/>'; }
  function chim(x,y,loai,lat,ly){ var hawk=loai>0, th=hawk?'#6B4A2B':'#FFFFFF', canh=hawk?'#4A311A':'#D8DEE8';
    return '<g class="tp-chim" transform="translate('+x+' '+y+')'+(lat?' scale(-1 1)':'')+'">'+(ly?'<title>'+ly+'</title>':'')+'<ellipse cx="0" cy="-6" rx="4.200" ry="6" fill="'+th+'" stroke="#3C4450" stroke-width=".500"/><path d="M-3.500 -8c-3 3 -3 7 -1 10c2 -2 3 -6 3 -9z" fill="'+canh+'"/><circle cx="1.200" cy="-12.500" r="3.100" fill="'+th+'" stroke="#3C4450" stroke-width=".500"/><circle cx="2.200" cy="-13" r=".700" fill="#14171D"/>'+(hawk?'<path d="M3.900 -12.600l3.200 1.400l-3.200 .900z" fill="#F2A600"/><path d="M.400 -14.600l3 .900" stroke="#14171D" stroke-width=".900" stroke-linecap="round"/>':'<path d="M4.100 -12.400l2.600 .700l-2.600 .700z" fill="#F29A4A"/><path d="M6 -11.500c3 -1 5 0 6 2M8 -11.300l1 -2.200M10 -10.700l1.800 -1.600" stroke="#4E9B5B" stroke-width="1" fill="none" stroke-linecap="round"/>')+'<path d="M-1 0v2M1 0v2" stroke="#F2A600" stroke-width=".900"/></g>'; }
  /* điểm trên bãi cát quanh đảo (cho zombie, lính đứng) */
  var BAI=[[-234,596],[-205,604],[14,606],[46,600],[273,606],[300,598],[553,596],[586,466],[607,368],[-547,466],[-514,314],[-500,300],[575,560],[-340,600],[160,606],[430,604]];
  return function(ma,fed){
    /* ô biển trống: lưới điểm không nằm trên khu nào (kể cả bãi cát, lề m ô) và không có khu nào ngay phía trước che mất. Cỡ 2 = chỗ rộng, 1 = chỗ hẹp */
    var Mg=G+2.2, tlv=(ve.clientWidth||KB[2])/KB[2], CHO=[], da=[], X0=KB[0], Y0=KB[1], X1=KB[0]+KB[2], Y1=KB[1]+KB[3], k=0, x, y, c;
    function tr(x,y,m){ var s=(y-1.5*Z)/(C/2), d=x/C, u=(s+d)/2, v=(s-d)/2; return !DS.some(function(q){ var a=q.o[0]*PP,b=q.o[1]*PP; return u>=a-Mg-m&&u<=a+10+Mg+m&&v>=b-Mg-m&&v<=b+10+Mg+m; }); }
    function tr3(x,y,m){ return tr(x,y,m)&&tr(x,y+45,m)&&tr(x,y+90,m); }
    for(y=Y0+30;y<=Y1-18;y+=38,k++) for(x=X0+40+(k%2)*23;x<=X1-40;x+=46){ c=tr3(x,y,3.5)?2:tr3(x,y,1.5)?1:0; if(c&&!(x<X0+300&&y>Y1-80)&&!(x<X0+500/tlv&&y<Y0+56/tlv)&&!(ma==='thue_quan'&&X1>=740&&x>500&&y>450)) CHO.push([x,y,c]); }   /* chừa góc dưới trái cho dòng chú thích, góc trên trái cho cụm chuyển khung */
    var giua=0;
    function lay(n,co,dmin,ben){ var ra=[],T=[0,0]; da.forEach(function(q){ T[q[0]<giua?0:1]++; });
      for(var i=0;i<n;i++){ var chon=null,diem=-1e9;
        CHO.forEach(function(p,j){ if(p[2]<co) return; var b=p[0]<giua?0:1; if(ben&&(ben<0)!==(b===0)) return;
          var d=1e9; da.forEach(function(q){ d=Math.min(d,Math.sqrt((p[0]-q[0])*(p[0]-q[0])+(p[1]-q[1])*(p[1]-q[1])*2.5)); }); if(d<dmin) return;
          var sc=Math.min(d,420)+(j*7919)%97-(T[b]>T[1-b]?500:0); if(sc>diem){ diem=sc; chon=p; } });
        if(!chon) break; da.push(chon); T[chon[0]<giua?0:1]++; ra.push(chon); }
      return ra; }
    function gocTrai(){ var p=CHO.filter(function(q){ return q[2]>1&&q[1]<Y0+90&&!da.some(function(d){ return Math.abs(d[0]-q[0])<70&&Math.abs(d[1]-q[1])<50; }); }).sort(function(a,b){ return a[0]-b[0]; })[0]; if(p) da.push(p); return p?[p]:[]; }
    var D='', T='', rong=X1>=740, i, f=fed[0], nf=Math.abs(f);
    /* Fed: mỗi bước 0,25 điểm % một cây có chim đậu (diều hâu khi tăng, bồ câu khi giảm) */
    lay(nf,2,90).forEach(function(p,i){ D+=cay(p[0],p[1]+8)+(i%2?chim(p[0]+11,p[1]-6,f,1,fed[1]):chim(p[0]-12,p[1]-7,f,0,fed[1])); });
    if(ma==='hung_phan'){ ['#E5484D','#F2A600','#F9D949','#3DAA63','#3B82F6','#7C5CD6'].forEach(function(m,i){ var r=372-i*8, cx=(X0+Math.min(X1,640))/2; D+='<path d="M'+f1(cx-r)+' 430a'+r+' '+r+' 0 0 1 '+(r*2)+' 0" fill="none" stroke="'+m+'" stroke-width="8" opacity=".85"/>'; });
      var tia=''; for(i=0;i<12;i++){ var a=i*Math.PI/6; tia+='M'+(Math.cos(a)*26).toFixed(1)+' '+(Math.sin(a)*26).toFixed(1)+'L'+(Math.cos(a)*36).toFixed(1)+' '+(Math.sin(a)*36).toFixed(1); }
      gocTrai().forEach(function(p){ T+=g(p[0],p[1]+6,.8,'<circle r="20" fill="#FFD84D"/><path class="nhap" d="'+tia+'" stroke="#FFC531" stroke-width="3" stroke-linecap="round"/>'); });
      lay(rong?4:3,2,150).forEach(function(p,i){ T+=may(p,1.2+i%2*.3,'#fff'); });
      lay(rong?3:2,1,90).forEach(function(p){ D+=g(p[0],p[1],1.1,'<path class="troi" d="M0 0q5 -6 10 0q5 -6 10 0M26 -12q4 -5 8 0q4 -5 8 0M-20 -16q4 -5 8 0q4 -5 8 0" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>'); }); }
    else if(ma==='mua_bao'){ var mua='',song=''; for(k=0;k<170;k++) mua+='M'+f1(X0+20+(k*173)%(KB[2]-30))+' '+(Y0+4+(k*97)%600)+'l-7 22';
      for(k=0;k<46;k++) song+='M'+f1(X0+26+(k*211)%(KB[2]-90))+' '+(Y0+20+(k*127)%580)+'q7 -8 14 0q7 8 14 0q7 -8 14 0';
      D+='<path class="mt-song" d="'+song+'"/><path class="mua mt-mua" d="'+mua+'"/>';
      lay(rong?3:2,2,110).forEach(function(p,i){ D+=thuyenCan(p,1.1,i%2?22:-26); });
      lay(rong?8:6,2,120).forEach(function(p,i){ T+=may(p,1.5+(i%3)*.3,i%2?'#4B5565':'#3A4350')+(i%3===0?set(p[0]+4,p[1]+8,1.2):''); }); }
    else if(ma==='chien_tranh'){ lay(rong?6:4,2,105).forEach(function(p,i){ D+=tau(p,rong?1+(i%3)*.12:.8); });
      lay(rong?4:3,1,70).forEach(function(p,i){ D+=no(p[0],p[1],1-(i%2)*.15)+khoi(p[0],p[1]-4,4,6,'#2B2F38'); });
      lay(rong?6:4,2,90).forEach(function(p,i){ T+=mb(p,1.1+(i%2)*.2,p[0]>giua?1:0); });
      lay(1,2,100).forEach(function(p){ T+=g(p[0]-38,p[1]+14,1,'<rect x="-4" y="-22" width="84" height="16" rx="8" fill="#D71920"/><text x="38" y="-10.500" text-anchor="middle" style="font:800 9px var(--phong);fill:#fff">CÒI BÁO ĐỘNG</text>'); }); }
    else if(ma==='sa_mac'){ var cat=''; for(k=0;k<34;k++) cat+='M'+f1(X0+30+(k*233)%(KB[2]-90))+' '+(Y0+26+(k*149)%570)+'q22 -12 44 0';
      D+='<path class="mt-con" d="'+cat+'"/>';
      lay(rong?4:2,2,110).forEach(function(p,i){ D+=thuyenCan(p,1.15,i%2?-18:22); });
      lay(1,1,60).forEach(function(p){ D+=g(p[0],p[1],1.3,'<path d="M-9 0a9 6 0 0 1 18 0zM-5 0v4M0 0v5M5 0v4" fill="#F4EFE0" stroke="#A79A7A" stroke-width=".800"/><circle cx="-3" cy="-2.500" r="1.400" fill="#6B5F45"/><circle cx="3" cy="-2.500" r="1.400" fill="#6B5F45"/>'); });
      lay(rong?12:8,1,62).forEach(function(p,i){ D+=xuongrong([p[0],p[1]+6],.9+(i%3)*.2); });
      gocTrai().forEach(function(p){ T+=g(p[0],p[1]+6,.8,'<circle r="22" fill="#FFB83D"/><circle class="nhap" r="30" fill="none" stroke="#FFB83D" stroke-width="3" opacity=".5"/>'); }); }
    else if(ma==='zombie'){ var thung='<rect x="-5" y="-12" width="10" height="12" rx="2" fill="#F2C230" stroke="#8A6A00" stroke-width=".600"/><circle cy="-6" r="3" fill="none" stroke="#23272F" stroke-width="1.200"/><circle cy="-6" r="1" fill="#23272F"/>';
      lay(rong?4:2,2,120).forEach(function(p,i){ D+=g(p[0],p[1],1,'<ellipse rx="42" ry="13" fill="#9BC873" opacity=".5"/>')+(i<2?g(p[0]+16,p[1]+2,1.3,thung):'')+khoi(p[0]-8,p[1]-4,4,6,'#B4D334'); });
      lay(rong?14:8,1,48).forEach(function(p,i){ D+=g(p[0],p[1]+3,1,'<ellipse rx="11" ry="3.500" fill="#fff" opacity=".45"/>')+zombie(p[0],p[1],1.6+(i%3)*.25,i*.29); });
      BAI.forEach(function(p,i){ if(p[0]<X1-12) T+=zombie(p[0],p[1],1.5+(i%3)*.2,i*.37); });
      lay(2,2,150).forEach(function(p){ T+=may(p,1.9,'#7FA388'); }); }
    else if(ma==='thue_quan'){ var M=['#D9534F','#3B82F6','#F2A600','#3DAA63'];
      if(rong){ D+=g(613,518,1,'<path d="M-10 6l60 30l56 -28l-60 -30z" fill="#6B7684"/><path d="M-10 6v6l60 30v-6zM50 36v6l56 -28v-6z" fill="#4E5868"/>'); for(i=0;i<5;i++) D+=con(628+i*21,512+i*10.5-(i%2)*13,M[i%4]);
        D+=bienChu(690,500,'THUẾ QUAN','#D71920')+g(742,560,1.3,'<circle r="8" fill="#D71920" stroke="#fff" stroke-width="1.200"/><rect x="-5" y="-1.500" width="10" height="3" fill="#fff"/>'); }
      else lay(1,2,100,1).forEach(function(p){ D+=bienChu(p[0],p[1]+10,'THUẾ QUAN','#D71920'); });
      lay(rong?5:4,2,105).forEach(function(p,i){ D+=tau(p,rong?1.05+(i%3)*.15:.8,1); });
      T+=rao(552,566)+rao(572,576)+rao(-572,476)+rao(-552,486);
      [[575,468],[600,372],[560,598],[540,586],[-547,466],[-514,314],[-234,596],[-205,604]].forEach(function(p){ T+=linh(p[0],p[1],1.6); });
      lay(2,2,150).forEach(function(p){ T+=may(p,1.7,'#6C7889'); }); }
    return [D?'<g class="mt-l" clip-path="url(#tp-bien)">'+D+'</g>':'', T?'<g class="mt-l mt-t" clip-path="url(#tp-bien)">'+T+'</g>':''];
  };
})();
function vePho(){
  var X0=KB[0],Y0=KB[1],W=KB[2],HH=KB[3],nh='',s='<svg viewBox="'+X0+' '+Y0+' '+W+' '+HH+'" role="group" aria-label="'+(THI?'Thị trấn ngành '+SO.nganh+': mỗi lô là một mã':'Bản đồ 18 ngành dạng thành phố trên đảo')+'"><rect class="bien-n" x="'+X0+'" y="'+Y0+'" width="'+W+'" height="'+HH+'" rx="18"/><clipPath id="tp-bien"><rect x="'+X0+'" y="'+Y0+'" width="'+W+'" height="'+HH+'" rx="18"/></clipPath>',k,w='';
  for(k=0;k<70;k++){ w+='M'+f1(X0+18+(k*211)%(W-50))+' '+f1(Y0+16+(k*127)%(HH-28))+'q4 -2.500 8 0q4 2.500 8 0'; } s+='<path class="song" d="'+w+'"/>'; var mtm=mtMa(), E=['','']; try{ E=veMT(mtm,mtFed()); }catch(e){ mtm=''; } goc.setAttribute('data-mt',mtm); s+=E[0];
  var O=DS.map(function(d,i){ return [d,i,d.o[0]*PP,d.o[1]*PP]; }).sort(function(a,b){ return (a[2]+a[3])-(b[2]+b[3])||a[2]-b[2]; }), co={};
  DS.forEach(function(d){ co[d.o[0]+'_'+d.o[1]]=1; }); function o(c,r){ return co[c+'_'+r]; }
  /* bãi cát, rồi nền đường nhựa bao quanh từng khu (hai khu kề nhau chung một con đường rộng G) */
  var M=G+2.2; O.forEach(function(x){ var u=x[2],v=x[3]; s+=da([[u-M,v-M,-1.5],[u+10+M,v-M,-1.5],[u+10+M,v+10+M,-1.5],[u-M,v+10+M,-1.5]],'bai'); });
  O.forEach(function(x){ var u=x[2]-G,v=x[3]-G,n=10+2*G; s+=da([[u,v+n,0],[u+n,v+n,0],[u+n,v+n,-1.5],[u,v+n,-1.5]],'de l')+da([[u+n,v+n,0],[u+n,v,0],[u+n,v,-1.5],[u+n,v+n,-1.5]],'de r')+phang(u,v,n,n,'nhua'); });
  /* vạch tim đường: một path cho cả thành phố */
  var vd='', h=G/2; function vach(a,b){ var p=P(a[0],a[1]),q=P(b[0],b[1]); vd+='M'+p[0]+' '+p[1]+'L'+q[0]+' '+q[1]; }
  O.forEach(function(x){ var d=x[0],u=x[2],v=x[3],c=d.o[0],r=d.o[1]; vach([u-h,v-h],[u-h,v+10+h]); vach([u-h,v-h],[u+10+h,v-h]);
    if(!o(c+1,r)) vach([u+10+h,v-h],[u+10+h,v+10+h]); if(!o(c,r+1)) vach([u-h,v+10+h],[u+10+h,v+10+h]); });
  s+='<path class="lan" d="'+vd+'"/>';
  /* xe: mỗi ngành góp 1 đến 3 xe theo mức giao dịch so thường lệ, chạy hết đoạn đường liền mạch cạnh khu. Xe cao chỉ đi làn gần người xem để không bị bệ khu phía sau che. */
  var xs=[], MAU=['d','x','v','a','b'];
  DS.forEach(function(d,i){ var c=d.o[0],r=d.o[1],L=XE_NGANH[d.canh]||['oto'],n=soXe(d.tk);
    for(var j=0;j<n;j++){ var loai=L[j%L.length],cao=XE_CAO[loai],tr=(i+j)%2?'v':'u',sg=cao?(tr==='u'?1:-1):((i+j*2)%3?1:-1),line=(tr==='u'?r:c)+((i>>1)+j)%2,a,b;
      if(tr==='u'){ a=b=c; while(o(a-1,line)||o(a-1,line-1)) a--; while(o(b+1,line)||o(b+1,line-1)) b++; }
      else { a=b=r; while(o(line,a-1)||o(line-1,a-1)) a--; while(o(line,b+1)||o(line-1,b+1)) b++; }
      var t0=a*PP-h,t1=b*PP+10+h,tam=line*PP-h+(tr==='u'?sg*.5:-sg*.5),d0=sg>0?t0:t1,d1=sg>0?t1:t0,A=tr==='u'?P(d0,tam):P(tam,d0),Z2=tr==='u'?P(d1,tam):P(tam,d1),T=f1((t1-t0)/1.5),f=(i*.37+j*.41)%1;
      xs.push([tam,'<g transform="translate('+A[0]+' '+A[1]+')"><g class="xe" style="--dx:'+f1(Z2[0]-A[0])+'px;--dy:'+f1(Z2[1]-A[1])+'px;--t:'+T+'s;--f:'+f.toFixed(2)+';animation-delay:-'+f1(T*f)+'s">'+xeLan(loai,tr,sg,MAU[(i+j)%5])+'</g></g>']); } });
  s+=xs.sort(function(a,b){ return a[0]-b[0]; }).map(function(x){ return x[1]; }).join('');
  /* thuyền trên biển */
  function tai(x,y,t){ return '<g transform="translate('+x+' '+y+')">'+t+'</g>'; }
  if(!THI&&mtm!=='sa_mac'&&mtm!=='chien_tranh'&&mtm!=='thue_quan') s+='<g clip-path="url(#tp-bien)">'+tai(-272,-69,'<g class="troi">'+da([[6,27.2,-1.4],[9.4,27.2,-1.4],[10.2,27.8,-1.4],[9.4,28.4,-1.4],[6,28.4,-1.4]],'b l')+hop(6.3,27.4,1,.8,.6,'a',-1.4)+hop(7.5,27.45,.8,.7,.5,'d',-1.4)+hop(8.4,27.45,.8,.7,.5,'x',-1.4)+'</g>')
    +tai(-700,180,'<g class="troi" style="--tt:60s;animation-direction:alternate-reverse">'+da([[52,27,-1.4],[54.4,27,-1.4],[55,27.5,-1.4],[54.4,28,-1.4],[52,28,-1.4]],'a l')+da([[53,27.5,-1.4],[53,27.5,1.2],[54.6,27.5,-1.2]],'a t')+da([[53,27.5,-1.4],[53,27.5,.8],[52,27.5,-1.2]],'d t')+'</g>')
    +tai(399,305,'<g class="troi" style="--tt:38s">'+da([[30,27.6,-1.4],[31.6,27.6,-1.4],[32,27.9,-1.4],[31.6,28.2,-1.4],[30,28.2,-1.4]],'nau l')+nguoi(30.8,27.9,'v',-1.3)+'</g>')
    +tai(659,225,'<g class="troi" style="--tt:52s">'+da([[30,27.6,-1.4],[31.6,27.6,-1.4],[32,27.9,-1.4],[31.6,28.2,-1.4],[30,28.2,-1.4]],'nau l')+nguoi(30.8,27.9,'d',-1.3)+'</g>')+'</g>';
  O.forEach(function(x){ var d=x[0],i=x[1],b=bac(i),t=P(x[2],x[3]);
    s+='<a href="'+WEB+d.trang+NEO+'" class="b'+b+'" data-i="'+i+'" aria-label="'+nhanAria(d,i)+'" style="--pha:'+mauCo(d)+'"><g transform="translate('+t[0]+' '+f1(t[1]-NANG*Z)+')">'+khu(d,i)+'</g></a>';
    var n=P(x[2]+10+LE,x[3]+10+LE), w2=d.ten.length*4.7+46;
    nh+='<g class="nhan b'+b+'" data-n="'+i+'" transform="translate('+n[0]+' '+f1(n[1]+3)+')"><g class="nk"><rect x="'+f1(-w2/2)+'" y="-7" width="'+f1(w2)+'" height="14" rx="7"/><g transform="translate('+f1(-w2/2+7.6)+' 0)"><circle r="4.800"/><path transform="scale(.580)" d="'+BAC[b][2]+'"/></g><text class="tnh" x="'+f1(-w2/2+14.6)+'" y="3.100" style="text-anchor:start">'+d.ten+'</text><text class="pt" data-n="'+i+'" x="'+f1(w2/2-6)+'" y="3.100" style="text-anchor:end"></text></g></g>'; });
  return s+E[1]+nh+'</svg>';
}
/* ---------- danh sách gọn (màn hình hẹp, không có mô hình) ---------- */
function veDs(){
  return '<ul class="tp-ds">'+DS.map(function(d,i){ var b=bac(i); return [d.x.s,'<li><a href="'+WEB+d.trang+NEO+'" class="b'+b+'" data-i="'+i+'" aria-label="'+nhanAria(d,i)+'"><b>'+d.ten+'</b>'+chip(b)+'<em></em></a></li>']; }).sort(function(a,b){ return b[0]-a[0]; }).map(function(x){ return x[1]; }).join('')+'</ul>';
}

/* một lô rời cho khối khác mượn: cảnh canh cao H, bậc b (0..4), biển ghi chữ bien, bộ màu tường pv (0..3). Trả [svg trong hệ tọa độ của lô, điểm neo trên nóc [u,v,z]] */
function loRoi(canh,H,b,bien,pv){ B=b; TAT=B===4?1:B===3?.5:0; BIEN_N=0; BIEN_MAX=(B===0||B===4)?(B===4&&KB4[canh]?0:1):9; TEN_MA=bien||''; CO_BIEN=0;
  var r=CANH[canh](H,B), tt=tanThe(canh,B,H), e=10+LE, coBien=CO_BIEN; TEN_MA='';
  return ['<g style="--mn:var(--tp-n-'+canh.replace(/_/g,'-')+')">'+da([[-LE,e,0],[e,e,0],[e,e,-NANG],[-LE,e,-NANG]],'mt l')+da([[e,e,0],[e,-LE,0],[e,-LE,-NANG],[e,e,-NANG]],'mt r')+phang(-LE,-LE,e+LE,e+LE,'via')
    +'<polygon class="nen" points="'+ds([[0,0],[10,0],[10,10],[0,10]])+'"/>'+tt[0]+'<g class="canh pv'+(pv||0)+'">'+r[0]+'</g>'+tt[1]+(bien&&!coBien?bienMa(bien):'')+'</g>', r[1]]; }
if(MUON){ window.ITCC_VE={lo:loRoi,P:P,da:da,phang:phang,f1:f1,PP:PP,G:G,LE:LE,NANG:NANG,Z:Z,BAC:BAC}; return; }

/* ---------- số % và màu nền theo khung ---------- */
function mauKhu(v,ng){ if(Math.abs(v)<.05) return 'var(--tp-dat)'; var t=Math.min(1,Math.abs(v)/ng); return 'color-mix(in srgb,var(--bn-o-'+(v>0?'tang':'giam')+') '+Math.round(6+24*t)+'%,var(--tp-dat))'; }
var ve=document.getElementById('tp-ve'), hud=document.getElementById('tp-hud'), RONG=matchMedia('(min-width:900px)');
/* Nhãn tự giãn theo nội dung: huy hiệu, tên, khoảng cách cố định 7, số % */
/* chữ nhãn 9 đơn vị bản vẽ: 12 px khi bản đồ rộng 1.240 px; bản đồ hẹp thì phóng nhãn để chữ không dưới 10 px */
function canNhan(){ var sc=ve.clientWidth/KB[2]; if(sc) ve.style.setProperty('--k',(Math.min(12,Math.max(10,12*sc/.9))/(9*sc)).toFixed(3));   /* chữ nhãn 12 px trên màn hình, khung nhỏ thì xuống dần tới 10 px */ /* đo hết rồi mới ghi: đo và ghi xen kẽ thì mỗi nhãn bắt trình duyệt dàn lại chữ một lần */
  var ds=[]; [].forEach.call(document.querySelectorAll('#tp .nhan .nk'),function(g){ var tn=g.querySelector(".tnh"), pt=g.querySelector('.pt'); if(!tn||!tn.getComputedTextLength) return;
    var a=tn.getComputedTextLength(), b=pt.getComputedTextLength(); if(a&&b) ds.push([g,tn,pt,a,b]); });
  ds.forEach(function(o){ var g=o[0], tn=o[1], pt=o[2], w=14.6+o[3]+5+o[4]+6, x=-w/2, r=g.querySelector('rect');
    r.setAttribute('x',x.toFixed(1)); r.setAttribute('width',w.toFixed(1)); g.querySelector('g').setAttribute('transform','translate('+(x+7.6).toFixed(1)+' 0)');
    tn.setAttribute('x',(x+14.6).toFixed(1)); pt.setAttribute('x',(x+w-6).toFixed(1)); }); }
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(canNhan);
function to(){
  var K=KHUNG[st.k], tang=DS.filter(function(d){ return d.p[st.k]>0; }).length, x=DS.slice().sort(function(a,b){ return b.p[st.k]-a.p[st.k]; });
  [].forEach.call(ve.querySelectorAll('a[data-i]'),function(a){ var d=DS[a.getAttribute('data-i')]; 
    var e=a.querySelector('em'); if(e){ e.textContent=dau(d.p[st.k],1)+'%'; e.className=d.p[st.k]>0?'len':d.p[st.k]<0?'xuong':''; } });
  [].forEach.call(document.querySelectorAll('#tp text.pt'),function(t){ var v=DS[+t.getAttribute('data-n')].p[st.k]; t.textContent=dau(v,1)+'%'; t.style.fill=v>0?'var(--tang)':v<0?'var(--giam)':''; }); canNhan();
  var giam=DS.filter(function(d){ return d.p[st.k]<0; }).length;
  document.getElementById('tp-phu').innerHTML=(THU>=0?'<b class="xuong">Đang xem thử cảnh bậc '+BAC[THU][0]+', không phải trạng thái thật.</b> ':'')+K[1]+': <b class="len">'+tang+' tăng</b>, <b class="xuong">'+giam+' giảm</b>';
  theSo();
}
/* ---------- bảng thuộc tính ---------- */
function tt(ten,v,tran,chu){ var w=Math.min(1,Math.abs(v)/tran)*50; return '<div class="tt"><span>'+ten+'</span><i class="tt-r g"><i class="'+(v>0?'len':v<0?'xuong':'')+'" style="width:'+f1(w)+'%;'+(v>=0?'left:50%':'right:50%')+'"></i></i><b>'+chu+'</b></div>'; }
function tt1(ten,t,chu){ return '<div class="tt"><span>'+ten+'</span><i class="tt-r"><i style="left:0;width:'+f1(Math.min(1,t)*100)+'%"></i></i><b>'+chu+'</b></div>'; }
function diemThanh(s){ var h='<div class="diem" role="img" aria-label="Điểm sức khỏe '+dau(s,0)+' trên thang −7 đến +7">'; for(var k=-7;k<=7;k++){ var b=k>=5?0:k>=2?1:k>=-1?2:k>=-4?3:4; h+='<i class="b'+b+(k===s?' o':'')+'"></i>'; } return h+'</div>'; }
function chuGiai(){ var n=[0,0,0,0,0]; DS.forEach(function(d,i){ n[bac(i)]++; });
  document.getElementById('tp-chu').innerHTML='<h3>5 bậc trạng thái (điểm −7 đến +7)</h3><ul>'+BAC.map(function(b,i){ return '<li>'+chip(i)+'<span>'+b[1]+' · <b>'+n[i]+'</b> '+(THI?'mã':'ngành')+'</span></li>'; }).join('')+'</ul><p class="tp-cochu">'+(THI?'Cờ trên nóc, lợi nhuận 4 quý so cùng kỳ: <i class="tp-co" style="--c:var(--bn-tot)"></i>tăng từ 20% <i class="tp-co" style="--c:var(--bn-1)"></i>tăng <i class="tp-co" style="--c:var(--bn-4)"></i>giảm <i class="tp-co" style="--c:var(--bn-xau)"></i>giảm từ 20% hoặc lỗ':'Cờ trên nóc, pha lợi nhuận: <i class="tp-co" style="--c:var(--bn-tot)"></i>Thịnh vượng <i class="tp-co" style="--c:var(--bn-1)"></i>Phục hồi <i class="tp-co" style="--c:var(--bn-4)"></i>Hạ nhiệt <i class="tp-co" style="--c:var(--bn-xau)"></i>Khó khăn')+'</p>'; return n; }
function chuLn(v){ return v===null||v===undefined?'—':Math.abs(v)>=100&&v<0?'lỗ':pt(v); }
function theSo(){
  chuGiai(); var d=DS[st.chon]; hud.classList.toggle('trong',!d);
  if(!d){ hud.innerHTML=''; return; }
  var i=st.chon,b=bac(i),x=d.x,ep=st.ep[i]!==undefined,c=x.ct,tk5=d.nn5/(d.gt*5)*100;
  hud.innerHTML='<div class="hud-a"><div class="hud-dau"><h3>'+d.ten+'</h3><span class="chip b'+b+'">'+ic(b)+BAC[b][0]+'</span></div>'+diemThanh(x.s)
    +'<p class="hud-ly">1W '+dau(c[0],0)+' · 1M '+dau(c[1],0)+' · 3M '+dau(c[2],0)+' · '+(THI?'LN':'Pha')+' '+dau(c[3],0)+' = <b>'+dau(x.s,0)+' điểm</b></p>'
    +(ep?'<p class="hud-ep">Đang xem thử bậc '+BAC[b][0]+'; bậc thật: '+BAC[x.b][0]+'.</p>':'')+'</div>'
    +'<div class="hud-c">'+d.p.map(function(v,j){ return tt('Giá '+KN[j],v,KHUNG[j][2],pt(v)); }).join('')
    +(THI?(d.lv===null||d.lv===undefined?'':tt('LN 4 quý',d.lv,60,chuLn(d.lv)))+tt1('Vốn hóa',d.vh/VMAX,vh(d.vh)):tt('Lãi cốt lõi',d.lv,60,pt(d.lv))
    +'<div class="tt"><span>Pha</span><i class="pha4">'+THU_PHA.map(function(k){ return '<i class="'+(k===d.pha?'o':'')+'" style="--c:'+PHA[k][1]+'"></i>'; }).join('')+'</i><b>'+PHA[d.pha][0]+'</b></div>')
    +tt1('GD so BQ20',d.tk/200,d.tk+'%')+tt('Ngoại 5 phiên',tk5,15,'<span class="'+(d.nn5>0?'len':'xuong')+'">'+dau(d.nn5,0)+' tỷ</span>')+'</div>'
    +'<div class="hud-d">'+(THI?'':'<p class="hud-ma">'+d.ma.map(function(m){ return '<span><b>'+m[0]+'</b> '+pt(m[1])+'</span>'; }).join('')+'</p>')+'<a class="hud-mo" href="'+WEB+d.trang+NEO+'">'+(THI?'Mở trang mã →':'Mở trang ngành →')+'</a></div>';
}
function chon(i){ if(st.chon===i) return; st.chon=i;
  [].forEach.call(ve.querySelectorAll('a[data-i]'),function(a){ a.classList.toggle('chon',+a.getAttribute('data-i')===i); });
  [].forEach.call(ve.querySelectorAll('.nhan'),function(g){ g.classList.toggle('chon',+g.getAttribute('data-n')===i); });
  theSo(); datHud(); }

/* ---------- dựng, đổi kiểu theo bề rộng ---------- */
var T_VE=0, THU=-1;
/* ở chế độ bản đồ khối tràn gần hết bề ngang phần nội dung (thẻ <main>), chừa lề 6 px; mở ngăn thanh bên thì <main> hẹp lại và khối co theo */
function traiRong(kieu){ goc.style.marginLeft=goc.style.width=''; if(kieu!=='pho') return; var m=goc.closest('main')||goc.parentNode, a=m.getBoundingClientRect(), b=goc.getBoundingClientRect();
  goc.style.marginLeft=f1(a.left+6-b.left)+'px'; goc.style.width=f1(m.clientWidth-12)+'px'; }
/* tấm chỉ số nổi: mặc định góc trên phải; nếu đè lên khu đang chọn thì xuống góc dưới phải, vẫn đè thì sang góc dưới trái */
function datHud(){ hud.classList.remove('duoi','trai'); if(!goc.classList.contains('rong')||st.chon<0) return; var a=ve.querySelector('a[data-i="'+st.chon+'"]'); if(!a) return; var r=a.getBoundingClientRect();
  function de(){ var h=hud.getBoundingClientRect(); return !(r.right<h.left+4||r.left>h.right-4||r.bottom<h.top+4||r.top>h.bottom-4); }
  if(de()){ hud.classList.add('duoi'); if(de()) hud.classList.add('trai'); } }
/* hộp vẽ gốc [x, y, rộng, cao]: thành phố cố định; thị trấn tính theo các lô (đảo ở giữa, chừa 130 đơn vị phía trên cho công trình cao), rộng tối thiểu 760 và giữ tỉ lệ ngang ≥ 2:1 */
function hopVe(){ if(!THI) return [-606,34,1212,600]; var M=G+2.2, x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  DS.forEach(function(d){ var u=d.o[0]*PP,v=d.o[1]*PP,a=P(u-M,v+10+M),b=P(u+10+M,v-M),c=P(u-M,v-M),e=P(u+10+M,v+10+M,-1.5); x0=Math.min(x0,a[0]); x1=Math.max(x1,b[0]); y0=Math.min(y0,c[1]); y1=Math.max(y1,e[1]); });
  var h=Math.min(600,Math.ceil(y1+16-(y0-130))), w=Math.ceil(Math.max(x1-x0+24,760,h*2.02)/4)*4; return [f1((x0+x1)/2-w/2),Math.round(y1+16-h),w,h]; }
function dung(lai){
  var mn=goc.closest('main'), kieu=RONG.matches&&(!mn||mn.clientWidth-16>=640)?'pho':'ds'; goc.classList.toggle('ds',kieu==='ds'); traiRong(kieu);   /* cửa sổ rộng nhưng phần nội dung còn dưới 640 px (ngăn thanh bên mở) thì về dạng danh sách */ var rong=goc.clientWidth>=1100;
  /* khung vẽ cắt sát đảo (1.212 × 600). Khối rộng hơn mức chiều cao cửa sổ cho phép thì nới khung theo chiều ngang, đảo vẫn ở giữa, để bản đồ không cao quá một màn hình */
  var HOP=hopVe(), wb=ve.clientWidth||goc.clientWidth||1212, tl=Math.min(wb/HOP[2],Math.max(420,innerHeight-24)/HOP[3],THI?1.75:9),   /* thị trấn ít mã: lô không to quá 1,75 px mỗi đơn vị, phần thừa là biển */ W=kieu==='pho'&&tl<wb/HOP[2]?Math.ceil(wb/tl/20)*20:HOP[2];
  if(kieu!==st.kieu||rong!==st.rong||W!==st.W||lai){ var t=performance.now(),c=st.chon; st.kieu=kieu; st.rong=rong; st.W=W; goc.classList.toggle('rong',rong&&kieu==='pho'); KB=[f1(HOP[0]+HOP[2]/2-W/2),HOP[1],W,HOP[3]];
    ve.innerHTML=kieu==='pho'?vePho():veDs(); ve.style.aspectRatio=kieu==='pho'?KB[2]+'/'+KB[3]:'auto'; hud.style.display=kieu==='pho'?'':'none'; if(kieu==='pho'){ var gc=mtGhiChu(); if(gc[0]){ var o=document.createElement('p'); o.className='tp-mt'; o.textContent=gc[0]; if(gc[1]) o.title=gc[1]; ve.appendChild(o); } } else goc.removeAttribute('data-mt'); st.chon=-1; to(); ve.getBoundingClientRect(); T_VE=performance.now()-t; if(lai&&c>=0&&kieu==='pho') chon(c); }
  soDo();
}
ve.addEventListener('pointerover',function(e){ if(e.pointerType==='touch') return; var a=e.target.closest('a[data-i]'); if(a&&st.kieu==='pho') chon(+a.getAttribute('data-i')); });
ve.addEventListener('focusin',function(e){ var a=e.target.closest('a[data-i]'); if(a&&st.kieu==='pho') chon(+a.getAttribute('data-i')); });
var cham=false;
ve.addEventListener('pointerdown',function(e){ cham=e.pointerType==='touch'; });
ve.addEventListener('click',function(e){ var a=e.target.closest('a[data-i]'); if(!a||!cham||st.kieu!=='pho') return; var i=+a.getAttribute('data-i'); if(st.chon!==i){ e.preventDefault(); chon(i); } });
[].forEach.call(goc.querySelectorAll('.tp-khung .tp-nut'),function(b){ b.addEventListener('click',function(){ st.k=+b.getAttribute('data-k'); [].forEach.call(b.parentNode.querySelectorAll('.tp-nut'),function(x){ x.setAttribute('aria-pressed',x===b); }); to(); }); });
function bang(){ if(THI){ document.getElementById('tp-bang').innerHTML='<thead><tr><th>Mã</th><th>Bậc trạng thái</th><th>Điểm</th><th>1 phiên</th><th>1 tuần</th><th>1 tháng</th><th>3 tháng</th><th>Lợi nhuận 4 quý so cùng kỳ</th><th>Vốn hóa</th><th>So bình quân 20 phiên</th><th>Khối ngoại 5 phiên</th></tr></thead><tbody>'
  +DS.map(function(d){ return '<tr><td><a href="'+WEB+d.trang+'">'+d.ten+'</a></td><td>'+BAC[d.x.b][0]+'</td><td>'+dau(d.x.s,0)+'</td>'+d.p.map(function(v){ return '<td>'+pt(v)+'</td>'; }).join('')+'<td>'+chuLn(d.lv)+'</td><td>'+vh(d.vh)+'</td><td>'+d.tk+'%</td><td>'+dau(d.nn5,0)+' tỷ</td></tr>'; }).join('')+'</tbody>'; return; }
  document.getElementById('tp-bang').innerHTML='<thead><tr><th>Ngành</th><th>Bậc trạng thái</th><th>Điểm</th><th>1 phiên</th><th>1 tuần</th><th>1 tháng</th><th>3 tháng</th><th>Pha chu kỳ</th><th>Lãi cốt lõi 4 quý</th><th>Vốn hóa</th><th>So bình quân 20 phiên</th></tr></thead><tbody>'
  +DS.map(function(d){ return '<tr><td><a href="'+WEB+d.trang+NEO+'">'+d.ten+'</a></td><td>'+BAC[d.x.b][0]+'</td><td>'+dau(d.x.s,0)+'</td>'+d.p.map(function(v){ return '<td>'+pt(v)+'</td>'; }).join('')+'<td>'+PHA[d.pha][0]+'</td><td>'+pt(d.lv)+'</td><td>'+vh(d.vh)+'</td><td>'+d.tk+'%</td></tr>'; }).join('')+'</tbody>'; }
bang();
var hd=goc.querySelector('.tp-hd'); if(hd){ hd.addEventListener('toggle',function(){ var n=hd.querySelector('.tp-hd-n'); if(hd.open&&n){ n.style.maxHeight=''; n.style.maxHeight=Math.max(120,goc.getBoundingClientRect().bottom-n.getBoundingClientRect().top-8)+'px'; } }); document.addEventListener('click',function(e){ if(hd.open&&!hd.contains(e.target)) hd.open=false; }); hd.addEventListener('keydown',function(e){ if(e.key==='Escape'){ hd.open=false; hd.querySelector('summary').focus(); } }); }
if('IntersectionObserver' in window) new IntersectionObserver(function(e){ goc.classList.toggle('ngu',!e[0].isIntersecting); }).observe(ve);
document.addEventListener('visibilitychange',function(){ if(document.hidden) goc.classList.add('ngu'); });
var hen; function doiCo(){ clearTimeout(hen); hen=setTimeout(function(){ dung(); canNhan(); },120); } addEventListener('resize',doiCo); if(window.ResizeObserver){ var ro=new ResizeObserver(doiCo); ro.observe(goc); if(goc.closest('main')) ro.observe(goc.closest('main')); }
/* ?pho=0..4: xem thử cảnh của một bậc cho cả thành phố (bảng thuộc tính ghi rõ bậc thật) */
var m=/[?&]pho=([0-4])\b/.exec(location.search); if(m){ THU=+m[1]; DS.forEach(function(d,k){ st.ep[k]=THU; }); }
function soDo(){ window.ITCC_PHO={kieu:st.kieu,phan_tu:ve.querySelectorAll('svg *').length,ve_ms:+T_VE.toFixed(1)}; }
dung();
/* ---------- số hằng ngày: assets/data/nganh-pho.json (máy nhà đẩy mỗi tối) mới hơn số lúc dựng trang thì gộp lại theo nhóm rồi vẽ lại ----------
   File: {ngay:'yyyy-mm-dd', ma:{MÃ:[% 1 phiên, 5, 21, 63 phiên, vốn hóa, GTGD phiên, GTGD bình quân 20 phiên, khối ngoại 5 phiên]}}.
   Gộp như lúc dựng (nganh_pho.so_pho): % ngành = tổng vốn hóa hôm nay chia tổng vốn hóa quy về mốc, trên các mã d.nhom có số ở mốc đó. */
function gopNgay(F){
  if(!F||!F.ngay||!F.ma||F.ngay<SO.iso) return false;
  var mtCu=JSON.stringify(MT); MT=F.mt&&typeof F.mt==='object'?F.mt:null;
  if(F.ngay===SO.iso){ if(JSON.stringify(MT)!==mtCu) dung(1); return false; }
  var doi=0;
  DS.forEach(function(d){ var T=(d.nhom||[]).filter(function(m){ return F.ma[m]&&F.ma[m][4]>0; }); if(!T.length) return;
    var p=[0,1,2,3].map(function(k){ var a=0,b=0; T.forEach(function(m){ var r=F.ma[m]; if(r[k]===null||r[k]===undefined||r[k]<=-100) return; a+=r[4]; b+=r[4]/(1+r[k]/100); }); return b?Math.round((a/b-1)*1e4)/100:d.p[k]; });
    var tong=function(i){ return T.reduce(function(t,m){ return t+(F.ma[m][i]||0); },0); }, gt=tong(5), g20=tong(6);
    d.p=p; d.vh=Math.round(tong(4)); d.gt=Math.round(gt*10)/10; d.tk=g20?Math.round(gt/g20*100):100; d.nn5=Math.round(tong(7)*10)/10;
    d.ma=T.slice().sort(function(x,y){ return F.ma[y][4]-F.ma[x][4]; }).slice(0,3).map(function(m){ return [m,F.ma[m][0]||0]; }); d.x=xepBac(d); doi++; });
  if(!doi) return false;
  SO.iso=F.ngay; datNgay(F.ngay.slice(8,10)+'/'+F.ngay.slice(5,7)+'/'+F.ngay.slice(0,4)); datVmax();
  var e=document.getElementById('tp-ngay'); if(e) e.textContent=NGAY;
  bang(); dung(1); return true;
}
window.ITCC_PHO_GOP=gopNgay;
if(window.fetch) fetch('assets/data/nganh-pho.json?t='+Math.floor(Date.now()/6e5)).then(function(r){ return r.ok?r.json():null; }).then(gopNgay).catch(function(){});
})();
