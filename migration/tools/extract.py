"""Generate a temporary ES module from pinned, named V5.11.1 routines.
No page, old main loop, input handlers or scene canvas in the client.
Use the archive's official patch pipeline for FX receipts, dash, and attack timings.
"""
from lab import training
import json,re,hashlib,subprocess,sys
from pathlib import Path
src=Path('fantasy/src')
out=Path('migration/.generated');out.mkdir(exist_ok=True)
def js(name):return (src/(name+'.js')).read_text()
def meta(name):return (Path('fantasy/data')/(name+'.json')).read_text()
subprocess.run([sys.executable,'fantasy/tools/build.py'],check=True)
ref=Path('fantasy/dist/preview.html').read_text()
assert hashlib.sha256(ref.encode()).hexdigest()=='f759b72aaf5855aa9d99d36571f0f52cb079e43a8655954ed65861d9a7cd1a6b'
def cut(a,b,s=ref):
 i=s.index(a)
 return s[i:s.index(b,i)]
def line(a):return cut(a,'\n')
def replace(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
stage=(src/'stage.html').read_text()
aliases=dict(re.findall(r'"(\w+)"(?:\]=|:\s*)"@@([\w-]+).png@@"',stage))
aliases.update({'wolf':'wolf-animation-atlas','extra':'wolf-extra','props':'s01','grass':'floor'})
(out/'assets.js').write_text('export default {\n'+',\n'.join(f'{k}:new URL("../../fantasy/assets/export/{v}.png",import.meta.url).href' for k,v in aliases.items())+'\n}')
atlas=js('atlas').replace(cut('const image=new Image()', 'function ready()',js('atlas')),'const image=bytes;')
wolf=js('wolf-art').split(' let playing=')[0]+' return {ready,indexFor,pose,draw,sprite}})()'
wolf=replace(wolf,cut('const image=new Image()', 'const extra=',wolf),'const image=images.wolf;').replace('WOLF_EXTRA','images.extra')
region=js('region')
region=replace(region,cut('const props=', 'const ready=',region),'const {props,grass}=images,tiles=new Map(REGION.frames.map(f=>[f.name,f.rect]));')
region=region.replace('if(!ready()){c.drawImage(bg,0,0);return}',"if(!ready())throw Error('S01 texture')")
enc=js('encounters').replace('ArrowArt.advance(api,dt,hero,hit,dead)','').replace("const chargeIntoCover=w.type==='EN01'&&d<=w.spec.reach&&chargeLength({...w,angle:a},blocks)>80","const chargeIntoCover=false")
lab=js('lab').replace("document.getElementById('landscape').value",'settings.layout').replace('Relics.resetPet()','').replace('Relics.pet(dt,room)','').replace('Challenge.tick()','').replace('||Relics.has(901)','')
fx=cut('const FX =','const sources=')
fx=fx.replace('Relics.compose(options.spec||snapshot())','(options.spec||snapshot())').replace("if(a.spec.shape==='arrow')c.drawImage(Relics.arrow,-18,-7,36,14);else ",'')
combat=cut('function update(dt){Relics.tick', "for(const button of document.querySelectorAll('[data-aim]')")
combat=combat.replace('Relics.tick(dt);','').replace('Relics.stats().speed*','').replace('*Relics.stats().rate','')
units=[

 'export function create(images,surface,settings){let ctx;',
 'const REGION='+meta('region')+',WOLF_META='+meta('wolf-extra'),
 atlas,wolf,enc,js('wolf').split("Encounters.register('pack'")[0],
 cut('function segmentDistance','function drawCharge',js('actors')),cut('function sees','Encounters.define',js('archer')),region,js('geometry'),js('statuses'),lab,fx,
 line('const handAnchors='),js('idle'),js('death'),
 cut('const RogueActions=', 'const HurtRig=').replace("if(a.kind==='relic')Relics.icon(c,a.key,x,y,40);else ",''),
 cut('const HurtRig=', 'const images={}'),cut("const dirs=['S'",'function refresh(){'),
 cut('function reset(){RogueActions.reset()',"$('reset').onclick"),
 cut('function clearInput()', "addEventListener('blur'"),combat,
 line('function drawCombat()'),line('const gearDefs='),line('function gearDef('),line('function wear('),
 line('function drawGear('),cut('function sprite(dir,frame,px','function draw(){ctx.imageSmoothing'),
 line('function interruptForDamage()'),*training(cut,line),
 Path('migration/src/bridge.js').read_text(),'}']
code='\n'.join(units).replace("document.createElement('canvas')",'surface()').replace('cv.focus()','').replace('refreshGear();','').replace('refresh()','')
code=re.sub(r"\+\$\('(\w+)'\)\.value",r'settings.\1',code)
for token in ['document','window.','requestAnimationFrame','new Image(','Date.now','Math.random','data:image','$(\'','Relics.','Challenge.','<canvas','function draw(){ctx.']:
 assert token not in code,token
(out/'combat.js').write_text(code)
