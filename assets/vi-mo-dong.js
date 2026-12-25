/* Khối Dòng sự kiện trên vi-mo.html (dac-ta/vi-mo-dong-su-kien.md). Tranh tĩnh ở assets/su-kien/*.webp, sự kiện ở assets/data/dong-su-kien.json,
   lịch công bố sắp tới lấy của assets/data/vi-mo.json (window.ITCC_VM.tai, cập nhật hằng ngày). */
(function(){
'use strict';
var than=document.getElementById('vm-lich-than'), thanh=document.getElementById('vmt-nam'), VM=window.ITCC_VM; if(!than||!thanh||!VM) return;
var goc=document.getElementById('vm-lich'), TEN={tot:'Tốt',xau:'Xấu',trung:'Trung tính'}, DAU={tot:'▲',xau:'▼',trung:'●'}, NHOM=3, D, SK=[], GIA=null, LICH_NGUON='', nam=0, cot=0, mo=null;
function esc(t){ return String(t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }).replace(/(\d)–(\d)/g,'$1\u2060–\u2060$2'); }
function anh(h,chu){ return '<img class="vmt-anh" src="assets/su-kien/'+h+'.webp?v='+D.v+'" width="440" height="440" alt="" loading="lazy" decoding="async">'+(chu?'<b class="vmt-bien">'+esc(chu)+'</b>':''); }
function hai(n){ return (n<10?'0':'')+n; }
var nay=(function(){ var d=new Date(Date.now()+7*36e5); return d.getUTCFullYear()+'-'+hai(d.getUTCMonth()+1)+'-'+hai(d.getUTCDate()); })(), NAY=+nay.slice(0,4);   /* ngày Việt Nam */
function dm(s,day){ var p=s.split('-'); return p[2]+'/'+p[1]+(day?'/'+p[0]:''); }
function so(v,n){ return Math.abs(v).toFixed(n).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.'); }
function pt(v,n){ v=+v.toFixed(n); return '<b class="'+(v>0?'len':v<0?'xuong':'')+'">'+(v>0?'+':v<0?'−':'')+so(v,n)+'%</b>'; }
function nhanNgay(s){ return s.nhan||((s.dk?'Dự kiến ':'')+dm(s.ngay)+(s.den?' – '+dm(s.den):'')); }
function cach(a,b){ return (Date.parse(b)-Date.parse(a))/864e5; }

/* phản ứng VN-Index: cùng cách tính với build/vi_mo_dong.py; bỏ khi cửa sổ chạm phiên thiếu số */
function phanUng(s){ if(s.r) return s.r; if(!GIA||s.ngay>nay) return null; var i=0,n=GIA.length,th=D.phien_thieu||[],tu=s.pu||s.ngay; while(i<n&&GIA[i][0]<tu) i++; if(!i||i>=n||cach(tu,GIA[i][0])>12) return null;
  var g=GIA[i-1][4]; function f(k){ return k<n&&!th.some(function(x){ return x>GIA[i-1][0]&&x<GIA[k][0]; })?(GIA[k][4]/g-1)*100:null; } var a=f(i),b=f(i+19); return a===null&&b===null?null:[a,b]; }

/* gộp lịch công bố hằng ngày vào danh sách; mốc đã có trong dòng sự kiện (khóa "gop") thì chỉ lấy thêm giờ và kết quả */
function gopLich(ds){ ds.forEach(function(x){ if((D.bo_lich||[]).some(function(b){ return x.t.indexOf(b)>=0; })) return; var p=x.ngay.split('/'), iso=p[2]+'-'+p[1]+'-'+p[0], nhan=x.nhan.replace(/^(\d\d\/\d\d)\/\d{4}/,'$1');
    var co=SK.filter(function(s){ return s.gop&&s.ngay===iso&&x.t.indexOf(s.gop)>=0; })[0];
    if(co){ co.nhan=nhan; if(x.kq&&co.cho){ co.mo='Kết quả: '+x.kq; if(x.link) co.link=x.link; } return; }
    SK.push({ngay:iso,nhan:nhan,t:x.t,mo:x.kq?'Kết quả: '+x.kq:'',td:'trung',lich:1,link:x.link||''}); });
  SK.sort(function(a,b){ return a.ngay<b.ngay?-1:a.ngay>b.ngay?1:(b.hinh?1:0)-(a.hinh?1:0); }); SK.forEach(function(s,i){ s.i=i; }); }
function cua(y){ return SK.filter(function(s){ return +s.ngay.slice(0,4)===y; }); }
function doiNam(y){ if(GIA&&y===NAY&&D.chot[y-1]) return [(GIA[GIA.length-1][4]/D.chot[y-1]-1)*100,'từ đầu năm']; return D.nam[y]!==undefined?[D.nam[y],'cả năm']:null; }

/* ---------- các chặng trên đường ---------- */
function chang(y){ var ds=cua(y), ra=[{k:'dau',y:y}], nho=[], daNay=y!==NAY, gop=cot<4;
  function xa(){ if(!nho.length) return; if(gop){ var c=ra[ra.length-1]; if(c.k==='sk'||c.k==='nay'||c.k==='dau') c.them=(c.them||[]).concat(nho); } else for(var i=0,m=Math.ceil(nho.length/NHOM);i<m;i++) ra.push({k:'nho',ds:nho.slice(Math.round(i*nho.length/m),Math.round((i+1)*nho.length/m))}); nho=[]; }
  ds.forEach(function(s){ if(!daNay&&s.ngay>nay){ xa(); ra.push({k:'nay'}); daNay=true; } if(s.hinh){ xa(); ra.push({k:'sk',s:s}); } else nho.push(s); });
  xa(); if(!daNay) ra.push({k:'nay'}); if(D.nam_cuoi>y) ra.push({k:'sau',y:y+1}); return ra; }
function qua(c){ return c.k==='sk'?c.s.ngay<=nay:c.k==='nho'?c.ds[0].ngay<=nay:c.k==='nay'||c.k==='dau'?(c.y||NAY)<=NAY:c.k==='nam'?c.y<=NAY:c.k==='sau'&&c.y<=NAY; }
function nutThem(c,i){ return c.them?'<button type="button" class="vmt-them" data-them="'+i+'">+'+c.them.length+' mốc nhỏ</button>':''; }
function veO(c,i){ var s=c.s,d;
  if(c.k==='sk') return '<button type="button" class="vmt-hinh '+s.td+(s.dk?' dk':'')+'" data-i="'+s.i+'" aria-label="'+esc(nhanNgay(s)+', '+s.t+'. Tác động: '+TEN[s.td])+'">'+anh(s.hinh,s.chu)+'</button><i class="vmt-cham '+s.td+(s.dk?' dk':'')+'"></i><div class="vmt-chu"><time class="'+s.td+'">'+DAU[s.td]+' '+esc(nhanNgay(s))+'</time><span>'+esc(s.t)+'</span>'+nutThem(c,i)+'</div>';
  if(c.k==='nho') return '<ul class="vmt-nho">'+c.ds.map(function(x){ return '<li class="'+x.td+(x.nong?' nong':'')+'"><button type="button" data-i="'+x.i+'"><time>'+DAU[x.td]+' '+esc(nhanNgay(x))+'</time><span>'+esc(x.t)+'</span></button></li>'; }).join('')+'</ul><i class="vmt-cham nho"></i>';
  if(c.k==='nay'){ d=GIA&&GIA[GIA.length-1]; return '<div class="vmt-hinh nay">'+anh('homnay','HÔM NAY '+dm(nay))+'</div><i class="vmt-cham nay"></i><div class="vmt-chu"><time class="xau">Bạn đang ở đây</time><span>'+(d?'VN-Index '+so(d[4]/1000,2)+' điểm ('+dm(d[0])+')':dm(nay,1))+'</span>'+nutThem(c,i)+'</div>'; }
  if(c.k==='dau'){ d=doiNam(c.y); var e=cua(c.y), t=e.filter(function(x){ return x.td==='tot'; }).length, u=e.filter(function(x){ return x.td==='xau'; }).length;
    return '<div class="vmt-tron"><strong>'+c.y+'</strong>'+(d?'<span>VN-Index '+pt(d[0],1)+'</span><small>'+d[1]+'</small>':'<small>lịch dự kiến</small>')+'</div><i class="vmt-cham nho"></i><div class="vmt-chu"><span class="vmt-dem"><b class="len">▲ '+t+' tốt</b> · <b class="xuong">▼ '+u+' xấu</b></span>'+nutThem(c,i)+'</div>'; }
  if(c.k==='sau') return '<button type="button" class="vmt-tron sau" data-nam="'+c.y+'"><small>Xem tiếp</small><strong>'+c.y+' →</strong></button><i class="vmt-cham nho"></i>';
  s=c.s; d=doiNam(c.y);   /* toàn cảnh 10 năm */
  return '<button type="button" class="vmt-hinh '+s.td+'" data-nam="'+c.y+'" aria-label="Xem năm '+c.y+', nổi bật: '+esc(s.t)+'">'+anh(s.hinh,s.chu)+'</button><i class="vmt-cham '+(c.y===NAY?'nay':s.td)+'"></i><div class="vmt-chu"><strong>'+c.y+(c.y===NAY?' <em>đang ở đây</em>':'')+'</strong><time>'+(d?'VN-Index '+pt(d[0],1)+(c.y===NAY?' từ đầu năm':''):'Lịch dự kiến')+'</time><span>'+esc(s.t)+'</span></div>'; }

/* ---------- vẽ ---------- */
var CS=[];
function veLai(){ dong(); var w=than.clientWidth; cot=w<200?1:w<560?2:w<760?3:Math.min(6,Math.floor(w/190));
  CS=nam?chang(nam):D.moc_nam.map(function(m){ return {k:'nam',y:m[0],s:SK.filter(function(s){ return s.ngay===m[1]&&s.hinh; })[0]}; }).filter(function(c){ return c.s; });
  var ds=nam?cua(nam):[], h='<div class="vmt-san" style="--cot:'+cot+'"><svg class="vmt-duong" aria-hidden="true"></svg><ol>'+CS.map(function(c,i){ var r=Math.floor(i/cot), k=i%cot; return '<li class="vmt-o k-'+c.k+(qua(c)?' qua':'')+'" style="grid-row:'+(r*3+1)+'/span 3;grid-column:'+(r%2?cot-k:k+1)+'">'+veO(c,i)+'</li>'; }).join('')+'</ol><div class="vmt-the" id="vmt-the" role="dialog" aria-label="Chi tiết sự kiện" hidden></div></div>';
  h+='<p class="vmt-giai"><span class="tot"><i></i>▲ tốt với thị trường Việt Nam</span><span class="xau"><i></i>▼ xấu</span><span class="trung"><i></i>● trung tính hoặc chưa rõ</span><span class="dk"><i></i>ngày dự kiến</span><span>Bấm vào hình hoặc tên để xem chi tiết và nguồn.</span></p>';
  if(nam) h+='<details class="vmt-ds"><summary>Danh sách đầy đủ năm '+nam+' ('+ds.length+' sự kiện)</summary><div class="vmt-dsc">'+ds.map(function(s){ return '<div class="vmt-dong '+s.td+'"><time>'+esc(nhanNgay(s))+'</time><div><b>'+esc(s.t)+'</b>'+(s.mo?'<p>'+esc(s.mo)+'</p>':'')+nguon(s)+'</div></div>'; }).join('')+'</div>'+(LICH_NGUON?'<p class="src">Nguồn lịch công bố: '+esc(LICH_NGUON)+'</p>':'')+'</details>';
  than.innerHTML=h; duong();
  thanh.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed',+b.dataset.nam===nam); }); }
function nguon(s){ return s.link?'<a href="'+esc(s.link)+'" target="_blank" rel="noopener">'+esc(s.nguon||'Nguồn')+' ↗</a>':''; }
/* đường uốn khúc đi qua các chấm: phần đã qua nét liền, phần sắp tới nét đứt */
function duong(){ var san=than.querySelector('.vmt-san'), g=san.getBoundingClientRect(), R=16, q=[].map.call(san.querySelectorAll('.vmt-cham'),function(e){ var r=e.getBoundingClientRect(); return [r.left-g.left+r.width/2,r.top-g.top+r.height/2]; }), a='',b='';
  for(var i=1;i<q.length;i++){ var p=q[i-1],n=q[i],d='M'+p[0]+' '+p[1]; if(Math.floor(i/cot)===Math.floor((i-1)/cot)) d+='H'+n[0]; else { var ph=Math.floor((i-1)/cot)%2===0, x=ph?g.width-2:2, k=ph?1:-1; d+='H'+(x-k*R)+'Q'+x+' '+p[1]+' '+x+' '+(p[1]+R)+'V'+(n[1]-R)+'Q'+x+' '+n[1]+' '+(x-k*R)+' '+n[1]+'H'+n[0]; }
    if(qua(CS[i])) a+=d; else b+=d; }
  san.querySelector('.vmt-duong').innerHTML='<path class="toi" d="'+b+'"/><path d="'+a+'"/>'; }

/* ---------- thẻ chi tiết ---------- */
function dong(tra){ var t=document.getElementById('vmt-the'); if(t) t.hidden=true; if(mo){ mo.setAttribute('aria-expanded','false'); if(tra) mo.focus(); } mo=null; }
function moThe(nut,html){ var cu=mo===nut; dong(); if(cu) return; var t=document.getElementById('vmt-the'), san=t.parentNode, g=san.getBoundingClientRect(), r=nut.getBoundingClientRect(); mo=nut; nut.setAttribute('aria-expanded','true');
  t.innerHTML='<button type="button" class="vmt-x" aria-label="Đóng">×</button>'+html; t.hidden=false; var w=t.offsetWidth, h=t.offsetHeight, y=r.bottom-g.top+6; if(r.bottom+h+12>innerHeight&&r.top-h-8>60) y=r.top-g.top-h-6;
  t.style.left=Math.max(0,Math.min(g.width-w,r.left-g.left+r.width/2-w/2))+'px'; t.style.top=y+'px'; t.querySelector('.vmt-x').focus({preventScroll:true}); }
function theSk(s){ var r=phanUng(s); return '<p class="vmt-tag '+s.td+'">'+DAU[s.td]+' '+TEN[s.td]+' <span>'+(s.nhan&&!/^\d/.test(s.nhan)?esc(s.nhan):(s.dk?'dự kiến ':'')+(s.nhan?esc(s.nhan.replace(/^(\d\d\/\d\d)/,'$1/'+s.ngay.slice(0,4))):dm(s.ngay,1)+(s.den?' – '+dm(s.den,1):'')))+'</span></p>'+(s.hinh?'<div class="vmt-to">'+anh(s.hinh)+'</div>':'')+'<h3>'+esc(s.t)+'</h3>'+(s.mo?'<p>'+esc(s.mo)+'</p>':s.ngay>nay?'<p>Chưa diễn ra.</p>':'')
  +(r&&!s.lich?'<dl><div><dt>VN-Index phiên đầu tiên</dt><dd>'+(r[0]===null?'thiếu số':pt(r[0],1))+'</dd></div><div><dt>sau 20 phiên</dt><dd>'+(r[1]===null||r[1]===undefined?'chưa có số':pt(r[1],1))+'</dd></div></dl><p class="vmt-luu">So với giá đóng cửa ngay trước sự kiện. Thị trường còn chịu nhiều yếu tố khác.</p>':'')+nguon(s); }
than.addEventListener('click',function(e){ var n=e.target.closest('[data-nam]'), b=e.target.closest('[data-i]'), t=e.target.closest('[data-them]'), o=e.target.closest('.vmt-o');
  if(e.target.closest('.vmt-x')) return dong(true); if(n) return doi(+n.dataset.nam,true); if(e.target.closest('a,summary,.vmt-the')&&!b) return;
  if(!b&&!t&&o&&o.classList.contains('k-sk')&&e.target.closest('.vmt-chu')) b=o.querySelector('[data-i]');
  if(!b&&!t&&o&&o.classList.contains('k-nam')) return doi(CS[[].indexOf.call(o.parentNode.children,o)].y,true);
  if(b) moThe(b,theSk(SK[+b.dataset.i])); else if(t) moThe(t,CS[+t.dataset.them].them.map(function(s){ return '<div class="vmt-dong '+s.td+'"><time>'+esc(nhanNgay(s))+'</time><div><b>'+esc(s.t)+'</b>'+(s.mo?'<p>'+esc(s.mo)+'</p>':'')+nguon(s)+'</div></div>'; }).join('')); });
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&mo) dong(true); });
document.addEventListener('click',function(e){ if(mo&&!goc.contains(e.target)) dong(); });
function doi(y,cuon){ nam=y; veLai(); var b=thanh.querySelector('[data-nam="'+y+'"]'); if(cuon&&b) b.focus({preventScroll:true}); if(b) thanh.scrollLeft=b.offsetLeft-thanh.clientWidth/2+b.offsetWidth/2; if(cuon&&goc.getBoundingClientRect().top<0) goc.scrollIntoView({block:'start'}); }
thanh.addEventListener('click',function(e){ var b=e.target.closest('button'); if(b) doi(+b.dataset.nam); });

function tai(u){ return fetch(u,{cache:'no-cache'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }); }
Promise.all([tai('assets/data/dong-su-kien.json'),VM.tai.catch(function(){ return {su_kien:[]}; }),tai('assets/data/vnindex.json').catch(function(){ return null; })]).then(function(k){
  D=k[0]; SK=D.su_kien; GIA=k[2]&&k[2].bars; LICH_NGUON=k[1].nguon_lich||''; gopLich(k[1].su_kien||[]);
  var ds=D.moc_nam.map(function(m){ return m[0]; }); D.nam_cuoi=ds[ds.length-1];
  thanh.innerHTML='<button type="button" data-nam="0">10 năm</button>'+ds.map(function(y){ return '<button type="button" data-nam="'+y+'">'+y+'</button>'; }).join('');
  doi(Math.min(NAY,D.nam_cuoi)); var W=than.clientWidth,hen; new ResizeObserver(function(){ clearTimeout(hen); hen=setTimeout(function(){ if(Math.abs(than.clientWidth-W)>1){ W=than.clientWidth; veLai(); } },120); }).observe(than);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(duong);
}).catch(function(){ than.innerHTML='<p class="src" style="margin: 0">Chưa tải được sự kiện, thử tải lại trang.</p>'; });
})();
