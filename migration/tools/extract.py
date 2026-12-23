"""Generate a temporary ES module from pinned, named V5.11.1 routines.
No page, old main loop, input handlers or scene canvas in the client.
Use the archive's official patch pipeline for FX receipts, dash, and attack timings.
"""
from gallery import gallery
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
aliases.update({k:k for k in ('archer','boar','spider','relics','arrow')})
aliases.update({'wolf':'wolf-animation-atlas','extra':'wolf-extra','props':'s01','grass':'floor'})
(out/'assets.js').write_text('export default {\n'+',\n'.join(f'{k}:new URL("../../fantasy/assets/export/{v}.png",import.meta.url).href' for k,v in aliases.items())+',\nbiomeProps:new URL("../art/dungeon-003/biome/atlas.png",import.meta.url).href,\nbiomeFloor:new URL("../art/dungeon-003/biome/floor.png",import.meta.url).href\n}')
atlas=js('atlas').replace(cut('const image=new Image()', 'function ready()',js('atlas')),'const image=bytes;')
wolf=js('wolf-art').split(' let playing=')[0]+gallery(js,cut)+' return {ready,indexFor,pose,draw,sprite,gallery}})()'
wolf=replace(wolf,cut('const image=new Image()', 'const extra=',wolf),'const image=images.wolf;').replace('WOLF_EXTRA','images.extra')
region=js('region')
region=replace(region,cut('const props=', 'const ready=',region),'const {props,grass}=images,tiles=new Map(REGION.frames.map(f=>[f.name,f.rect]));')
region=region.replace('if(!ready()){c.drawImage(bg,0,0);return}',"if(!ready())throw Error('S01 texture')")

# DUNGEON-003 task 01: preserve the pinned source; customize only the generated dungeon terrain.
# One reusable canvas per combat instance, rather than a texture per gate combination.
door_art=Path('migration/src/dungeon-doors-art.js').read_text().replace('export function ', 'function ',1)
region=replace(region,' const layers=new Map()', ' const layers=new Map()\n let dungeonLayer,dungeonKey')
region=replace(region,' function paint(layout,open){',door_art+'\n function paint(layout,open,doors,target){')
region=replace(region,"  const cv=document.createElement('canvas');cv.width=960;cv.height=540","  const cv=target||document.createElement('canvas');cv.width=960;cv.height=540")
old_boundary=cut('  for(let i=0;i<11;i++){','  for(const [id,x,y,s] of ',region)
region=replace(region,old_boundary,'  if(doors){paintDungeonBoundary(c,prop,doors)}else{\n'+old_boundary+'  }\n')
region=replace(region,' function ground(c,room){',' function ground(c,room,doors){')
region=replace(region,'''  if(!layers.has(key))layers.set(key,paint(room.layout,open))
  c.drawImage(layers.get(key),0,0)''','''  if(doors){
   const nextKey=room.layout+'-'+doors.join('/')
   if(nextKey!==dungeonKey){
    dungeonLayer=paint(room.layout,open,doors,dungeonLayer);dungeonKey=nextKey
   }
   c.drawImage(dungeonLayer,0,0)
  }else{
   if(!layers.has(key))layers.set(key,paint(room.layout,open))
   c.drawImage(layers.get(key),0,0)
  }''')
# DUNGEON-003.04–05: larger terrain canvases (bounded to three additional shapes).
large_art=Path('migration/src/dungeon-large-art.js').read_text().replace('export function ', 'function ',1)
region=replace(region,' let dungeonLayer,dungeonKey',' let dungeonLayer,dungeonKey;const largeLayers=new Map()')
region=replace(region,' function paint(layout,open,doors,target){',large_art+'\n function paint(layout,open,doors,target){')
biome_meta=(Path('migration/art/dungeon-003/biome/manifest.json')).read_text()
biome_frames=json.loads(biome_meta)['frames']
region=replace(region,' function prop(c,id,x,y,size,angle=0){\n  const [u,v,w,h]=tiles.get(id),s=size/Math.max(w,h)',''' const biomeTiles=new Map('''+json.dumps([[f['name'],f['rect']] for f in biome_frames])+''')
 function prop(c,id,x,y,size,angle=0){
  const useBiome=dungeonSpace&&!dungeonSpace.legacyFixture&&biomeTiles.has(id)&&images.biomeProps
  const [u,v,w,h]=(useBiome?biomeTiles:tiles).get(id),s=size/Math.max(w,h)''')
