from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,hashlib
P=Path(__file__).parent
results=[]
def check(n,v):
 results.append({'name':n,'pass':bool(v)});assert v,n
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1250,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content((P/'preview.html').read_text(),timeout=30000);page.wait_for_function('window.__test?.ready',timeout=30000)
 ev=page.evaluate;wait=lambda s:page.wait_for_function(s,timeout=5000)
 check('old lab default',ev('!WolfLab.enabled()&&targets.length===3'))
 check('config from P01',ev('WolfLab.state().spec.windup===.35&&WolfLab.state().spec.recovery===.8&&WolfLab.state().spec.hp===2'))
 check('chase speed and direction',ev('''()=>{WolfLab.enable(true);WolfLab.step(.1,{x:480,y:290},()=>{});return Math.abs(WolfLab.state().x-721.075)<1e-6}'''))
 check('windup locks angle and position, dodge avoids bite',ev('''()=>{WolfLab.enable(true);let n=0;WolfLab.step(.01,{x:690,y:290},()=>n++);const a=WolfLab.state();WolfLab.step(.34,{x:770,y:290},()=>n++);const b=WolfLab.state();WolfLab.step(.01,{x:770,y:290},()=>n++);const c=WolfLab.state();return a.phase==='windup'&&b.phase==='windup'&&b.x===a.x&&b.angle===a.angle&&c.phase==='recovery'&&c.attacks===1&&n===0}'''))
 check('one hit per attack and recovery',ev('''()=>{WolfLab.enable(true);let n=0;const h={x:690,y:290};WolfLab.step(.01,h,()=>n++);WolfLab.step(.35,h,()=>n++);WolfLab.step(.79,h,()=>n++);const a=WolfLab.state();WolfLab.step(.01,h,()=>n++);return n===1&&a.phase==='recovery'&&WolfLab.state().phase==='chase'}'''))
 check('contact half heart, cooldown, repeat',ev("""()=>{WolfLab.enable(true);let a=[];const h={x:730,y:290},hit=(x,y,n)=>{a.push(n);return 'hurt'};WolfLab.step(.01,h,hit);WolfLab.step(.1,h,hit);WolfLab.step(.1,h,hit);return a.length===1&&a[0]===.5&&WolfLab.state().contacts===1}"""))
 check('attack priority at contact distance',ev("""()=>{WolfLab.enable(true);let a=[];const hit=(x,y,n)=>{a.push(n);return 'hurt'};WolfLab.step(.01,{x:690,y:290},hit);WolfLab.step(.35,{x:710,y:290},hit);WolfLab.step(.1,{x:710,y:290},hit);return a.length===1&&a[0]===1}"""))
 check('real half heart and shared invulnerability',ev("""()=>{HurtRig.reset();WolfLab.enable(true);p.x=730;p.y=290;WolfLab.step(.01,p,(x,y,n)=>HurtRig.hit(p,n,x,y,interruptForDamage));const h=HurtRig.state();WolfLab.step(.35,p,(x,y,n)=>HurtRig.hit(p,n,x,y,interruptForDamage));const ok=h.hp===4.5&&HurtRig.state().hp===4.5&&HurtRig.state().events===1;HurtRig.reset();WolfLab.enable(false);return ok}"""))
 check('half heart raster fill',ev("""()=>{HurtRig.reset();HurtRig.hit(p,.5,1,0);const cv=document.createElement('canvas');cv.width=300;cv.height=120;const c=cv.getContext('2d');HurtRig.hud(c);const a=c.getImageData(57+4*26+6,82,1,1).data,b=c.getImageData(57+4*26+14,82,1,1).data;HurtRig.reset();return a[0]===183&&b[0]===74}"""))
 check('health hidden by default',ev('!WolfLab.state().showHP&&!$("wolfHP").checked'))
 check('dead enemy removed, one kill',ev('''()=>{WolfLab.enable(true);WolfLab.damage(1);const a=WolfLab.state();WolfLab.damage(1);WolfLab.damage(10);WolfLab.step(1,{x:730,y:290},()=>{throw Error('dead attacked')});return a.hp===1&&WolfLab.state().kills===1&&WolfLab.targets().length===0}'''))
 ev('WolfLab.enable(false)');page.locator('#wolfToggle').click();check('start button',ev('WolfLab.enabled()&&WolfLab.state().hp===2'))
 page.locator('#wolfHP').check();wait('WolfLab.state().showHP && $("wolfState").textContent.includes("HP")');check('debug HP enabled',ev('WolfLab.state().showHP'));page.locator('#wolfHP').uncheck();wait('!WolfLab.state().showHP && !$("wolfState").textContent.includes("HP")');check('debug HP disabled',ev('!WolfLab.state().showHP'));ev('WolfLab.reset();HurtRig.reset();p.x=690;p.y=290');wait('WolfLab.state().phase==="windup"');page.locator('#scene').screenshot(path=str(P/'wolf-windup.png'));wait('HurtRig.state().hp===4');check('live bite hits approved damage rig',ev('HurtRig.state().events===1||HurtRig.state().hp===4'))
 page.locator('#wolfReset').click();ev('p.x=650;p.y=290;p.dir=6;FX.configure("profile","heavy")');page.keyboard.down('ArrowRight');wait('WolfLab.state().hp===0');page.keyboard.up('ArrowRight');check('hero projectiles kill wolf',ev('WolfLab.state().kills===1'));page.locator('#scene').screenshot(path=str(P/'wolf-death.png'))
 page.locator('#wolfReset').click();ev('p.x=690;p.y=290;p.dir=6');wait('WolfLab.state().phase==="windup"&&WolfLab.state().age>.14');page.keyboard.press('KeyQ');wait('WolfLab.state().attacks===1');check('smoke step avoids damage',ev('HurtRig.state().hp===5'))
 page.locator('#wolfToggle').click();check('return to old lab',ev('!WolfLab.enabled()&&HurtRig.state().hp===5'));page.keyboard.down('ArrowRight');wait('shots>0');page.keyboard.up('ArrowRight');check('old attack still functions',ev('shots>0'));check('no JS errors',not errors);browser.close()
base=(P/'baseline.html').read_text();new=(P/'preview.html').read_text();check('all embedded approved images identical',re.findall(r'data:image/png;base64,[A-Za-z0-9+/=]+',base)==re.findall(r'data:image/png;base64,[A-Za-z0-9+/=]+',new));check('baseline SHA256',hashlib.sha256((P/'baseline.html').read_bytes()).hexdigest()=='6e1f1550c03a8de40f93697bad569746fc1d8388836d1cba61a2e8ebe77d74a6')
(P/'wolf-tests.json').write_text(json.dumps(results,indent=2));print(f'{len(results)}/{len(results)} passed')
