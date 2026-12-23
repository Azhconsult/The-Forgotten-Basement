import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {create} from '../.generated/combat.js'
import {Campaign} from '../src/campaign.ts'
import {group,pool,species,tips} from '../src/bestiary/catalog.js'
import sheet from '../art/bestiary/game/frames.json' with {type:'json'}
const gameFor=(s,seed=28+s.floor)=>{
 const g=create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 const c=new Campaign(g,seed,'prison')
 if(s.floor===2)c.inspectSecondFloor()
 const r=c.current
 r.testing={pace:1,unlimited:false}
 r.inspect(s.id)
 const w=g.snapshot().actors[0]
 assert.equal(w.type,s.id)
 return {g,r,w}
}
test('CEN atlas: all frames have opaque ink and transparent padding',async()=>{
 const img=await loadImage(new URL('../art/bestiary/game/atlas.png',import.meta.url))
 const ctx=createCanvas(2048,2048).getContext('2d')
 ctx.drawImage(img,0,0)
 const records=new Set()
 assert.equal(pool.length,37)
 assert.deepEqual(Object.keys(sheet.frames).sort(),Object.keys(species).sort())
 for(const [id,v] of Object.entries(sheet.frames)){
  assert.equal(v.length,species[id].child?2:8)
  for(const [x,y,w,h] of v){
   assert(x>0&&y>0&&x+w<img.width&&y+h<img.height)
   const {data}=ctx.getImageData(x-1,y-1,w+2,h+2)
   assert(data.some((a,i)=>i%4===3&&a>190),id)
   for(let i=0;i<w+2;i++)assert.equal(data[4*i+3]+data[4*((w+2)*(h+1)+i)+3],0)
   records.add(x+','+y)
  }
 }
 assert.equal(records.size,291)
})
test('CEN seeded groups account for followers, summons and support',()=>{
 const seen=new Set()
 function sample(i){
  let seed=i
  return group(1+i%2,3+i%6,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),'mixed')
 }
 for(let i=0;i<5000;i++){
  const roster=sample(i)
  assert.deepEqual(roster,sample(i))
  assert(roster.length>0&&roster.length<=6)
  assert(roster.reduce((n,k)=>n+k.spawn,0)<=6)
  assert(roster.reduce((n,k)=>n+k.cost,0)<=3+i%6)
  for(const s of roster){assert(s.floor<=1+i%2&&tips[s.skill]);seen.add(s.id)}
 }
 assert.equal(seen.size,pool.length)
})
test('CEN actors execute tells, attacks and timed levels of threat',()=>{
 for(const s of pool){
  const {g,r,w}=gameFor(s),phases=new Set(),start=[w.x,w.y]
  let acid=false,web=false,link=false
  for(let i=0;i<720;i++){
   r.step()
   const snap=g.snapshot()
   assert(!r.room.cleared&&Number.isFinite(w.x+w.y),s.id)
   phases.add(w.phase)
   acid||=snap.cenBusy
   web||=snap.zones.length>0
   link||=!!w.link
  }
  if(s.skill==='brood'){assert.notDeepEqual([w.x,w.y],start);continue}
  assert(phases.has('windup')&&phases.has('active'),s.id)
  if(s.skill==='dig')assert(phases.has('emerge'))
  if(['lob','bomb','cloud','spikes','venom','trail'].includes(s.skill))assert(acid,s.id)
  if(s.skill==='web')assert(web)
  if(s.skill==='link')assert(link)
  if(!s.speed)assert.deepEqual([w.x,w.y],start)
 }
})
test('CEN death holds the gate until terminal children die and grants one reward',()=>{
 for(const s of pool){
  const {g,r,w}=gameFor(s)
  let clears=0
  const clear=r.drops.clear.bind(r.drops)
  r.drops.clear=(...args)=>{clears++;return clear(...args)}
  const kill=()=>{for(const a of g.snapshot().actors)if(a.hp>0)g.blast(a.x,a.y)}
  kill();r.step()
  assert.equal(w.hp,0,s.id)
  if(s.spawn&&s.speed){
   assert(g.snapshot().cenBusy&&!clears&&!r.room.cleared)
   for(let i=0;i<34;i++)r.step()
   const children=g.snapshot().actors.slice(1)
   assert.equal(children.length,s.spawn)
   assert(children.every(v=>v.hp&&v.spec.child&&!v.spec.spawn))
   assert(!r.room.cleared&&!clears)
   kill()
  }
  for(let i=0;i<140;i++)r.step()
  assert(r.room.cleared&&!g.snapshot().cenBusy,s.id)
  assert.equal(clears,1)
 }
})
test('CEN nests stop after two waves even when each wave is immediately killed',()=>{
 for(const id of ['cen060','cen061']){
  const {g,r,w}=gameFor(species[id])
  for(let i=0;i<1100;i++){
   r.step()
   for(const a of g.snapshot().actors.slice(1))if(a.hp){
    a.x=710;a.y=380;g.blast(a.x,a.y)
   }
  }
  assert.equal(w.waves,2)
  assert.equal(g.snapshot().actors.length,5)
  assert(w.exhausted&&!r.room.cleared)
  g.blast(w.x,w.y);r.step();assert(r.room.cleared)
 }
})

test('CEN one complete combat per species via normal directional input, without injected damage',()=>{
 for(const k of pool){
  // Sentry encounters need an approach around the obstacle. Exercise movement on seed 34.
  const approach=k.family===6||k.skill==='fan'
  const {g:game,r}=gameFor(k,approach?34:undefined)
  for(let i=0;i<1800&&!r.room.cleared&&!game.snapshot().health.dead;i++){
   const {p,actors}=game.snapshot()
   const dist=w=>Math.hypot(w.x-p.x,w.y-p.y)
   const v=actors.filter(w=>w.hp>0).sort((a,b)=>dist(a)-dist(b))[0]
   if(v){
    const goal=r.space.plan?.architecture?.nav.waypoint(p,v)??v
    const dx=goal.x-p.x,dy=goal.y-p.y,move=approach&&dist(v)>96
    for(const [key,val] of [['a',dx< -3],['d',dx>3],['w',dy< -3],['s',dy>3]])game.key(key,move&&val)
    const a=Math.round(Math.atan2(v.y-p.y+5,v.x-p.x)*4/Math.PI)*Math.PI/4
    const x=Math.round(Math.cos(a)),y=Math.round(Math.sin(a))
    for(const [key,val] of [['arrowleft',x<0],['arrowright',x>0],['arrowup',y<0],['arrowdown',y>0]])game.key(key,val)
   }
   r.step()
  }
  assert(r.room.cleared&&!game.snapshot().health.dead,k.id)
 }
})