region=replace(region,'c.drawImage(props,u,v,w,h,','c.drawImage(useBiome?images.biomeProps:props,u,v,w,h,')
region=replace(region,' function ground(c,room,doors){',' function ground(c,room,doors,space){')
region=replace(region,'  if(doors){\n   const nextKey=room.layout', '''  if(space&&!space.legacyFixture){
   if(space.theme&&images.casemates?.ready){
    c.drawImage(images.casemates.background(space),0,0,space.width,space.height)
    images.casemates.animate(c,space,room.time)
    return
   }
   const size=space.width+'x'+space.height,key=String(!!images.casemates?.ready)+space.region+':'+space.depth+':'+space.type+':'+space.seed+':'+space.id+'-'+room.layout+'-'+space.segments.map(e=>e.cell+':'+e.side+':'+e.state+':'+!!e.breach+':'+!!e.boss).join('/')
   let entry=largeLayers.get(size)
   if(!entry){const cv=document.createElement('canvas');cv.width=space.width;cv.height=space.height;entry={cv,key:''};largeLayers.set(size,entry)}
   if(entry.key!==key){
    paintDungeonLarge(entry.cv.getContext('2d'),prisonStamp,images.biomeFloor,space);entry.key=key}
   c.drawImage(entry.cv,0,0)
  }else if(doors){
   const nextKey=room.layout''')
region=replace(region,'b.x,b.y+6,b.radius+9,b.radius*.65','b.x,b.y+6,b.art?b.radius+3:b.radius+9,b.radius*(b.art?.4:.65)')
region=replace(region,'  for(const [kind,x,y,radius] of plans[index])room.blocks.push({kind,x,y,radius})','''  if(dungeonSpace&&!dungeonSpace.legacyFixture)room.blocks.push(...buildObstacles(dungeonSpace))
  else for(const [kind,x,y,radius] of plans[index])room.blocks.push({kind,x,y,radius})''')
