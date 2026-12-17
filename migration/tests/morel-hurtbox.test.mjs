import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Guardian} from '../src/guardian.js'
import {morelContact,keeperSegmentEntry} from '../src/keeper-hurtbox.js'
import {bindMorel} from '../src/morel-combat.js'
// Use the generated FX, damage, venom and pet routines with no rendering or other encounters.
const source=fs.readFileSync(new URL('../.generated/combat.js',import.meta.url),'utf8')
function part(a,b){
 const start=source.indexOf(a),end=source.indexOf(b,start+1)
 assert.ok(start>=0&&end>start,a)
 return source.slice(start,end)
}
const runtime=new Function(`
 const dungeonMaxX=()=>880,dungeonMaxY=()=>475,dungeonSpace={region:'prison'}
 const Terrain={visible:()=>true,clip(){}},Relics={compose:x=>x},HurtRig={state:()=>({dead:false})}
 const p={x:300,y:285},has=id=>id===41
 let petTimer=0,petHit,petShots=0
 ${part('const Encounters=','// EN02')}
 ${part('function inflict(w,room,elements)','const WolfLab=')}
 ${part('const keeperHurtbox=','const handAnchors=')}
 ${part('function pet(dt,r)','function draw(c)')}
 Encounters.define('keeper',{hp:99,radius:36},()=>{},{})
 Encounters.register('duel','morel',[['keeper',480,295]])
 return {room:Encounters.world(),FX,Conditions,pet,tickVenom}
`)
function setup(seed=3){
 const rt=runtime(),b=new Guardian(),actor=rt.room.actors[0]
 b.configure({region:'prison',depth:1},seed,true)
 bindMorel(b,actor)
 const snap={actors:rt.room.actors,p:{x:480,y:460},health:{},arrows:[]}
 const tick=()=>b.advanceCampaign({snapshot:()=>snap,guardHit(){}})
 for(let i=0;i<60;i++)tick()
 const h=b.morel.heads.find(h=>h.side===-1)
 return {...rt,b,tick,actor,x:b.s.x+h.x,y:b.s.y+h.y-20}
}
test('morel: strongest actual intersection on a single parent, including cap grazing and misses',()=>{
 const {actor:a,x,y,b}=setup()
 assert.equal(a.parentId,0)
 assert.equal(morelContact(a,200,y,700,y).k,1)
 assert.equal(morelContact(a,480,270,480,270).k,.65)
 assert.equal(morelContact(a,300,330,680,330),null)
 assert.notEqual(keeperSegmentEntry(a,x-30,y,x-30,y),null)
 assert.equal(keeperSegmentEntry(a,x-40,y,x-40,y),null)
 const h=b.morel.heads.find(h=>h.side===1)
 assert.equal(morelContact(a,480+h.x,275+h.y,480+h.x,275+h.y).k,.65)
})
for(const kind of ['projectile','pierce','beam','field','ring'])test('morel: one generated '+kind+' receipt per actor',()=>{
 for(const weak of [true,false]){
  const {room,FX,actor,x,y}=setup(),out=[],receipts=[]
  const X=weak?x:480,Y=weak?y:273
  if(kind==='pierce')FX.configure('pierce',true)
  else FX.configure('delivery',kind)
  FX.emit(out,X-(kind==='field'?100:kind==='ring'?0:170),Y,0)
  for(let i=0;i<110;i++)FX.step(1/60,out,room.targets(),true,(a,n,shot,k)=>{room.damage(a,n,k);receipts.push(k)})
  assert.deepEqual(receipts,[weak?1:.65]);assert.ok(Math.abs(99-actor.hp-receipts[0])<1e-8)
  assert.equal(room.actors.length,1)
 }
})
test('morel: venom and companion are single trunk hits with no inherited weak bonus',()=>{
 const {room,actor,tickVenom,Conditions,pet,tick,b}=setup()
 Conditions.apply(actor,{spec:{elements:['poison']}},room)
 for(const time of [.75,1.5,2.25,3])tickVenom(actor,{time,damage:room.damage})
 pet(1/60,room);tick()
 assert.ok(Math.abs(b.s.hp-(99-(.15*3+.25)*.65))<1e-7)
})
test('morel: rank 4 shield drops on kill or exactly 180 ticks, helper pays no kill',()=>{
 for(const kill of [false,true]){
  const {b,actor,x,y,room,tick}=setup(135),bud=b.morel.bud
  assert.equal(bud.ttl,160)
  assert.equal(morelContact(actor,x,y,x,y).k,.65)
  if(kill)room.damage(bud,3)
  else for(let j=0;j<160;j++)tick()
  assert.equal(bud.hp,0);assert.equal(room.kills,0)
  const h=b.morel.heads.find(h=>h.side===-1),cx=b.s.x+h.x,cy=b.s.y+h.y-20
  assert.equal(morelContact(actor,cx,cy,cx,cy).k,1)
 }
})

// Same generated damage path; Shell has no per-lobe multiplier.
import {bindShell} from '../src/burning-shell.js'
for(const k of [.55,1])test('Shell: live pre-HP gate '+k+' across all delivery paths',()=>{
 for(const kind of ['projectile','pierce','beam','field','ring','venom','pet','fatal']){
  const {room,FX,Conditions,pet,tickVenom}=runtime(),b=new Guardian(),w=room.actors[0]
  b.configure({region:'prison',depth:1},8,true);bindShell(b,w)
  if(k===1)b.shell.stage='cool'
  let n=1
  if(kind==='venom'){
   Conditions.apply(w,{spec:{elements:['poison']}},room)
   for(const time of [.75,1.5,2.25,3])tickVenom(w,{time,damage:room.damage})
   n=.45
  }else if(kind==='pet'){pet(1/60,room);n=.25}
  else if(kind==='fatal'){
   room.damage(w,118,.65);assert.equal(room.kills,k===1?1:0)
   if(k===1)assert.equal(w.hp,0)
   else assert.ok(w.hp>0)
   continue
  }else{
   const out=[]
   if(kind==='pierce')FX.configure('pierce',true)
   else FX.configure('delivery',kind)
   FX.emit(out,480-(kind==='field'?100:kind==='ring'?0:170),235,0)
   for(let i=0;i<110;i++)FX.step(1/60,out,room.targets(),true,(a,n,shot,v)=>room.damage(a,n,v))
  }
  assert.ok(Math.abs(w.hp-(117-n*k))<1e-7,kind+' '+w.hp)
  b.advanceCampaign({snapshot:()=>({p:{x:300,y:285},actors:[w],health:{},arrows:[]}),guardHit(){}})
  assert.equal(b.s.hp,w.hp)
 }
})
