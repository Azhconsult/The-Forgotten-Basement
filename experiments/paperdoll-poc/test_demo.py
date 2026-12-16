from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('BROWSER_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    page=browser.new_page(viewport={'width':1100,'height':1000})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((p.parent/'PaperDoll-Equipment-Test.html').read_text(),wait_until='domcontentloaded')
    page.wait_for_function('window.__paper && __paper.looks().length===2')
    page.locator('#rotate').uncheck();page.locator('#dir').select_option('7');page.wait_for_timeout(100)
    page.screenshot(path=str(p/'preview.png'))
    result=page.evaluate('''() => {let {api}=__paper;let a=api.bake('reference','forest',true),b=api.bake('reference','forest',true),c=api.bake('wide-test','forest',true),d=api.bake('reference','blue',true),e=api.bake('reference','forest',false); let canvas=document.createElement('canvas');canvas.width=canvas.height=768;let ctx=canvas.getContext('2d'); for(let l of [a.parts.body,a.parts.dye,a.parts.gear])ctx.drawImage(l,0,0);return {sameObject:a===b,fitDiff:a.image.toDataURL()!==c.image.toDataURL(),colorDiff:a.image.toDataURL()!==d.image.toDataURL(),hatDiff:a.image.toDataURL()!==e.image.toDataURL(),identicalComposite:canvas.toDataURL()===a.image.toDataURL(),directions:16};}''')
    assert all(result.values()),result
    measurements=[page.evaluate('(n)=>__paper.benchmark(n)',n) for n in (100,300,600)]
    assert not errors,errors
    out={'checks':result,'measurements':measurements,'environment':'Chromium headless, --disable-gpu, Canvas2D, draw submission + 1px readback; not a Phaser or weak physical PC benchmark. 25 measured samples after 5 warmups. Overlap and clipping at 600. Fixed order: layers then baked.'}
    (p/'test-results.json').write_text(json.dumps(out,indent=2)); print(json.dumps(out,indent=2))
    browser.close()
