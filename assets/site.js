// Ô tìm mã: gõ mã rồi Enter để mở trang mã (nếu đã có)
(function () {
  var PAGES = { HPG: "hpg.html", VCB: "vcb.html", KDH: "kdh.html", VRE: "vre.html", NVL: "nvl.html", DXG: "dxg.html", NLG: "nlg.html", PDR: "pdr.html", DIG: "dig.html", MWG: "mwg.html", FPT: "fpt.html", FRT: "frt.html", GAS: "gas.html", KBC: "kbc.html", VNM: "vnm.html", VJC: "vjc.html", VHM: "vhm.html", VIC: "vic.html", HSG: "hsg.html", CTG: "ctg.html", TCB: "tcb.html", MBB: "mbb.html", ACB: "acb.html", SSI: "ssi.html", TCX: "tcx.html", VPX: "vpx.html", VCI: "vci.html", VND: "vnd.html", MBS: "mbs.html", BSI: "bsi.html", POW: "pow.html", GMD: "gmd.html", DGC: "dgc.html", DPM: "dpm.html", GVR: "gvr.html", DBC: "dbc.html", VHC: "vhc.html", BVH: "bvh.html", BID: "bid.html", VPB: "vpb.html", HDB: "hdb.html", VIB: "vib.html", STB: "stb.html" };
  document.querySelectorAll('input[placeholder^="Tìm mã"]').forEach(function (inp) {
    inp.setAttribute("aria-label", "Tìm mã cổ phiếu");
    inp.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      var code = inp.value.trim().toUpperCase();
      if (!code) return;
      if (PAGES[code]) { location.href = PAGES[code]; return; }
      inp.value = "";
      inp.placeholder = code + " chưa có trang";
      setTimeout(function () { location.href = "co-phieu.html#ma"; }, 900);
    });
  });
})();
