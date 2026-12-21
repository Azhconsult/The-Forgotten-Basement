import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {Campaign} from '../src/campaign.ts'
import {create} from '../.generated/combat.js'
import {Guardian} from '../src/guardian.js'
import {KeeperMotion,keeperKeys,keeperPose,dustLife} from '../src/keeper-motion.js'
import {ATTACKS} from '../art/dungeon-003/guardian/boss-rules.mjs'
import {roster} from '../src/arena.js'

const root='migration/art/093/keeper/'
const keeperParts=await loadImage(root+'keeper.png')
const ctx=createCanvas(960,540).getContext('2d')
function setup(){
 const b=new Guardian()
 b.configure({region:'prison',depth:1},109,true)
 const w={actors:[{hp:b.s.hp}],arrows:[],p:{x:130,y:290},health:{dead:false}}
 const hits=[]
 const g={snapshot:()=>w,guardHit:n=>hits.push(n),summon:(type,x,y)=>w.actors.push({type,x,y,hp:3,id:w.actors.length,angle:0})}
 return {b,g,w,hits}
}
test('keeper atlas and isolation in the 50 boss roster',()=>{
 const meta=JSON.parse(fs.readFileSync(root+'manifest.json'))
 assert.equal(createHash('sha256').update(fs.readFileSync(root+'keeper.png')).digest('hex'),meta.sha256)
 assert.equal(Object.keys(meta.parts).length,16)
 assert.deepEqual(meta.size,[keeperParts.width,keeperParts.height])
 for(const entry of roster().slice(0,50)){
  const b=new Guardian()
  b.configure(entry,entry.seed,true)
  assert.equal(!!b.keeper,b.variant.key===meta.id)
 }
})
test('keeper: two complete combat cycles, planted feet, original events, bounded trail',()=>{
 const {b,g,w}=setup()
 const phases=[]
 let last,foot=structuredClone(b.keeper.legs.feet)
 for(let t=1;t<=1220;t++){
  b.advanceCampaign(g)
  const {s,keeper:m}=b
  if(s.state!==last&&s.state==='active')phases.push([t,s.attack])
  last=s.state
  assert(m.trail.length<=dustLife)
  if(t===542)assert.equal(m.trail.length,dustLife)
  if(t===542+dustLife)assert.equal(m.trail.length,0)
  assert(m.legs.feet.some((p,i)=>!p.z&&!foot[i].z&&Math.hypot(p.x-foot[i].x,p.y-foot[i].y)<.5))
  foot=structuredClone(m.legs.feet)
  if(t===217){
   assert.equal(w.arrows.length,8)
   assert(w.arrows.every(a=>a.keeperFire&&a.spore&&a.speed===130&&a.damage===.5))
  }
  if(t===385)assert.equal(w.actors.filter(a=>a.type==='runner').length,2)
  if(t===541)assert.equal(s.ticks,1)
  if(t===620)assert.equal(s.ticks,18)
 }
 const events=[[84,'sweep'],[217,'slam'],[385,'roots'],[518,'charge']]
 assert.deepEqual(phases,events.concat(events.map(([t,k])=>[t+602,k])))
})
test('keeper: all octants and four actions have bounded keys, no artwork side effects',()=>{
 const {b}=setup()
 for(const [name,keys] of Object.entries(keeperKeys)){
  assert.deepEqual(keeperPose(name,0).slice(1),keeperPose(name,2).slice(1))
  for(let i=1;i<keys.length;i++){
   const a=keys[i-1],z=keys[i]
   for(let j=0;j<=32;j++)keeperPose(name,a[0]+(z[0]-a[0])*j/32).forEach((v,k)=>{
    assert(v>=Math.min(a[k],z[k])-1e-8&&v<=Math.max(a[k],z[k])+1e-8)
   })
  }
  const h=ATTACKS[name]
  for(let d=0;d<8;d++)for(let dt=-3;dt<=h.active+3;dt++){
   Object.assign(b.s,{attack:name,aim:d*Math.PI/4,state:dt<0?'windup':dt<h.active?'active':'recover',ticks:dt<0?-dt:dt<h.active?h.active-dt:h.recover+h.active-dt})
   b.keeper=KeeperMotion.seek(b,h.windup+dt,false)
   assert.equal(b.keeper.row,d)
   const before=JSON.stringify(b)
   b.art(ctx,{keeperParts},'ground');b.art(ctx,{keeperParts},'body')
   assert.equal(JSON.stringify(b),before)
   ctx.clearRect(0,0,960,540)
  }
 }
})
test('keeper: short turn across ±π, no dust at wall, fast recovery at half HP',()=>{
 const {b,g,w}=setup()
 b.s.aim=Math.PI-.03;b.keeper=new KeeperMotion(b.s)
 b.s.aim=-Math.PI+.03;b.keeper.update(b)
 assert(Math.abs(b.keeper.angle-Math.PI-.03)<1e-6)
 Object.assign(b.s,{x:870,y:300,aim:0,state:'active',attack:'charge',ticks:24})
 b.keeper=new KeeperMotion(b.s)
 for(let t=0;t<24;t++)b.advanceCampaign(g)
 assert.equal(b.keeper.trail.length,0)
 w.actors[0].hp=40
 for(let t=0;t<78+1;t++)b.advanceCampaign(g)
 assert.equal(b.s.phase,2)
 assert.equal(b.s.state,'phaseShift')
 for(let t=0;t<48+15+48+1;t++)b.advanceCampaign(g)
 assert.equal(b.recovery,Math.round(48*.82))
 assert.equal(b.keeper.pose[0],1)
})
test('keeper: Phaser campaign adapter, one world step, defeat, loot and exit',()=>{
 const g=create({keeperParts},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 const c=new Campaign(g,109,'prison'),e=c.current
 e.startGuardianDemo()
 const b=e.guardian
 assert(b.keeper)
 for(let i=1;i<=220;i++){
  e.step()
  assert(Math.abs(g.snapshot().time-i/60)<1e-8)
 }
 assert(g.snapshot().arrows.some(q=>q.keeperFire))
 // Render both depth passes, as Display.present does for the player at y=285.
 ctx.clearRect(0,0,960,540)
 g.actors(ctx,false);g.actors(ctx,true)
 assert(ctx.getImageData(400,150,180,180).data.some(x=>x>200))
 g.snapshot().actors[0].hp=0
 for(let t=0;t<89;t++)e.step()
 assert.equal(b.s.defeated,false)
 assert.equal(g.snapshot().arrows.length,0)
 e.step()
 assert.equal(b.s.defeated,true)
 assert.equal(e.room.cleared,true)
 assert.equal(c.tally().length,1)
 assert.equal(c.tally().length,1)
 assert(c.advance())
 assert(!c.current.guardian.keeper)
})
test('keeper: actual sector, locked aim, proximity stop, capped summons and reverse turn',()=>{
 const {b,w,g,hits}=setup()
 Object.assign(w.p,{x:480+80,y:295})
 b.age=40;b.s.ticks=2
 b.advanceCampaign(g)
 assert.equal(b.s.x,480)
 b.advanceCampaign(g)
 assert.equal(b.s.aim,0)
 w.p.x=280
 for(let i=0;i<48;i++)b.advanceCampaign(g)
 assert.equal(b.s.aim,0)
 assert.equal(b.s.state,'active')
 b.advanceCampaign(g)
 assert.equal(hits.length,0)
 for(let i=0;i<48+18;i++){
  const angle=b.keeper.angle
  b.advanceCampaign(g)
  assert(Math.abs(angle-b.keeper.angle)<=.1830001)
 }
 assert.equal(b.keeper.row,4)
 for(const [angle,distance,hit] of [[.99,156,true],[1.06,156,false],[0,157,false]]){
  Object.assign(b.s,{state:'active',attack:'sweep',ticks:1,hit:false,aim:0})
  Object.assign(w.p,{x:b.s.x+distance*Math.cos(angle),y:b.s.y+distance*Math.sin(angle)})
  b.advanceCampaign(g)
  assert.equal(b.s.hit,hit)
 }
 while(w.actors.length<6)w.actors.push({hp:1})
 Object.assign(b.s,{state:'windup',attack:'roots',ticks:1,targets:[w.p,w.p,w.p]})
 b.advanceCampaign(g)
 assert.equal(w.actors.length,6)
})

