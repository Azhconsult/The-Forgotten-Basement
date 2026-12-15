from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import re, json, hashlib, base64
p=Path(__file__).parent; results=[]
def check(n,v):
 results.append({'name':n,'pass':bool(v)});assert v,n
s=(p/'preview.html').read_text();old=(p/'baseline.html').read_text()
check('66 hero data URIs unchanged',len(re.findall(r'data:image/png;base64,[A-Za-z0-9+/=]+',s))==66 and re.findall(r'data:image/png;base64,[A-Za-z0-9+/=]+',old)==re.findall(r'data:image/png;base64,[A-Za-z0-9+/=]+',s))
check('atlas byte identical to embedded',base64.b64decode(re.search(r"const WOLF_ATLAS_B64='([^']+)'",s).group(1))==(p/'wolf-animation-atlas.png').read_bytes())
a=Image.open(p/'wolf-animation-atlas.png');check('136 nonempty unclipped cells',a.size==(1024,1904) and all((b:=a.crop((128*i,112*j,128*(i+1),112*(j+1))).getbbox()) and b[0]>0 and b[1]>0 and b[2]<128 and b[3]<112 for i in range(8) for j in range(17)))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);pg=b.new_page(viewport={'width':1250,'height':1000});errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_content(s);pg.wait_for_function('window.__test?.ready&&WolfArt.ready()');ev=pg.evaluate
 check('standalone content loads and atlas decodes',ev('WolfArt.ready()'))
 check('old lab default',ev('!WolfLab.enabled()'))
 check('direction mapping',ev('[-Math.PI/2,-Math.PI/4,0,Math.PI/4,Math.PI/2,3*Math.PI/4,Math.PI,-3*Math.PI/4].every((v,i)=>WolfArt.indexFor(v)===i)'))
 check('chase speed preserved',ev('()=>{WolfLab.enable(true);WolfLab.step(.1,{x:480,y:290},()=>{});return Math.abs(WolfLab.state().x-721.075)<1e-6}'))
 check('stationary hero contact on arrival',ev('''()=>{WolfLab.enable(true);let hits=[];const h={x:480,y:290};for(let i=0;i<200&&!hits.length;i++)WolfLab.step(.02,h,(x,y,n)=>{hits.push(n);return 'hurt'});return hits[0]===.5&&Math.abs(WolfLab.state().x-h.x-42)<.001}'''))
 check('contact no damage outside radius',ev('''()=>{WolfLab.enable(true);let hits=[];WolfLab.step(0,{x:687,y:290},(x,y,n)=>hits.push(n));return hits.length===0}'''))
 check('continuous overlap cooldown',ev('''()=>{WolfLab.enable(true);let a=[];const hit=(x,y,n)=>{a.push(n);return 'hurt'};WolfLab.step(.01,{x:730,y:290},hit);WolfLab.step(.1,{x:730,y:290},hit);WolfLab.step(.1,{x:730,y:290},hit);return a.length===1&&a[0]===.5}'''))
 check('direction locked and dodge',ev('''()=>{WolfLab.enable(true);let a=[];const hit=(x,y,n)=>{a.push(n);return 'hurt'};WolfLab.step(.01,{x:690,y:290},hit);const w=WolfLab.state();WolfLab.step(.35,{x:790,y:290},hit);return WolfLab.state().angle===w.angle&&WolfLab.state().phase==='recovery'&&a.length===1&&a[0]===.5}'''))
 check('bite and paw each deal one heart; attack at range',ev('''()=>{WolfLab.enable(true);let a=[];const hit=(x,y,n)=>{a.push(n);return 'immune'};const h={x:690,y:290};WolfLab.step(.01,h,hit);const k=WolfLab.state().attackKind;WolfLab.step(.35,{x:685,y:290},hit);WolfLab.step(.8,h,hit);WolfLab.step(.01,h,hit);const k2=WolfLab.state().attackKind;WolfLab.step(.35,{x:685,y:290},hit);return k==='bite'&&k2==='paw'&&a.filter(n=>n===1).length===2}'''))
 check('attack priority at contact',ev('''()=>{WolfLab.enable(true);let a=[];const hit=(x,y,n)=>{a.push(n);return 'hurt'};WolfLab.step(.01,{x:690,y:290},()=> 'immune');WolfLab.step(.35,{x:710,y:290},hit);return a.length===1&&a[0]===1}'''))
 check('one kill, no attacks, death pose progresses',ev('''()=>{WolfLab.enable(true);WolfLab.damage(2);let w=WolfLab.state(),s=w.spec;const first=WolfArt.pose(w,s);WolfLab.step(1,{x:730,y:290},()=>{throw Error('dead attacked')});WolfLab.damage(2);w=WolfLab.state();return first===13&&WolfArt.pose(w,s)===16&&w.kills===1&&WolfLab.targets().length===0}'''))
 check('walk frames, attack frames and death frames selected',ev('''()=>{const s=WolfLab.state().spec,w={phase:'chase',moving:true,walk:0,flash:0};return WolfArt.pose(w,s)===1&&WolfArt.pose({...w,walk:2},s)===3&&WolfArt.pose({...w,phase:'windup',attackKind:'paw',age:.2},s)===6&&WolfArt.pose({...w,phase:'recovery',attackKind:'bite',age:.01},s)===11}'''))
 check('HP hidden default',ev('!WolfLab.state().showHP&&!$("wolfHP").checked'))
 check('one heart through real hero damage rig',ev("""()=>{HurtRig.reset();RogueActions.reset();WolfLab.enable(true);WolfLab.step(.01,{x:690,y:290},()=> 'immune');p.x=685;p.y=290;WolfLab.step(.35,p,(x,y,n)=>HurtRig.hit(p,n,x,y));return HurtRig.state().hp===4}"""))
 check('smoke protects against contact',ev("""()=>{HurtRig.reset();RogueActions.reset();WolfLab.enable(true);p.x=690;p.y=290;RogueActions.start(p,-1,0);WolfLab.step(.01,p,(x,y,n)=>HurtRig.hit(p,n,x,y));const ok=HurtRig.state().hp===5;RogueActions.reset();WolfLab.enable(false);return ok}"""))

 pg.locator('#wolfAnimation').select_option('death');pg.wait_for_timeout(800);pg.locator('#wolfGallery').screenshot(path=str(p/'wolf-death-gallery.png'));pg.locator('#wolfAnimation').select_option('walk');pg.locator('#wolfGallery').screenshot(path=str(p/'wolf-walk-gallery.png'))
 ev('WolfLab.enable(false)');pg.locator('#wolfToggle').click();ev('WolfLab.reset();HurtRig.reset();p.x=530;p.y=290');pg.wait_for_timeout(500);pg.locator('#scene').screenshot(path=str(p/'wolf-animation-scene.png'))
 pg.wait_for_function('HurtRig.state().hp<5',timeout=8000);check('real stationary hero damaged',ev('HurtRig.state().hp===4.5'));pg.locator('#scene').screenshot(path=str(p/'wolf-contact-scene.png'))
 pg.locator('#wolfReset').click();ev('p.x=650;p.y=290;p.dir=6;FX.configure("profile","heavy")');pg.keyboard.down('ArrowRight');pg.wait_for_function('WolfLab.state().hp===0',timeout=8000);pg.keyboard.up('ArrowRight');check('real projectiles kill wolf once',ev('WolfLab.state().kills===1'));pg.wait_for_timeout(800);pg.locator('#scene').screenshot(path=str(p/'wolf-death-scene.png'));check('no JS errors',not errors);b.close()
(p/'wolf-animation-tests.json').write_text(json.dumps(results,indent=2));print(f'{len(results)}/{len(results)} passed')
