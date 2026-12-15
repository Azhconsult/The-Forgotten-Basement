from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
import json,base64,io,re,hashlib
P=Path(__file__).parent
checks=[]
def check(n,v):
 checks.append({'name':n,'pass':bool(v)});assert v,n
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1250,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content((P/'preview.html').read_text(),timeout=30000);page.wait_for_function('window.__test?.ready',timeout=30000)
 ev=page.evaluate;wait=lambda s:page.wait_for_function(s,timeout=5000)
 check('initial alive',ev('!DeathRig.state().active && HurtRig.state().hp===5'))
 page.locator('#allGear').click();wait('Object.values(window.__test.gear).filter(Boolean).length>=4');page.keyboard.press('KeyK');wait('window.__test.health.dead');check('K fatal blow',ev('HurtRig.state().hp===0&&DeathRig.state().active'));check('gear frozen immediately',ev('JSON.stringify(DeathRig.state().gear)===JSON.stringify(slots)'))
 page.keyboard.down('KeyD');page.keyboard.down('ArrowLeft');wait('DeathRig.state().finished');page.keyboard.up('KeyD');page.keyboard.up('ArrowLeft');check('death blocks attack/motion',ev('p.x===480&&p.y===285&&shots===0&&!attack&&!chargeState'));check('terminal pose',ev('DeathRig.state().phase==="fallen"&&DeathRig.state().frame===5'))
 page.locator('#scene').screenshot(path=str(P/'death-scene.png'));old=ev('JSON.stringify(DeathRig.state())');page.keyboard.press('KeyK');page.wait_for_timeout(120);check('death cannot restart',ev('JSON.stringify(DeathRig.state())')==old)
 page.keyboard.press('KeyR');wait('window.__test.health.hp===5&&!window.__test.death.active');check('revive preserves gear',ev('Object.values(slots).filter(Boolean).length>=4'));page.keyboard.down('KeyD');wait('p.x>490');page.keyboard.up('KeyD');check('movement resumes',ev('p.x>490'));page.keyboard.down('ArrowLeft');wait('shots>0');page.keyboard.up('ArrowLeft');check('attack resumes',ev('shots>0'))
 page.locator('#reset').click();page.locator('#presetCharge').click();page.keyboard.down('ArrowRight');wait('chargeState?.age>.2');page.keyboard.press('KeyK');wait('HurtRig.state().dead');page.keyboard.up('ArrowRight');wait('DeathRig.state().finished');check('fatal hit cancels charge',ev('chargeState===null&&attack===null&&shots===0'))
 page.locator('#reset').click();page.keyboard.press('KeyH');wait('HurtRig.state().hp===4');page.keyboard.press('KeyK');check('fatal test respects i-frames',ev('!HurtRig.state().dead&&HurtRig.state().hp===4'));page.locator('#reset').click();page.locator('#shieldHero').click();page.keyboard.press('KeyK');wait('HurtRig.state().dead');check('fatal hit accounts for shield',ev('HurtRig.state().hp===0&&HurtRig.state().shield===0'))
 # Synchronous actual module rendering across all facings, phases, and gear states.
 result=ev('''()=>{const c=document.createElement('canvas');c.width=280;c.height=230;const ctx=c.getContext('2d');const out=[],checks={};let visible=true,changing=true,frozen=true,stable=true,bounds=true,phase=true;const gearA={},gearB={head:'crown',torso:'vest',feet:'boots',arms:'bracers',face:'mask',eyes:'monocle'};const pixels=()=>ctx.getImageData(0,0,c.width,c.height).data;const render=(gear)=>{ctx.clearRect(0,0,c.width,c.height);DeathRig.render(ctx,images,gear,140,174,1);return Array.from(pixels())};const digest=a=>a.reduce((s,v,i)=>(Math.imul(s,31)+v)|0,0);for(const g of [gearA,gearB])for(let dir=0;dir<8;dir++){DeathRig.reset();DeathRig.start(dir,dir%2?1:-1,0);DeathRig.freezeGear(g);const samples=[];let last=0;for(const t of [0,.30,.67,1.16]){DeathRig.step(t-last);last=t;const px=render(g);const a=px.filter((_,i)=>i%4===3);visible&&=a.filter(v=>v>128).length>1000;bounds&&=a.slice(0,280).every(v=>v===0)&&a.slice(-280).every(v=>v===0);samples.push(digest(px));if(dir===0||t===1.16)out.push({dir,geared:!!g.head,time:t,png:c.toDataURL()})}changing&&=new Set(samples).size===4;phase&&=DeathRig.state().finished;const before=digest(render(g));DeathRig.step(12);stable&&=digest(render(g))===before;frozen&&=digest(render(g===gearA?gearB:gearA))===before;}checks.visible=visible;checks.changing=changing;checks.frozen=frozen;checks.stable=stable;checks.phase=phase;checks.bounds=bounds;DeathRig.reset();HurtRig.reset();return {out,checks}}''')
 for n,v in result['checks'].items():check('16 direction/gear sequences: '+n,v)
 # Actual renders: four phases for front + final pose all facings.
 front=[o for o in result['out'] if o['dir']==0];sheet=Image.new('RGB',(4*280,2*252),'#433c32');d=ImageDraw.Draw(sheet)
 for i,o in enumerate(front):
  im=Image.open(io.BytesIO(base64.b64decode(o['png'].split(',')[1])));x=i%4*280;y=i//4*252;sheet.paste(im,(x,y),im);d.text((x+10,y+231),['Impact','Kneel','Fall','Fallen'][i%4]+(' / equipped' if i>=4 else ''),fill='#e8ddc8')
 sheet.save(P/'death-contact.png')
 final=[o for o in result['out'] if o['time']==1.16];sheet=Image.new('RGB',(4*280,4*252),'#433c32');d=ImageDraw.Draw(sheet)
 for i,o in enumerate(final):
  im=Image.open(io.BytesIO(base64.b64decode(o['png'].split(',')[1])));x=i%4*280;y=i//4*252;sheet.paste(im,(x,y),im);d.text((x+10,y+231),['S','SW','W','NW','N','NE','E','SE'][o['dir']]+(' / equipped' if o['geared'] else ''),fill='#e8ddc8')
 sheet.save(P/'death-directions.png');check('no JS errors',not errors);browser.close()
(P/'death-tests.json').write_text(json.dumps(checks,indent=2));print(len(checks),'passed')
