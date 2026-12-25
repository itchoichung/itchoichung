// Ô tìm mã: gõ mã rồi Enter để mở trang mã (nếu đã có)
(function () {
  var PAGES = { VNINDEX: "vnindex.html", HPG: "hpg.html", VCB: "vcb.html", KDH: "kdh.html", VRE: "vre.html", NVL: "nvl.html", DXG: "dxg.html", NLG: "nlg.html", PDR: "pdr.html", DIG: "dig.html", MWG: "mwg.html", FPT: "fpt.html", FRT: "frt.html", GAS: "gas.html", KBC: "kbc.html", VNM: "vnm.html", VJC: "vjc.html", VHM: "vhm.html", VIC: "vic.html", HSG: "hsg.html", CTG: "ctg.html", TCB: "tcb.html", MBB: "mbb.html", ACB: "acb.html", SSI: "ssi.html", TCX: "tcx.html", VPX: "vpx.html", VCI: "vci.html", VND: "vnd.html", MBS: "mbs.html", BSI: "bsi.html", POW: "pow.html", GMD: "gmd.html", DGC: "dgc.html", DPM: "dpm.html", GVR: "gvr.html", DBC: "dbc.html", VHC: "vhc.html", BVH: "bvh.html", BID: "bid.html", VPB: "vpb.html", HDB: "hdb.html", VIB: "vib.html", STB: "stb.html", NKG: "nkg.html", VGC: "vgc.html", BMP: "bmp.html", HT1: "ht1.html", VCG: "vcg.html", CTD: "ctd.html", LPB: "lpb.html", SHB: "shb.html", MSN: "msn.html", MCH: "mch.html", BSR: "bsr.html", PLX: "plx.html", SAB: "sab.html", VPL: "vpl.html", REE: "ree.html", HCM: "hcm.html", SHS: "shs.html", PNJ: "pnj.html", DGW: "dgw.html", VTP: "vtp.html", TPB: "tpb.html", MSB: "msb.html", PVD: "pvd.html", DCM: "dcm.html", VIX: "vix.html", OCB: "ocb.html", HAH: "hah.html", PC1: "pc1.html", CTR: "ctr.html", SSB: "ssb.html", EIB: "eib.html", GEX: "gex.html", PVS: "pvs.html", PVT: "pvt.html", IDC: "idc.html", BCM: "bcm.html", GEE: "gee.html", PHR: "phr.html", SZC: "szc.html", HVN: "hvn.html", DPR: "dpr.html", ACV: "acv.html", CMG: "cmg.html", VSC: "vsc.html", HAG: "hag.html", ANV: "anv.html", CSV: "csv.html", PVI: "pvi.html", BMI: "bmi.html", MSH: "msh.html", HDC: "hdc.html", TCH: "tch.html", NTL: "ntl.html", CII: "cii.html", HHV: "hhv.html", LCG: "lcg.html", CTS: "cts.html", FTS: "fts.html", TNG: "tng.html", NT2: "nt2.html", HDG: "hdg.html", DPG: "dpg.html", GEL: "gel.html", DMX: "dmx.html", PET: "pet.html", TLG: "tlg.html", PAN: "pan.html", SBT: "sbt.html", VVS: "vvs.html", VCK: "vck.html", ORS: "ors.html", NAB: "nab.html", KLB: "klb.html", EVF: "evf.html", BAF: "baf.html", NAF: "naf.html", DHC: "dhc.html", MZG: "mzg.html", TCM: "tcm.html", PVP: "pvp.html", VPI: "vpi.html", IJC: "ijc.html", BVB: "bvb.html", VAB: "vab.html", LPS: "lps.html", DSE: "dse.html", TAL: "tal.html", SIP: "sip.html", BWE: "bwe.html", BFC: "bfc.html", HHS: "hhs.html", HHP: "hhp.html", TV2: "tv2.html", KSB: "ksb.html", DCL: "dcl.html", ELC: "elc.html", FCN: "fcn.html", CDC: "cdc.html", FMC: "fmc.html", DRI: "dri.html", MSR: "msr.html", NVB: "nvb.html", ABB: "abb.html", VGI: "vgi.html", CEO: "ceo.html", HUT: "hut.html", AAS: "aas.html" };
  window.ITCC_PAGES = PAGES;
  // Gợi ý theo tên, ngành, giá (assets/tim-ma.js, luồng 4): chỉ tải khi người dùng chạm ô tìm
  function taiTimMa() { if (window.ITCC_TIM_MA || document.querySelector('script[src="assets/tim-ma.js"]')) return; var s = document.createElement('script'); s.src = 'assets/tim-ma.js'; document.head.appendChild(s); }
  document.querySelectorAll('input[placeholder^="Tìm mã"]').forEach(function (inp) {
    inp.setAttribute("aria-label", "Tìm mã cổ phiếu");
    inp.addEventListener("focus", taiTimMa); inp.addEventListener("pointerdown", taiTimMa);
    inp.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.defaultPrevented) return;
      var code = inp.value.trim().toUpperCase();
      if (!code) return;
      if (PAGES[code]) { location.href = PAGES[code]; return; }
      inp.value = "";
      inp.placeholder = code + " chưa có trang";
      setTimeout(function () { location.href = "co-phieu.html#ma"; }, 900);
    });
  });
})();
/* menu thả xuống (dac-ta/menu.md): bấm tên nhóm để mở/đóng, mở nhóm này thì đóng nhóm khác; bấm ra ngoài hoặc Esc để đóng.
   Bắt sự kiện chung trên document để cả khung Tài khoản (auth.js chèn sau khi tải) cũng chạy. */
(function(){function dong(tru){document.querySelectorAll('.nav-dd.open').forEach(function(d){if(d===tru)return;d.classList.remove('open');var b=d.querySelector('.nav-dd-btn');if(b)b.setAttribute('aria-expanded','false')})}
document.addEventListener('click',function(e){var b=e.target.closest('.nav-dd-btn');
if(b){var d=b.closest('.nav-dd');dong(d);var o=d.classList.toggle('open');b.setAttribute('aria-expanded',o?'true':'false');return}
if(!e.target.closest('.nav-dd'))dong()});document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(document.querySelector('.nav-dd.open')){dong();return}var n=document.getElementById('nav-chinh');if(n&&n.classList.contains('mo')){n.classList.remove('mo');var m=document.querySelector('button.nav-mo');if(m){m.setAttribute('aria-expanded','false');m.focus()}}})})();
/* Tải trước trang khi rê chuột / chạm vào link nội bộ, để lúc bấm là có sẵn. Chỉ tải HTML, không chạy script của trang đó. */
(function(){var goc=location.pathname.replace(/[^/]*$/,'');
if(window.HTMLScriptElement&&HTMLScriptElement.supports&&HTMLScriptElement.supports('speculationrules')){var s=document.createElement('script');s.type='speculationrules';
s.textContent=JSON.stringify({prefetch:[{where:{and:[{href_matches:goc+'*.html'},{not:{selector_matches:'[target=_blank],[download]'}}]},eagerness:'moderate'}]});document.head.appendChild(s);return}
var da={},c=navigator.connection;if(c&&c.saveData)return;
function tai(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.target==='_blank'||a.origin!==location.origin||a.pathname===location.pathname||a.pathname.indexOf(goc)!==0||!/\.html$/.test(a.pathname)||da[a.pathname])return;
da[a.pathname]=1;var l=document.createElement('link');l.rel='prefetch';l.href=a.href;document.head.appendChild(l)}
document.addEventListener('pointerover',tai,{passive:true});document.addEventListener('touchstart',tai,{passive:true})})();
