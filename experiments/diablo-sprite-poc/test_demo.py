from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os
p=Path(__file__).parent
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('BROWSER_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files'])
 page=b.new_page(viewport={'width':1280,'height':920}); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.set_content((p.parent/'Forgotten-Basement-Diablo-Test.html').read_text(),wait_until='load');page.wait_for_function('window.__game && __game.state.ready');page.wait_for_timeout(200)
 get=lambda:page.evaluate('__game.state')
 initial=get();page.keyboard.down('d');page.wait_for_timeout(350);page.keyboard.up('d');s=get();assert s['p']['x']>initial['p']['x']+30 and s['p']['d']==6
 page.keyboard.down('w');page.keyboard.down('d');page.wait_for_timeout(260);page.keyboard.up('w');page.keyboard.up('d');s=get();assert s['p']['d']==5 and s['p']['y']<initial['p']['y']-15
 page.keyboard.press('Space');page.wait_for_timeout(180);assert get()['p']['roll']>0;page.wait_for_timeout(380);assert get()['p']['roll']==0
 page.keyboard.press('r');rect=page.locator('#game').bounding_box();page.mouse.move(rect['x']+820/1100*rect['width'],rect['y']+220/650*rect['height']);page.mouse.down();page.wait_for_timeout(2400);page.mouse.up();s=get();assert s['hits']>=5 and s['kills']>=1, s
 assert page.evaluate('[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]].map(v=>__game.dir(...v))')==list(range(8))
 page.keyboard.press('r');page.wait_for_timeout(150);page.screenshot(path=str(p/'preview.png'));assert not errors,errors
 print(json.dumps({'status':'PASS','movement':'WASD + diagonal','roll':'start and finish','hits':s['hits'],'kills':s['kills'],'directions':8,'page_errors':errors}));b.close()
