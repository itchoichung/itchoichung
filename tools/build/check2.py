from playwright.sync_api import sync_playwright
import re,os
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name in ['index.html','vi-mo.html','nganh.html','nganh-chung-khoan.html','ssi.html','tcx.html','vpx.html','vci.html','vnd.html','mbs.html','bsi.html','nganh-ngan-hang.html','nganh-bat-dong-san.html','fpt.html','frt.html','gas.html','kbc.html','vnm.html','vjc.html','vhm.html','ctg.html','tcb.html','mbb.html','hpg.html','vcb.html','kdh.html','mwg.html','vic.html','hsg.html','acb.html']:
        pg=b.new_page(viewport={'width':1280,'height':900}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.on('requestfailed',lambda r: errs.append('FAIL '+r.url) if 'localhost' in r.url else None)
        pg.goto('http://localhost:8765/'+name); pg.wait_for_timeout(300)
        hrefs=pg.eval_on_selector_all('a[href]','els=>els.map(e=>e.getAttribute("href"))')
        local=[h for h in hrefs if not h.startswith(('http','#'))]
        bad=[h for h in set(local) if not os.path.exists('/home/claude/itchoichung/'+h.split('#')[0])]
        print(name, 'errs',errs,'broken',bad, 'h', pg.evaluate('document.body.scrollHeight'))
        if name=='vjc.html': pg.screenshot(path='/home/claude/build/vjc_full.png',full_page=True)
        pg.close()
    b.close()