region=replace(region,"  prop(c,b.kind,b.x,b.y-(b.kind==='rock'?14:23),b.kind==='rock'?94:82)","  if(dungeonSpace&&!dungeonSpace.legacyFixture){if(b.art&&images.casemates?.ready){images.casemates.block(c,b);c.restore();return}const size=b.kind==='rock'?88:b.kind==='pot'?54:72;prisonStamp(c,({roots:4,stump:4,rock:5,pot:6,column:7})[b.kind],b.x,b.y-size*.31,size)}else prop(c,b.kind,b.x,b.y-(b.kind==='rock'?14:23),b.kind==='rock'?94:82)")
region=replace(region,"else prop(c,b.kind,b.x,b.y-(b.kind==='rock'?14:23),b.kind==='rock'?94:82)","else if(!dungeonSpace&&images.world091){const k=b.kind==='rock'?3:b.kind==='stump'?5:6;c.drawImage(images.world091,k%4*160,Math.floor(k/4)*160,160,160,b.x-41,b.y-69,82,82)}else prop(c,b.kind,b.x,b.y-(b.kind==='rock'?14:23),b.kind==='rock'?94:82)")
enc=js('encounters')
enc=enc.replace('hit(Math.cos(a),Math.sin(a),amount)','hit(Math.cos(a),Math.sin(a),dungeonSpace?.region?.5:amount)')
enc=replace(enc,'Conditions.step(w,api);if(!w.hp||dead)continue','Conditions.step(w,api);if(!w.hp||dead||(dungeonSpace&&!dungeonSpace.legacyFixture&&time<.65))continue')
# Keeper: sort the boss at its feet in the same pass as mobs and hero.
enc=replace(enc,"for(const w of sorted){if(w.kind)",'for(const w of sorted){if(w.keeperHurtbox){guardianArt?.(c,images,"body");continue}if(w.kind)')
lab=js('lab').replace("document.getElementById('landscape').value",'settings.layout')
fx=cut('const FX =','const sources=')
fx=replace(fx,'if(!Terrain.visible(ox,oy,a.x,a.y)){cue(', 'if(!Terrain.visible(ox,oy,a.x,a.y)){hitCover(ox,oy,a.x,a.y);cue(')
# Keep the donor immutable; adapt only the generated combat module.
hurtbox=re.sub(r'^export ', '',Path('migration/src/keeper-hurtbox.js').read_text(),flags=re.M)
fx=fx.replace('t.y-26','targetCenterY(t)')
fx=replace(fx,'if(Math.hypot(ox+u*dx-cx,oy+u*dy-cy)<=20)contacts.push({j,u})','if(t.keeperHurtbox){const k=keeperSegmentEntry(t,ox,oy,a.x,a.y);if(k!==null)contacts.push({j,u:k})}else if(Math.hypot(ox+u*dx-cx,oy+u*dy-cy)<=20)contacts.push({j,u})')
fx=replace(fx,'({j,u,d})=>!a.hitTargets.includes(j)&&u>=0&&u<=a.reach&&d<=20+a.width/2','({t,j,u,d})=>!a.hitTargets.includes(j)&&(t.keeperHurtbox?keeperSegmentEntry(t,a.x,a.y,a.x+a.ux*a.reach,a.y+a.uy*a.reach,a.width/2)!==null:u>=0&&u<=a.reach&&d<=20+a.width/2)')
fx=replace(fx,'d+20+115*dt>=old&&d-20<=a.radius','d+targetRadius(t,a.x,a.y)+115*dt>=old&&d-targetRadius(t,a.x,a.y)<=a.radius')
fx=replace(fx,'d<=a.radius+20','d<=a.radius+targetRadius(t,a.x,a.y)')
# Carry the hit coefficient with its individual FX receipt. No shared "last hit".
fx=replace(fx,'if(t.keeperHurtbox){const k=', 'if(t.keeperHurtbox?.zones){const hit=morelContact(t,ox,oy,a.x,a.y);if(hit)contacts.push({j,...hit})}else if(t.keeperHurtbox){const k=')
fx=replace(fx,'for(const {j} of contacts)', 'for(const {j,k} of contacts)')
fx=replace(fx,'receipt?.(targets[j],a.damage,a)', 'receipt?.(targets[j],a.damage,a,k)')
# Keep each area intersection on the candidate, including the ring's inner edge.
fx=replace(fx,'return{t,j,u,d}}).filter(({t,j,u,d})','return{t,j,u,d,hit:t.keeperHurtbox?.zones&&morelContact(t,a.x,a.y,a.x+a.ux*a.reach,a.y+a.uy*a.reach,a.width/2)}}).filter(({t,j,u,d,hit})')
fx=replace(fx,'&&(t.keeperHurtbox?', '&&(t.keeperHurtbox?.zones?hit:t.keeperHurtbox?')
for kind,condition,inner in [
 ('rings','d+targetRadius(t,a.x,a.y)+115*dt>=old&&d-targetRadius(t,a.x,a.y)<=a.radius',',old-115*dt'),
 ('fields','d<=a.radius+targetRadius(t,a.x,a.y)','')]:
 area_line=next(row for row in fx.splitlines() if row.lstrip().startswith('for(let i='+kind+'.length-1') and condition in row)
 updated=replace(area_line,'({t,j,d:Math.hypot','({t,j,hit:t.keeperHurtbox?.zones&&morelContact(t,a.x,a.y,a.x,a.y,a.radius'+inner+'),d:Math.hypot')
 updated=replace(updated,'({j,d,t})','({j,d,t,hit})')
 fx=replace(fx,area_line,replace(updated,condition,'(t.keeperHurtbox?.zones?hit:'+condition+')'))
