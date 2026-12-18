import test from 'node:test'
import assert from 'node:assert/strict'
import {MorelMotion,morelPose,morelKeys} from '../src/morel-motion.js'
import {morelSeeds,bindMorel,sproutLine,waveTick} from '../src/morel-combat.js'
import {Guardian} from '../src/guardian.js'
import {ArenaTimeline} from '../src/arena-timeline.js'
import {newGuardian} from '../art/dungeon-003/guardian/boss-rules.mjs'
function fight(rank=0,phase=1){
 const b=new Guardian(),snap={actors:[{id:0}],p:{x:240,y:370},health:{},arrows:[]},hits=[]
 b.configure({region:'prison',depth:1},morelSeeds[rank],true)
 assert.equal(b.variant.key,'prison-1-1');assert.equal(b.variant.rank,rank);assert.equal(b.s.hp,rank?111:99)
 bindMorel(b,snap.actors[0])
 if(phase===2)snap.actors[0].hp=b.s.hp/2
 const game={snapshot:()=>snap,guardHit:(n)=>hits.push(n)}
 return {b,snap,hits,tick:()=>b.advanceCampaign(game)}
}
test('morel: isolated curves and planted feet through all eight headings',()=>{
 for(const [name,keys] of Object.entries(morelKeys)){
  assert.deepEqual(morelPose(name,0).slice(1),morelPose(name,2).slice(1))
  for(const key of keys)assert.ok(morelPose(name,key[0]).every((v,i)=>Math.abs(v-key[i])<1e-8))
  for(let i=0;i<=2000;i++){
   const p=morelPose(name,i/1000);assert.ok(p.every(Number.isFinite));assert.equal(p[5]+p[6],0)
  }
 }
 for(let row=0;row<8;row++){
  const s=newGuardian(480,295,99),m=new MorelMotion(s);s.aim=row*Math.PI/4
  for(let i=0;i<120;i++){
   const prev=m.legs.feet.map(f=>({...f}))
   s.x+=Math.cos(s.aim)*1.32;s.y+=Math.sin(s.aim)*1.32;m.update({s})
   assert.ok(m.legs.feet.some((f,j)=>f.x===prev[j].x&&f.y===prev[j].y))
   assert.ok(m.legs.feet.every(f=>Number.isFinite(f.z)&&f.z>=0))
  }
  assert.equal(m.row,row)
 }
})
for(const [rank,seed] of morelSeeds.entries())for(const phase of [1,2])test('morel seed '+seed+' phase '+phase+' complete cycle',()=>{
 const {b,snap,tick}=fight(rank,phase),m=b.morel,log=[],counts={},turns=[],open=[]
 for(let i=0;i<1500&&!m.cycle;i++){
  tick();const q=m.cue
  assert.ok(b.s.x>=90&&b.s.x<=870&&b.s.y>=130&&b.s.y<=463)
  counts[m.stage]=(counts[m.stage]||0)+1
  if(m.stage==='turn'&&m.time===0)turns.push(Math.abs(m.angle-m.startAngle))
  if(m.stage==='window'&&m.time===1)open.push(m.side)
  if(q?.elapsed===0){
   assert.equal(q.side,rank===5&&q.second&&q.kind!=='triple'?m.side:-m.side)
   assert.equal(q.wind,({triple:[43,36,36,29,36,29][rank],overhead:88,wave:q.second?62:76})[q.kind])
   assert.equal(q.recovery,q.kind==='triple'?[26,18,18,15,18,15][rank]:q.kind==='overhead'?52:q.second?41:51)
   log.push({name:q.kind,side:q.side,angle:q.angle,x:q.x,y:q.y,t:b.age})
  }
  if(q){
   const rec=log.at(-1);assert.equal(rec.angle,q.angle);assert.equal(q.x,rec.x);assert.equal(q.y,rec.y)
   if(b.s.state==='active'){
    assert.equal(b.age-rec.t,q.wind)
    if(q.kind==='triple'){
     const shots=snap.arrows.splice(0),h=m.heads.find(h=>h.side===q.side)
     const spread=rank===2?[-32,-16,0,16,32]:rank===4?[-30,-10,10,30]:[-22,0,22]
     assert.equal(shots.length,spread.length)
     for(const [i,a] of shots.entries()){
      assert.ok(Math.hypot(a.x-h.mx,a.y-30-h.my)<1e-6)
      assert.ok(Math.abs((a.a-q.angle)*180/Math.PI-spread[i])<1e-6)
      assert.equal(a.speed,145);assert.equal(a.radius,5);assert.equal(a.damage,.5)
     }
     assert.equal(q.second,q.index>0)
    }
   }
  }
  if(m.bud?.hp>0)assert.equal(snap.actors.length,2)
 }
 assert.equal(m.cycle,1);assert.deepEqual(open,[-1,1])
 assert.equal(counts.open,78);assert.equal(counts.window,384);assert.equal(counts.close,36);assert.equal(counts.rest,85)
 const half=[...Array([2,3,3,4,3,4][rank]).fill('triple'),rank===2?'overhead':'wave',...(phase===2||rank===5?['wave']:[])]
 assert.deepEqual(log.map(r=>r.name),[...half,...half])
 if(rank===1){assert.equal(turns.length,2);assert.ok(turns.every(a=>Math.abs(a-Math.PI/4)<1e-6))}
 if(rank===4){assert.equal(snap.actors.length,2);assert.equal(m.bud.hp,0)}
 if(rank===5){
  let flashes=0
  for(let i=0;i<75;i++){const prev=m.blink;tick();if(!prev&&m.blink)flashes++}
  assert.equal(flashes,2);assert.equal(m.side,1);assert.equal(m.stage,'window')
 }
})
test('morel: only grown mushrooms hurt, a sidestep avoids them and old ground clears',()=>{
 for(const y of [265,295]){
  const m={waves:[sproutLine({x:90,y:295,angle:0,kind:'wave'})]}
  let hits=[]
  for(let t=1;t<=260;t++){
   const p={x:780,y:t>12?Math.max(y,295-(t-12)*105/60):295}
   waveTick(m,{guardHit(){hits.push(t)}},p)
  }
  assert.equal(hits.length,y===265?0:1)
  if(hits.length)assert.ok(hits[0]>160&&hits[0]<185)
  assert.equal(m.waves.length,0)
 }
})
test('morel: deterministic target rewind, death cancels both helper and airborne threats',()=>{
 const timeline=new ArenaTimeline({x:100,y:300})
 for(let i=0;i<620;i++)timeline.next(i,{x:300+i*.1,y:300+Math.sin(i/50)*130})
 let f
 const rewind=t=>{
  timeline.replay(t,()=>{f=fight(4,2)},p=>{Object.assign(f.snap.p,p);f.tick()})
  return JSON.stringify([f.b.s,f.b.morel,f.snap.arrows])
 }
 const golden=rewind(620);rewind(619);assert.equal(rewind(620),golden)
 rewind(106);assert.ok(f.snap.arrows.length&&f.b.morel.bud.hp)
 f.snap.actors[0].hp=0
 const hits=f.hits.length
 for(let i=0;i<190;i++)f.tick()
 assert.ok(f.b.s.defeated);assert.equal(f.snap.arrows.length,0);assert.equal(f.hits.length,hits)
 assert.equal(f.b.morel.bud.hp,0);assert.equal(f.b.morel.cue,null)
})
