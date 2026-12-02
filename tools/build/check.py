from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name in ['index.html','hpg.html','vcb.html','nganh-ngan-hang.html','vi-mo.html']:
        pg=b.new_page(viewport={'width':1280,'height':900}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.on('requestfailed',lambda r: errs.append('FAIL '+r.url) if 'localhost' in r.url else None)
        pg.goto('http://localhost:8765/'+name); pg.wait_for_timeout(400)
        print(name, errs, 'tiles', pg.locator('.tile').count())
        if name=='vi-mo.html':
            pg.click('[data-open="thue"]'); pg.wait_for_timeout(300)
            pg.screenshot(path='/home/claude/build/vimo_modal.png')
            pg.keyboard.press('Escape'); print('modal hidden', pg.locator('#modal').is_hidden())
            pg.screenshot(path='/home/claude/build/vimo.png')
        pg.close()
    m=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
    for name in ['index.html','hpg.html']:
        m.goto('http://localhost:8765/'+name); m.wait_for_timeout(400)
        print(name,'mobile scrollWidth',m.evaluate('document.documentElement.scrollWidth'))
        m.screenshot(path='/home/claude/build/m_'+name+'.png')
    d=b.new_page(viewport={'width':1280,'height':900}); d.goto('http://localhost:8765/index.html'); d.wait_for_timeout(500); d.screenshot(path='/home/claude/build/home.png')
    b.close()
