from pathlib import Path
from playwright.sync_api import sync_playwright
import json,hashlib
from PIL import Image,ImageDraw
P=Path(__file__).parent
checks=[]
def check(n,v):
 checks.append({'name':n,'pass':bool(v)})
 assert v,n
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1250,'height':920});err=[];page.on('pageerror',lambda e:err.append(str(e)))
 page.set_content((P/'preview.html').read_text(),timeout=30000);page.wait_for_function('window.__test?.ready',timeout=30000)
 # Actual rendered rig: compare upper body pixels and invariant feet at every facing, equipped and unequipped.
 res=page.evaluate('''()=>{let result=[];const temp=document.createElement('canvas');temp.width=temp.height=192;const c=temp.getContext('2d');const sample=(dir,t,gear)=>{IdleRig.seek(t);IdleRig.render(c,images,gear,dir,96,174,1);return IdleRig.pixels()};for(const gear of [{},{head:'crown',torso:'vest',feet:'boots',arms:'bracers',face:'mask',eyes:'monocle'}])for(let dir=0;dir<8;dir++){const a=sample(dir,0,gear),b=sample(dir,1.4,gear),r=sample(dir,8.1,gear),l=sample(dir,15.1,gear),s=sample(dir,24.1,gear),foot=145*192*4;const diff=(a,b)=>a.some((x,i)=>i<foot&&x!==b[i]);const sameFeet=b=>a.slice(foot).every((x,i)=>x===b[foot+i]);result.push({dir,geared:!!gear.head,breath:diff(a,b),right:diff(a,r),left:diff(a,l),stretch:diff(a,s),feet:[b,r,l,s].every(sameFeet)});}IdleRig.reset();return result}''')
 check('8 facings x 2 gear sets: all 4 idle gestures alter actual upper-body pixels',all(all(x[k] for k in ['breath','right','left','stretch']) for x in res));check('all 16 variants: feet pixels unchanged',all(x['feet'] for x in res))
 page.locator('#reset').click();page.wait_for_timeout(450);check('natural idle timer advances',page.evaluate('window.__test.idle.elapsed')>.2)
 page.locator('#idlePreview').click();page.wait_for_timeout(650);check('long idle preview right shift',page.evaluate('window.__test.idle.mode==="weight-right" && window.__test.idle.sway>3'));check('no physical movement',page.evaluate('window.__test.x===480&&window.__test.y===285&&window.__test.dist===0'));page.locator('#scene').screenshot(path=str(P/'idle-weight-shift.png'))
 page.keyboard.down('KeyD');page.wait_for_timeout(120);check('movement cancels idle and moves immediately',page.evaluate('window.__test.moving&&window.__test.idle.elapsed===0&&window.__test.x>480'));page.keyboard.up('KeyD');page.wait_for_timeout(200);check('idle resumes after settling',page.evaluate('window.__test.pose==="idle"&&window.__test.idle.elapsed>0'))
 page.locator('#idleStretch').click();page.wait_for_timeout(700);check('stretch preview',page.evaluate('window.__test.idle.mode==="stretch"&&window.__test.idle.shoulder>.025'));page.keyboard.down('ArrowLeft');page.wait_for_timeout(100);check('attack interrupts long idle',page.evaluate('window.__test.idle.elapsed===0&&!!window.__test.attack'));page.keyboard.up('ArrowLeft');page.wait_for_timeout(300);check('attack still emits',page.evaluate('window.__test.shots>0'))
 page.locator('#allGear').click();page.locator('#idlePreview').click();page.wait_for_timeout(850);check('equipped idle',page.evaluate('window.__test.idle.mode==="weight-right"&&Object.values(window.__test.gear).filter(Boolean).length>=4'));page.locator('#scene').screenshot(path=str(P/'idle-equipped.png'))
 page.locator('#idleToggle').click();page.wait_for_timeout(100);check('idle toggle off',page.evaluate('!window.__test.idle.enabled&&window.__test.idle.mode==="static"'));page.locator('#idleToggle').click();page.wait_for_function('window.__test.idle.enabled');check('idle toggle on',page.evaluate('window.__test.idle.enabled'))
 page.locator('#presetCharge').click();page.locator('#idlePreview').click();page.keyboard.down('ArrowRight');page.wait_for_timeout(420);check('charge cancels idle',page.evaluate('window.__test.idle.elapsed===0&&!!window.__test.chargeState'));page.keyboard.up('ArrowRight');page.wait_for_timeout(200);check('charged attack still releases',page.evaluate('window.__test.lastRelease!==null'))
 # Render actual frame snapshots for visual comparison (no modified source assets).
 pngs=[]
 for gear in [False,True]:
  for t in [0,1.4,8.1,15.1,24.1]:
   data=page.evaluate('''([gear,t])=>{const c=document.createElement('canvas');c.width=c.height=192;const x=c.getContext('2d');IdleRig.seek(t);IdleRig.render(x,images,gear?{head:'crown',torso:'vest',feet:'boots',arms:'bracers'}:{},0,96,174,1);return c.toDataURL()}''',[gear,t]);pngs.append(data)
 import base64,io
 sheet=Image.new('RGB',(960,424),'#443d34');d=ImageDraw.Draw(sheet)
 for i,png in enumerate(pngs):
  im=Image.open(io.BytesIO(base64.b64decode(png.split(',')[1])));x=(i%5)*192;y=(i//5)*212;sheet.paste(im,(x,y),im);d.text((x+10,y+193),['rest','breath','weight right','weight left','stretch'][i%5],fill='#e8ddc8')
 sheet.save(P/'idle-contact.png')
 check('no JS errors',not err);browser.close()
(P/'idle-tests.json').write_text(json.dumps(checks,indent=2));print(len(checks),'passed')