fx=fx.replace('for(const {t,j} of candidates)', 'for(const {t,j,hit} of candidates)').replace('receipt?.(t,a.damage,a)','receipt?.(t,a.damage,a,hit?.k)')
fx=hurtbox+'\n'+fx
combat=cut('function update(dt){Relics.tick', "for(const button of document.querySelectorAll('[data-aim]')")
actors=js('actors').replace('BOAR_PNG','images.boar')
archer=js('archer').replace('ARCHER_PNG','images.archer')
archer=replace(archer,cut('const image=new Image()', 'function advance',archer),'const image=images.arrow;')
challenge=js('challenge')
challenge=replace(challenge,cut("$('landscape')",'WolfLab.select(mode)',challenge),'settings.layout=layouts[stage];')
challenge=challenge.replace("$('wolfToggle').textContent='К мишеням'",'').replace('refreshGear()','').replace('refreshFx()','')
items=js('relics')
items=replace(items,cut('const art=new Image()', 'let selected',items),'const art=images.relics,arrow=images.arrow;')
items=replace(items,cut("function sync(", "function choose(id)",items),"function sync(msg=''){notice=msg}\n")
items=replace(items,cut("  $('relicInfo')", "  sync(selected",items),"")
items=replace(items,cut(" function init()", " return {reward:",items),"").replace('},init,has,','},has,').replace("chooseRoom('targets')","start('targets')")
# DUNGEON-003.02: extend only the hero's ordinary walk through real open portals.
# The pinned archive is untouched; lab/field use the original clamp.
door_walk=re.sub(r'^export ', '',Path('migration/src/dungeon-walk.js').read_text(),flags=re.M)
obstacles='const buildObstacles=(()=>{'+re.sub(r'^export ', '',Path('migration/src/dungeon-obstacles.js').read_text(),flags=re.M)+'\nreturn buildObstacles})()'
geometry=js('geometry')
geometry=replace(geometry,'  if(clear(blocks,w,hero,margin))return hero','''  if(dungeonSpace?.form==='bend'){
   const zones=dungeonSpace.zones
   const zone=p=>zones.find(z=>p.x>=z.left&&p.x<=z.right&&p.y>=z.top&&p.y<=z.bottom)
   const a=zone(w),b=zone(hero)
   if(a&&b&&a.x!==b.x&&a.y!==b.y){
    const elbow=zones.find(z=>z!==a&&z!==b)
    hero={x:elbow.x+480,y:elbow.y+285}
   }
  }
  if(clear(blocks,w,hero,margin))return hero''')
# Optional hero-only traversal. Other actors and shot/door checks retain the
# original obstacle registry. Only the C08 preview installs a clearance hook.
geometry=replace(geometry,'   if(d<gap){w.x=', '''   if(w===p&&w.clearLow?.(b,d,gap))continue
   if(d<gap){w.x=''')
geometry=replace(geometry,'  w.x=clamp(w.x,80,880);w.y=clamp(w.y,115,475)','  if(dungeonDoors&&w===p)Object.assign(w,limitDungeonWalk(w,w,dungeonDoors,dungeonSpace));else{w.x=clamp(w.x,80,880);w.y=clamp(w.y,115,475)}')
code_walk='''if(dungeonDoors){
 const from={x:p.x,y:p.y},dx=x/n*sp*dt,dy=y/n*sp*dt,next=limitDungeonWalk(from,{x:from.x+dx,y:from.y+dy},dungeonDoors,dungeonSpace);
 Object.assign(p,next);dungeonCrossing=crossedDungeonDoor(from,next,dx,dy,dungeonDoors,dungeonSpace)
}else{p.x=clamp(p.x+x/n*sp*dt,80,880);p.y=clamp(p.y+y/n*sp*dt,115,475)}'''
# Common development catalogue. Historical data files stay immutable.
relics=json.loads(meta('relics'))
loot=json.loads(meta('loot'))
for frame,(key,name,effect,q,region_id) in enumerate(json.loads(Path('migration/data/rewards.json').read_text())):
 tags=[region_id]
 pools=['treasure','boss']+(['shop'] if q<4 else ['secret'])
 relics['entries'].append(dict(id=key,name=name,category='charm',rarity='rare' if q>=3 else 'uncommon',tags=tags,pools=pools,designEffect=effect,frame=15 if frame==12 else frame))
 for pool in pools:
  loot['pool'].append(dict(id=key,quality=q,source=pool,tags=tags,baseWeight=1))
items=replace(items,".05*(has(16)+has(31))",".05*(has(16)+has(31))+.08*has(101)+.04*has(108)+.12*has(111)+.16*has(113)")
items=replace(items,"rate:profile==='WP02'?.9:1","rate:(profile==='WP02'?.9:1)*(has(112)?1.1:1)")
items=replace(items,"(has(3)?1.05:1)","(has(3)?1.05:1)*(has(107)?1.2:1)")
items=replace(items,"(has(4)?1.05:1)","(has(4)?1.05:1)*(has(105)?1.18:1)")
items=replace(items,".05*(has(11)+(set()>=2))",".05*(has(11)+(set()>=2))+.12*has(109)-.04*has(111)")
items=replace(items,"if(has(2))e.add('fire')","if(has(2))e.add('fire');if(has(102)||has(110))e.add('poison');if(has(113))e.add('shadow')")
items=replace(items,"if(has(22))","if(has(22)||has(110))")
items=replace(items,"if(has(24))","if(has(24)||has(108))")
items=replace(items,"if(gear[id])wear(gear[id])","""if(gear[id])wear(gear[id])
  if(id==='IT-103')HurtRig.addShield()
  if(id==='IT-106'){HurtRig.heal(2);RogueActions.changeMana(1)}""")
