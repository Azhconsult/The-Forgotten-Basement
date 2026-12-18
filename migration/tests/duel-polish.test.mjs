import test from 'node:test'
import assert from 'node:assert/strict'
import {Guardian} from '../src/guardian.js'
import {morelSeeds,bindMorel,lockMorel,morelStrike} from '../src/morel-combat.js'
import {shellSeeds,armShell,bindShell} from '../src/burning-shell.js'
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,[x,y].join(' != '))
function setup(rank,shell=false){
 const b=new Guardian(),snap={actors:[{id:0}],p:{x:770,y:287},arrows:[],health:{}},hits=[]
 b.configure({region:'prison',depth:1},(shell?shellSeeds:morelSeeds)[rank],true)
 ;(shell?bindShell:bindMorel)(b,snap.actors[0])
 return {b,snap,hits,tick:()=>b.advanceCampaign({snapshot:()=>snap,guardHit(n){hits.push(n)}})}
}
test('Morel: 8 headings, 2 sides, near / edge / outside, no retargeting',()=>{
 for(const rank of morelSeeds.keys())for(const side of [-1,1])for(let i=0;i<8;i++){
  const {b,snap}=setup(rank)
  const a=i*Math.PI/4,x=b.s.x+16*side,y=b.s.y-12
  const at=(d,u=0)=>({x:x+Math.cos(a+u)*d,y:y+Math.sin(a+u)*d})
  lockMorel(b,at(145),'head',side)
  const q=b.morel.cue
  snap.p=at(90,Math.PI)
  for(const d of [38,89,145,166])assert.ok(morelStrike(q,at(d)))
  assert.ok(morelStrike(q,at(165,q.half)))
  for(const p of [at(167),at(120,-q.half-.01),snap.p])assert.ok(!morelStrike(q,p))
  // Escape through the nearest edge at standard walk speed after a 12-tick delay.
  const worst=q.r*Math.sin(q.half)/(1+Math.sin(q.half))
  assert.ok((q.wind-12)*105/60>worst)
  lockMorel(b,at(240),'overhead',side)
  const high=b.morel.cue
  near(Math.hypot(high.x-x,high.y-y),137)
  assert.ok(morelStrike(high,at(137+86))&&!morelStrike(high,at(224)))
 }
})
for(const rank of morelSeeds.keys())test('Morel: phase II, full plan, mouths, locks and shield '+rank,()=>{
 const {tick,b,snap}=setup(rank),m=b.morel
 snap.actors[0].hp=40
 let actions=[],locked,shield=false,blink=false,turned=false
 for(let i=0;i<2300;i++){
  tick()
  const q=m.cue
  if(m.bud?.hp>0)shield=true
  if(m.blink)blink=true
  if(m.stage==='turn')turned=true
  if(q&&q.elapsed===0){
   locked=[q.x,q.y,q.angle]
   actions.push([q.kind,q.side,q.second])
   snap.p.x=960-snap.p.x
  }
  if(q)assert.deepEqual([q.x,q.y,q.angle],locked)
  if(q?.elapsed===q?.wind&&q?.kind==='triple'){
   const h=m.heads.find(h=>h.side===q.side)
   for(const a of snap.arrows.slice(-3)){near(h.mx,a.x);near(h.my,a.y-30)}
  }
  if(m.cycle===1)break
 }
 assert.equal(m.cycle,1)
 assert.equal(shield,rank===4);assert.equal(blink,rank===5);assert.equal(turned,rank===1)
 assert.equal(actions.filter(([k])=>k==='triple').length,rank===3?4:2)
 const swings=actions.filter(([k])=>k!=='triple')
 assert.equal(swings.length,4)
 assert.equal(swings[0][0],rank===2?'overhead':'head')
 assert.equal(swings[1][1],rank===5?-swings[0][1]:swings[0][1])
 assert.equal(snap.actors.length,rank===4?2:1)
 snap.actors[0].hp=0;tick()
 assert.ok(!m.cue&&!m.bud?.hp&&!snap.arrows.length)
})
test('Shell: heat raises stomp reach; charge grazes at 52 and stops at 224',()=>{
 for(const [kind,heat,edge] of [['stomp',0,142],['stomp',3,156],['rush',0,52]]){
  for(const miss of [0,.01]){
   const {b,tick,snap,hits}=setup(0,true),m=b.shell
   m.heat=heat;armShell(b,{x:880,y:295},kind)
   snap.p={x:480+(kind==='rush'?209:0),y:295+edge+miss}
   for(let i=0;i<m.wind;i++)tick()
   assert.deepEqual(hits,[])
   for(let i=0;i<m.active;i++)tick()
   assert.deepEqual(hits,miss?[]:[.5])
   if(kind==='rush')near(b.s.x,704)
  }
 }
})
test('Shell: rank-specific openings, no third burn or hidden second vent',()=>{
 for(const rank of shellSeeds.keys()){
  const {b,snap,tick}=setup(rank,true),m=b.shell
  let first,burst=0
  for(let i=0;i<1600;i++){
   tick()
   if(m.stage==='wind'){
    first??=m.kind
    if(m.kind==='vent'&&m.time===1){
     assert.equal(m.spots.length,0);burst++
     for(const pt of m.marks)assert.ok(Math.hypot(pt.x-b.s.x,pt.y-b.s.y)+42<=m.radius+1e-6)
    }
   }
   assert.ok(m.spots.length<=2&&snap.actors.length<=2)
   if(m.stage==='cool')break
  }
  assert.equal(first,rank===2?'rush':rank===3?'fire':'stomp')
  assert.equal(burst,rank===5?2:1)
  assert.equal(!!m.delivered,rank===4)
 }
})
