import test from 'node:test'
import assert from 'node:assert/strict'
import {Guardian} from '../src/guardian.js'
import {morelSeeds,bindMorel,lockMorel,growWave} from '../src/morel-combat.js'
import {shellSeeds,armShell,bindShell} from '../src/burning-shell.js'
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,[x,y].join(' != '))
function setup(rank,shell=false){
 const b=new Guardian(),snap={actors:[{id:0}],p:{x:770,y:287},arrows:[],health:{}},hits=[]
 b.configure({region:'prison',depth:1},(shell?shellSeeds:morelSeeds)[rank],true)
 ;(shell?bindShell:bindMorel)(b,snap.actors[0])
 return {b,snap,hits,tick:()=>b.advanceCampaign({snapshot:()=>snap,guardHit(n){hits.push(n)}})}
}
test('Morel: locked paths end at the wall on all eight headings from both sides',()=>{
 for(const rank of morelSeeds.keys())for(const side of [-1,1])for(let i=0;i<8;i++){
  const {b,snap}=setup(rank)
  const a=i*Math.PI/4,x=b.s.x+16*side,y=b.s.y-12
  lockMorel(b,{x:x+145*Math.cos(a),y:y+145*Math.sin(a)},rank===2?'overhead':'wave',side)
  const q=b.morel.cue
  snap.p={x:80,y:112}
  near(Math.cos(q.angle),Math.cos(a));near(Math.sin(q.angle),Math.sin(a))
  growWave(b.morel,q)
  assert.equal(b.morel.waves.length,rank===2?3:1)
  for(const w of b.morel.waves){
   const last=w.nodes.at(-1)
   near(Math.min(last.x-60,900-last.x,last.y-84,485-last.y),0)
   assert.ok(w.nodes.every((n,j)=>j===0||n.birth>w.nodes[j-1].birth))
  }
 }
})
test('Morel: one contact until separation',()=>{
 const {tick,b,snap,hits}=setup(0)
 snap.p={x:b.s.x,y:b.s.y}
 for(let i=0;i<115;i++)tick()
 assert.equal(hits.length,1)
 snap.p.x+=120;tick();snap.p.x=b.s.x;tick()
 assert.equal(hits.length,2)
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
 assert.equal(actions.filter(([k])=>k==='triple').length,[4,6,6,8,6,8][rank])
 const swings=actions.filter(([k])=>k!=='triple')
 assert.equal(swings.length,4)
 assert.equal(swings[0][0],rank===2?'overhead':'wave')
 assert.equal(swings[1][1],rank===5?-swings[0][1]:swings[0][1])
 assert.equal(snap.actors.length,rank===4?2:1)
 snap.actors[0].hp=0;tick()
 assert.ok(!m.cue&&!m.bud?.hp&&!snap.arrows.length)
})
test('Shell: heat raises stomp reach; charge grazes at 52 and stops at 300',()=>{
 for(const [kind,heat,edge] of [['stomp',0,68],['stomp',3,78],['rush',0,52]]){
  for(const miss of [0,.01]){
   const {b,tick,snap,hits}=setup(0,true),m=b.shell
   m.heat=heat;armShell(b,{x:880,y:295},kind)
   snap.p={x:480+(kind==='rush'?209:0),y:295+edge+miss}
   for(let i=0;i<m.wind;i++)tick()
   assert.deepEqual(hits,[])
   for(let i=0;i<m.active;i++)tick()
   assert.deepEqual(hits,miss?[]:[.5])
   if(kind==='rush')near(b.s.x,780)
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
     assert.equal(m.spots.length,1);burst++
     near(m.spots[0].x,snap.p.x);near(m.spots[0].y,snap.p.y)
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
test('Duo: no pre-drawn ground path for volleys, rush, stomp or mushroom wave',async()=>{
 const {shellGround}=await import('../src/burning-shell-paint.js')
 const {morelGround}=await import('../src/morel-paint.js')
 const c={save(){},restore(){}}
 for(const rank of shellSeeds.keys()){
  const {b,snap}=setup(rank,true)
  for(const kind of ['stomp','rush','fire']){
   armShell(b,snap.p,kind)
   b.shell.time=b.shell.wind-1
   shellGround(c,b)
  }
  const f=setup(rank)
  for(const kind of ['wave','overhead','triple']){
   lockMorel(f.b,f.snap.p,kind,1)
   f.b.morel.cue.elapsed=f.b.morel.cue.wind-1
   morelGround(c,f.b)
  }
 }
})