items=replace(items,' function icon(c,id,x,y,size){',""" function icon(c,id,x,y,size){
  const special=entries.find(i=>i.id===id)?.frame
  if(special!==undefined)return prisonStamp(c,special,x,y,size,images.rewards)""")
fx=replace(fx,"['knife','hammer','orb','triangle','square','diamond','disc']","['knife','arrow','hammer','orb','triangle','square','diamond','disc']")
conditions=js('statuses')
conditions=replace(conditions,'  let applied=false','  if(dungeonSpace?.region&&!a.secondary)inflict(w,room,elements);let applied=false')
conditions=replace(conditions,'  if(!s||!w.hp)return','  if(!s||!w.hp)return;if(dungeonSpace?.region)tickVenom(w,room)')
conditions=replace(conditions,'  if(!w.magic)return','  if(!w.magic)return;if(dungeonSpace?.region){c.save();drawAilment(c,w,time);c.restore()}')
units=[

 'export function create(images,surface,settings){let ctx,dungeonSpace;const dungeonMaxX=()=>(dungeonSpace?.width??960)-80,dungeonMaxY=()=>(dungeonSpace?.height??540)-65;',
 'const REGION='+meta('region')+',WOLF_META='+meta('wolf-extra'),
 'let notice="";const BOAR_META='+meta('boar')+',SPIDER_META='+meta('spider')+',ARCHER_META='+meta('archer')+',LOOT='+json.dumps(loot)+',RELICS='+json.dumps(relics),
 atlas,wolf,enc,js('wolf'),js('spider').replace('SPIDER_PNG','images.spider'),actors,archer,
 obstacles,region,geometry,door_walk,'let dungeonDoors,dungeonCrossing;',Path('migration/src/afflictions.js').read_text().replace('export function','function'),conditions,lab,challenge,items,js('loot'),fx,
 line('const handAnchors='),js('idle'),js('death'),
 cut('const RogueActions=', 'const HurtRig='),
 cut('const HurtRig=', 'const images={}').replace('return {capacity:', 'return {restoreDungeon:s=>{if(Number.isFinite(s.hp)&&s.hp>0){hp=Math.min(cap,s.hp);shield=Math.max(0,Math.min(2,Number(s.shield)||0))}},clearHazards:()=>{bolts=[];warnings=[];flashes=[]},capacity:'),cut("const dirs=['S'",'function refresh(){'),
 cut('function reset(){RogueActions.reset()',"$('reset').onclick"),
 cut('function clearInput()', "addEventListener('blur'"),combat,
 line('function drawCombat()'),line('const gearDefs='),line('function gearDef('),line('function wear('),
 line('function drawGear('),cut('function sprite(dir,frame,px','function draw(){ctx.imageSmoothing'),
 line('function interruptForDamage()'),*training(cut,line),
 Path('migration/src/keeper-fire.js').read_text().replace('export function','function'),
 Path('migration/src/mycelium.js').read_text(),Path('migration/src/bridge.js').read_text(),'}']
