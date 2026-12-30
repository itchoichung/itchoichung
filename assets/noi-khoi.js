(function(){
'use strict';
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
/* Hình khối nhỏ trong menu trang chủ (dac-ta/noi-khoi-trang-chu.md). build/noi_khoi.py ghép phần hàm chiếu, dựng khối của nganh_pho.js vào trước file này.
   H: khóa là tên trang không đuôi. Hình chỉ để trang trí nên aria-hidden. */
var CO3=function(m,h){return h.map(function(x,i){return hop(i*1.5,0,1.1,1.1,x,m[i%m.length])}).join('')};
var nen1=function(u,v,z,h,m){return hop(u+.45,v+.45,.2,.2,.7,'dn',z-.7)+hop(u,v,1.1,1.1,h,m,z)+hop(u+.45,v+.45,.2,.2,.7,'dn',z+h)};
var H={
'co-phieu':CO3(['x','x','d'],[1.2,2.2,3.4]),
'loc-co-phieu':tru(0,0,.45,1.3,'k')+tru(0,0,1,.7,'x',1.3)+tru(0,0,1.7,.7,'v',2),
'so-sanh':hop(0,0,1.4,1.4,3.6,'x')+cs2(0,0,1.4,1.4,.3,3,2,3)+hop(2,0,1.4,1.4,2.2,'d')+cs2(2,0,1.4,1.4,.3,1.7,2,2),
'vnindex':hop(0,0,5,1.8,.4,'b')+hop(.4,.4,.8,.8,.9,'xl',.4)+hop(1.5,.4,.8,.8,1.6,'xl',.4)+hop(2.6,.4,.8,.8,1.2,'d',.4)+hop(3.7,.4,.8,.8,2.8,'xl',.4),
'nganh':hop(0,0,1.5,1.5,3.4,'a')+cs2(0,0,1.5,1.5,.4,2.7,2,3)+hop(-.05,-.05,1.6,1.6,.25,'d',3.4)+hop(0,2,1.5,1.5,1.3,'k')+hop(2,0,1.5,1.5,1.9,'x')+hop(2,2,1.5,1.5,.8,'v'),
'vi-mo':hop(-.3,-.3,3.6,3.2,.35,'a')+hop(.2,.2,2.6,2.1,1.7,'k',.35)+[0,1,2,3].map(function(i){return tru(.3+i*.8,2.5,.17,1.7,'a',.35)}).join('')+mai(-.2,-.2,3.4,3,2.05,1.1,'d',1),
'su-kien':hop(0,0,3.2,.7,2.6,'a')+hop(0,0,3.2,.7,.7,'d',2.6)+[0,1,2].map(function(i){return mat('l',0,0,3.2,.7,0,[[.4+i*.9,1.5],[1+i*.9,1.5],[1+i*.9,2.1],[.4+i*.9,2.1]],'x l')+mat('l',0,0,3.2,.7,0,[[.4+i*.9,.5],[1+i*.9,.5],[1+i*.9,1.1],[.4+i*.9,1.1]],i===1?'d l':'x l')}).join(''),
'chien-luoc-2027':tru(0,0,1.8,.5,'d')+tru(0,0,1.25,.5,'a',.5)+tru(0,0,.7,.5,'d',1)+hop(-.08,-.08,.16,.16,2.4,'dn',1.5)+mat('l',0,0,.1,.1,3,[[.1,0],[1.5,.45],[.1,.9]],'v l'),
'kien-thuc':hop(0,0,3,2.2,.6,'x')+hop(.2,.1,2.8,2,.6,'v',.6)+hop(0,.2,2.7,1.9,.6,'d',1.2),
'video':hop(0,0,3.6,.6,2.6,'dn')+mat('l',0,0,3.6,.6,0,[[.3,.3],[3.3,.3],[3.3,2.3],[.3,2.3]],'d l')+mat('l',0,0,3.6,.6,0,[[1.4,.7],[2.5,1.3],[1.4,1.9]],'tr'),
'blog':hop(0,0,2.6,3,.25,'a')+hop(.5,.6,1.6,.2,.05,'b',.25)+hop(.5,1.2,1.6,.2,.05,'b',.25)+hop(1.8,1.7,.4,1.5,.4,'v',.3),
'tin-tuc':hop(0,0,3.2,2.6,.3,'a')+hop(.2,.2,3.2,2.6,.3,'a',.35)+hop(.5,.5,2.6,.5,.06,'d',.65)+hop(.5,1.4,1.1,1,.06,'k',.65)+hop(1.9,1.4,1.2,.25,.05,'b',.65)+hop(1.9,2,1.2,.25,.05,'b',.65),
'doan-nen':nen1(0,0,.8,1.4,'xl')+nen1(1.6,0,1.5,1.7,'xl')+nen1(3.2,0,1,1.3,'d'),
'cong-cu-tinh':hop(0,0,2.6,3.4,.6,'b')+hop(.3,.3,2,.7,.08,'k',.6)+[0,1,2].map(function(j){return [0,1,2].map(function(i){return hop(.3+i*.72,1.3+j*.65,.5,.42,.22,i===2?'v':'a',.6)}).join('')}).join(''),
'gioi-thieu':tru(0,0,.95,1.5,'x')+cau(0,0,.65,2.4,'v'),
'san-pham':hop(0,0,2.4,2.4,1.9,'nau')+hop(1,0,.4,2.4,.04,'v',1.9)+hop(1,2.4,.4,.02,1.9,'v'),
'chinh-sach-ctv':tru(0,0,.8,1.2,'x')+cau(0,0,.55,2,'v')+tru(2,.2,.8,1.2,'d')+cau(2,.2,.55,2,'v'),
/* mục chỉ admin thấy, auth.js chèn sau */
'phuong-phap':hop(0,0,3.4,2.6,.35,'k')+hop(.4,.4,.7,.7,1,'v',.35)+hop(1.6,.4,.7,.7,1.8,'x',.35)+hop(.4,1.5,2.4,.5,.4,'d',.35),
'tong-ket-phien':hop(0,0,2.6,3.2,.3,'a')+hop(.4,.4,1.8,.4,.06,'d',.3)+hop(.4,1.3,.4,.4,.7,'xl',.3)+hop(1.1,1.3,.4,.4,1.2,'xl',.3)+hop(1.8,1.3,.4,.4,.5,'d',.3)+hop(.4,2.4,1.8,.2,.05,'b',.3),
'slide-giao-tiep':hop(0,0,3.4,.4,2.2,'a',.6)+mat('l',0,0,3.4,.4,.6,[[.3,.4],[2.1,.4],[2.1,.8],[.3,.8]],'b l')+mat('l',0,0,3.4,.4,.6,[[.3,1.2],[3,1.2],[3,1.8],[.3,1.8]],'x l'),
'thanh-vien':tru(0,0,.8,1.2,'x')+cau(0,0,.55,2,'v')+tru(2,.2,.8,1.2,'k')+cau(2,.2,.55,2,'v')};
var NS='http://www.w3.org/2000/svg', nav=document.querySelector('nav.nav'); if(!nav) return;
/* khung menu đang ẩn thì getBBox không đo được: đo trên bản tạm ngoài khung */
function gan(){
  var ds=[].filter.call(nav.querySelectorAll('.nav-dd-menu a[href]'),function(a){ return !a.querySelector('.kh')&&H[a.getAttribute('href').replace(/\.html.*$/,'')]; }); if(!ds.length) return;
  var T=document.createElementNS(NS,'svg'); T.setAttribute('style','position:absolute;width:0;height:0;overflow:hidden'); document.body.appendChild(T);
  ds.forEach(function(a){ var s=document.createElementNS(NS,'svg'); s.setAttribute('class','kh'); s.setAttribute('aria-hidden','true'); s.innerHTML=T.innerHTML='<g>'+H[a.getAttribute('href').replace(/\.html.*$/,'')]+'</g>';
    var b=T.firstChild.getBBox(); s.setAttribute('viewBox',[b.x-1,b.y-1,b.width+2,b.height+2].join(' ')); a.insertBefore(s,a.firstChild); });
  T.remove();
}
gan(); new MutationObserver(gan).observe(nav,{childList:true,subtree:true});   /* mục do auth.js chèn sau khi tải */
})();
