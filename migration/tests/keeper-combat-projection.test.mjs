// Focused donor-level regression, not a substitute for the complete generated build.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8')
const extract=read('migration/tools/extract.py')
const hurt=read('migration/src/keeper-hurtbox.js').replace(/^export /gm,'')
test('keeper receives one damage receipt from each delivery at upper body; ordinary targets unchanged',()=>{
 let fx=read('fantasy/src/effects.js')
 .replaceAll(".filter(({j,d})=>!a.hitTargets.includes(j)",".filter(({j,d,t})=>Terrain.visible(a.x,a.y,t.x,t.y-26)&&!a.hitTargets.includes(j)")
 .replace("function step(dt,out,targets,enabled){","function step(dt,out,targets,enabled,receipt){")
 .replaceAll("areaHit(a,t,j);hitCount++","areaHit(a,t,j);receipt?.(t,a.damage,a);hitCount++")
 .replace("if(onContact(a,targets[j],j,out,spawn))","const consumed=onContact(a,targets[j],j,out,spawn);receipt?.(targets[j],a.damage,a);if(consumed)")
 .replaceAll('t.y-26','targetCenterY(t)')
 for(const line of extract.split('\n').filter(x=>x.startsWith("fx=replace(fx,")&&/keeperSegmentEntry|targetRadius/.test(x))){
  const m=line.match(/^fx=replace\(fx,'([^']*)','([^']*)'\)$/)
  assert.ok(m);assert.equal(fx.split(m[1]).length,2);fx=fx.replace(m[1],m[2])
 }
 const cases=new Function("const Terrain={visible:()=>true};\n"+hurt+"\n"+fx+`
 const cases=[];
 for(const kind of ['projectile','beam','ring','field'])for(const keeper of [true,false]){
  FX.resetRun();FX.resetConfig();FX.configure('delivery',kind)
  const out=[],t={x:480,y:310,keeperHurtbox:keeper,count:0,fx:{}},receipts=[]
  const x=kind==='field'?380:kind==='ring'?480:250,y=kind==='ring'?90:200
  FX.emit(out,x,y,0)
  for(let i=0;i<100;i++)FX.step(1/60,out,[t],true,(t,d,a)=>receipts.push(d))
  cases.push({kind,keeper,receipts:receipts.length})
 }
 return cases`)()
 for(const c of cases)assert.equal(c.receipts,Number(c.keeper),c.kind)
})
test('keeper participates in depth sorting across both hero draw passes',()=>{
 const line=extract.split('\n').find(x=>x.startsWith('enc=replace(enc,"for(const w of sorted)'))
 assert.ok(line)
 const e=read('fantasy/src/encounters.js').replace("for(const w of sorted){if(w.kind)",'for(const w of sorted){if(w.keeperHurtbox){guardianArt?.(c,images,"body");continue}if(w.kind)')
 const orders=new Function(`const WolfArt={},Heath={};let images={},log=[];const guardianArt=()=>log.push('boss');const FX={targetMark(){}},Conditions={draw(){}};`+e+`
 Encounters.define('keeper',{hp:100,radius:36},()=>{},{draw(){throw Error('wrong boss draw')}})
 Encounters.define('runner',{hp:1,radius:15},()=>{},{draw(c,w){log.push(w.id)}})
 Encounters.register('duel','test',[['keeper',480,310],['runner',480,260],['runner',480,340]])
 const room=Encounters.world(),orders=[]
 for(const y of [230,300,330,390]){
  log=[];room.actors[0].keeperHurtbox=true;room.draw({},y,false,false);log.push('hero');room.draw({},y,true,false);orders.push(log)
 }
 return orders`)()
 assert.deepEqual(orders,[['hero',1,'boss',2],[1,'hero','boss',2],[1,'boss','hero',2],[1,'boss',2,'hero']])
})