code='\n'.join(units).replace("document.createElement('canvas')",'surface()').replace('cv.focus()','').replace('refreshGear();','').replace('refresh()','')
# Non-geometric hits (venom, companion) address the trunk. The helper is
# stationary, excluded from separation, kill credit and ordinary death events.
code=replace(code,'(actor,amount,a)=>{room.damage(actor,amount)', '(actor,amount,a,k)=>{room.damage(actor,amount,k)')
code=replace(code,'function damage(w,n){','function damage(w,n,k){if(w?.keeperHurtbox?.zones)n*=w.keeperHurtbox.gate?.()??k??.65')
code=replace(code,"transition(w,'dead');w.moving", "if(w.morelBud){w.hidden=true;return}transition(w,'dead');w.moving")
code=replace(code,'Conditions.step(w,api);if(!w.hp','Conditions.step(w,api);if(w.morelBud||!w.hp')
code=replace(code,'for(const w of sorted){if(w.keeperHurtbox)', 'for(const w of sorted){if(w.shellRunner){if(w.hp)guardianArt?.(c,images,"flame",w);continue}if(w.morelBud)continue;if(w.keeperHurtbox)')
code=replace(code,'if(struck)hit(ux,uy,a.damage)','if(struck&&(!a.morel&&!a.shell||room.actors[0].hp>0))hit(ux,uy,a.damage)')
# Prison-specific presentation, projectiles and release velocity. No changes to the archive.
code=replace(code,"Math.hypot(p.x-430,p.y-276)","Math.hypot(p.x-(dungeonSpace?.region?480:430),p.y-276)")
code=replace(code,"Relics.icon(c,item.id,430,237,42)","Relics.icon(c,item.id,dungeonSpace?.region?480:430,237,42)")
code=replace(code,"taken.size>=14","(!dungeonSpace?.region&&taken.size>=14)")
code=replace(code,"HurtRig.hit(hero,amount,dx,dy,interruptForDamage)","HurtRig.hit(hero,dungeonSpace?.region?(amount>=1?1:.5):amount,dx,dy,interruptForDamage)")
code=replace(code,"Heath.prop(c,'altar',430,274,64)", "if(dungeonSpace&&!dungeonSpace.legacyFixture)prisonStamp(c,7,480,276,66);else Heath.prop(c,'altar',430,274,64)")
code=replace(code,"const k=cells.indexOf(id)","const k=cells.indexOf(id);if(dungeonSpace&&!dungeonSpace.legacyFixture&&gear[id])return prisonStamp(c,({boots:8,bracers:9,crown:10,vest:11})[gear[id]],x,y,size,images.treasury);if(dungeonSpace&&!dungeonSpace.legacyFixture&&k>=0)return prisonStamp(c,k,x,y,size,images.relicIcons)")
code=replace(code,"w.mark=null;kills++","w.mark=null;kills++;if(w.type==='puff')spores(api,w,w.angle,10,Math.PI/5,132);if(w.type==='nest')for(const sign of [-1,1])sprout(api,'runner',w.x+sign*24,w.y)")
code=replace(code,"if(image.complete)c.drawImage(image,-24,-7,30,14)","if(a.morel||a.shell)guardianArt?.(c,images,'duelShot');else if(a.keeperFire)keeperFire(c);else if(a.spore||dungeonSpace&&!dungeonSpace.legacyFixture)prisonStamp(c,12,0,0,28);else if(image.complete)c.drawImage(image,-24,-7,30,14)")
code=replace(code,"const travelled=Math.hypot(p.x-oldX,p.y-oldY);","if(dungeonSpace&&!dungeonSpace.legacyFixture){momentumX=(p.x-oldX)/dt;momentumY=(p.y-oldY)/dt}const travelled=Math.hypot(p.x-oldX,p.y-oldY);")
code=replace(code,"const emission=FX.emit(projectiles","const first=projectiles.length;const emission=FX.emit(projectiles")
code=replace(code,"if(!emission)return;shots+=","""if(!emission)return;
 if(dungeonSpace&&!dungeonSpace.legacyFixture)for(let i=first;i<projectiles.length;i++){
  const q=projectiles[i],v=310*(q.spec.velocity||1),dx=q.ux*v+.65*momentumX,dy=q.uy*v+.65*momentumY
  q.angle=q.baseAngle=Math.atan2(dy,dx);q.inheritedSpeed=Math.hypot(dx,dy)
 }
 shots+=""")
code=replace(code,"Math.min(310*(a.spec.velocity||1)*dt,range-a.travel)","Math.min((a.inheritedSpeed||310*(a.spec.velocity||1))*dt,range-a.travel)")
code=replace(code,'p.x=clamp(p.x+x/n*sp*dt,80,880);p.y=clamp(p.y+y/n*sp*dt,115,475)',code_walk)
# Extend only the world-coordinate bounds; the original numeric limits are returned outside an Expedition.
code=code.replace(',80,880)',',80,dungeonMaxX())').replace(',115,475)',',115,dungeonMaxY())')
code=code.replace('<=880','<=dungeonMaxX()').replace('<=475','<=dungeonMaxY()').replace('?880:80','?dungeonMaxX():80').replace('?475:115','?dungeonMaxY():115')
code=code.replace('Math.min(880,','Math.min(dungeonMaxX(),').replace('Math.min(475,','Math.min(dungeonMaxY(),')
code=re.sub(r'(?<=\.x)\s*>\s*900\b','>dungeonMaxX()+20',code)
code=re.sub(r'(?<=\.x)\s*>\s*914\b','>dungeonMaxX()+34',code)
code=re.sub(r'(?<=\.y)\s*>\s*485\b','>dungeonMaxY()+10',code)
code=re.sub(r'(?<=\.y)\s*>\s*489\b','>dungeonMaxY()+14',code)
code=re.sub(r"\+\$\('(\w+)'\)\.value",r'settings.\1',code)
code=replace(code,"const sp=settings.speed*Relics.stats().speed","const sp=settings.speed*(dungeonSpace?.pace??1)*Relics.stats().speed")
for token in ['document','window.','requestAnimationFrame','new Image(','Date.now','Math.random','data:image','$(\'','<canvas','function draw(){ctx.']:
 assert token not in code,token
