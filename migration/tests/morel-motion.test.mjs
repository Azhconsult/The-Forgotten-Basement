import test from 'node:test'
import assert from 'node:assert/strict'
import {MorelMotion,morelPose,morelKeys} from '../src/morel-motion.js'
import {morelSeeds,bindMorel,morelStrike} from '../src/morel-combat.js'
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
   assert.equal(q.side,rank===5&&q.second?m.side:-m.side)
   assert.equal(q.wind,({triple:60,overhead:96,head:q.second?54:84})[q.kind])
   assert.equal(q.recovery,q.kind==='triple'?48:q.second?42:60)
   log.push({name:q.kind,side:q.side,angle:q.angle,x:q.x,y:q.y,t:b.age})
  }
  if(q){
   const rec=log.at(-1);assert.equal(rec.angle,q.angle);assert.equal(q.x,rec.x);assert.equal(q.y,rec.y)
   if(b.s.state==='active'){
    assert.equal(b.age-rec.t,q.wind)
    if(q.kind==='triple'){
     const shots=snap.arrows.splice(0),h=m.heads.find(h=>h.side===q.side)
     assert.equal(shots.length,3)
     for(const [i,a] of shots.entries()){
      assert.ok(Math.hypot(a.x-h.mx,a.y-30-h.my)<1e-6)
      assert.ok(Math.abs((a.a-q.angle)*180/Math.PI-22*(i-1))<1e-6)
      assert.equal(a.speed,145);assert.equal(a.radius,5);assert.equal(a.damage,.5)
     }
     if(q.second)assert.ok(Math.abs(q.angle-Math.atan2(snap.p.y-30-q.y,snap.p.x-q.x)-Math.PI/12)<1e-6)
    }
   }
  }
  if(m.bud?.hp>0)assert.equal(snap.actors.length,2)
 }
 assert.equal(m.cycle,1);assert.deepEqual(open,[-1,1])
 assert.equal(counts.open,78);assert.equal(counts.window,384);assert.equal(counts.close,36);assert.equal(counts.rest,150)
 const half=['triple',...(rank===3?['triple']:[]),rank===2?'overhead':'head',...(phase===2||rank===5?['head']:[])]
 assert.deepEqual(log.map(r=>r.name),[...half,...half])
 if(rank===1){assert.equal(turns.length,2);assert.ok(turns.every(a=>Math.abs(a-Math.PI/4)<1e-6))}
 if(rank===4){assert.equal(snap.actors.length,2);assert.equal(m.bud.hp,0)}
 if(rank===5){
  let flashes=0
  for(let i=0;i<75;i++){const prev=m.blink;tick();if(!prev&&m.blink)flashes++}
  assert.equal(flashes,2);assert.equal(m.side,1);assert.equal(m.stage,'window')
 }
})
test('morel: slow walk at 105/s clears locked sectors and overhead even after 12 ticks of reaction',()=>{
 for(const [kind,r,wind,degrees] of [['head',166,84,63],['head',166,84,73],['head',127,54,49],['overhead',86,96,180]]){
  const q={x:0,y:0,r,angle:0,kind,half:degrees*Math.PI/180}
  assert.ok(morelStrike(q,{x:r,y:0}));assert.ok(!morelStrike(q,{x:r+.1,y:0}))
  for(let x=0;x<=r;x++){
   const d=105*(wind-12)/60
   const moves=Array.from({length:8},(_,i)=>i*Math.PI/4)
   assert.ok(moves.some(a=>!morelStrike(q,{x:x+d*Math.cos(a),y:d*Math.sin(a)})))
  }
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