# Route the chase phase around the void using the validated walk component.
code=replace(code,"if(blocks.length&&!chargeIntoCover&&w.phase==='chase'&&!Terrain.clear(blocks,w,hero,w.spec.radius-.01)){", """const arch=dungeonSpace?.plan?.architecture
    const blocked=arch&&arch.pits.some(q=>{
     const clip=(v,k,l,h)=>k?[(k>0?l-v:h-v)/k,(k>0?h-v:l-v)/k]:v>=l&&v<=h?[0,1]:[2,2]
     const [a,b]=clip(w.x,dx,q.x-10,q.x+q.w+10),[c,e]=clip(w.y,dy,q.y-10,q.y+q.h+10)
     return Math.max(a,c,0)<=Math.min(b,e,1)
    })
    if(!chargeIntoCover&&w.phase==='chase'&&(blocked||blocks.length&&!Terrain.clear(blocks,w,hero,w.spec.radius-.01))){""")
code=replace(code,'const waypoint=Terrain.route(w,hero,blocks)','const waypoint=arch?arch.nav.waypoint(w,hero):Terrain.route(w,hero,blocks)')
# CEN silk has a one-off catch. Other slows retain the donor's strongest-only rule.
code=replace(code,'for(const z of zones)if(Math.hypot(z.x-hero.x,z.y-hero.y)<=z.radius)slow=Math.max(slow,z.slow)',"""for(const z of zones)if(!z.cen&&Math.hypot(z.x-hero.x,z.y-hero.y)<=z.radius)slow=Math.max(slow,z.slow)
   if(zones.length)slow=Math.max(slow,cen.silk(api,hero))""")
code=replace(code,'if(w.mark)silk(c,w.mark','if(!dungeonSpace?.theme&&w.mark)silk(c,w.mark')
# Connect the preview bestiary without editing the archived simulation.
code="import {installBestiary} from '../src/bestiary/ai.js'\n"+code
code=replace(code,'w.hp=Math.max(0,w.hp-n);w.flash=.15', 'if(w.spec?.cen)n=cen.damage(w,n,p,api);w.hp=Math.max(0,w.hp-n);w.flash=.15')
code=replace(code,'const k=pinned(a)&&!pinned(b)?0:', 'const k=a.spec.family===6?0:b.spec.family===6?1:pinned(a)&&!pinned(b)?0:')
code=replace(code,"w.mark=null;kills++","w.mark=null;kills++;if(w.spec?.cen)cen.die(w,api)")
code=replace(code,"ArrowArt.advance(api,dt,hero,hit,dead)","ArrowArt.advance(api,dt,hero,hit,dead);cen.tick(api,hero,hit,dead)")
code=replace(code,"if(!chargeIntoCover&&w.phase==='chase'","if(!chargeIntoCover&&(!w.spec.cen||w.spec.speed>0&&!(w.spec.skill==='sleep'&&!w.awake&&d>220&&time<4.2))&&w.phase==='chase'")
code=replace(code,'if(w.hp>0)slots[w.id]=w',"if(w.hp>0&&!(w.spec.skill==='dig'&&w.phase==='active'))slots[w.id]=w")
(out/'combat.js').write_text(code)

# Reuse the accepted compositing and bounded page cache without changing the demos.
pd=Path('experiments/paperdoll-004')
(out/'doll.js').write_text("""
import spec from '../../experiments/paperdoll-002/manifest.json'
import gear from '../../experiments/paperdoll-003/gear.json'
import cuts from '../../experiments/paperdoll-004/cuts.json'
"""+(pd/'wardrobe.js').read_text()+'\n'+(pd/'cache.js').read_text()+"""
sets.order={cape:'sun',pad:'leaf',color:[221,142,45],length:1,width:1}
sets.linen={cape:'fern',pad:'steel',color:[120,100,80],length:1,width:1}
export {LookCache,spec}
""")
