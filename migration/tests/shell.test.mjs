import test from 'node:test'
import assert from 'node:assert/strict'
import {Guardian} from '../src/guardian.js'
import {bindShell,shellSeeds,armShell,inVent,rushStep,kindle} from '../src/burning-shell.js'
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,[x,y].join(' != '))
function setup(rank=0,phase=1){
 const b=new Guardian(),snap={actors:[{id:0}],p:{x:820,y:295},arrows:[],health:{}},hits=[]
 b.configure({region:'prison',depth:1},shellSeeds[rank],true)
 const {s,shell:m}=b
 assert.equal(b.variant.rank,rank);assert.equal(s.hp,rank?131:117)
 if(phase===2)s.hp=Math.floor(s.maxHp*.5)
 bindShell(b,snap.actors[0])
 const tick=()=>b.advanceCampaign({snapshot:()=>snap,guardHit(n){hits.push(n)}})
 return {s,m,b,snap,hits,tick}
}
for(const rank of shellSeeds.keys())for(const phase of [1,2])test('Shell seed '+shellSeeds[rank]+', phase '+phase+', full heat cycle',()=>{
 const {tick,snap,m,s,b}=setup(rank,phase)
 const stages=[],heat=[0],seen=[],vents=[]
 const fans=[];let cool=0,was,route=0,t0,rushDuration
 for(let i=1;i<1700;i++){
  const ox=s.x,oy=s.y
  tick()
  const gate=snap.actors[0].keeperHurtbox.gate()
  assert.equal(gate,m.stage==='cool'?1:.55)
  if(m.stage==='cool'){cool++;near(s.x,ox);near(s.y,oy)}
  if(m.stage==='route'){route++;assert.ok(Math.hypot(s.x-ox,s.y-oy)<=1.481)}
  if(m.stage==='wind'&&m.time===1){
   stages.push(m.kind)
   if(m.kind==='vent'){
    assert.equal(m.spots.at(-1).age,1)
    assert.equal(m.radius,rank===2?222:186)
    assert.equal(m.wind,rank===2?144:120)
    vents.push(m.dir-Math.atan2(snap.p.y-s.y,snap.p.x-s.x))
   }
  }
  if(m.stage==='active'&&m.time===1){
   if(m.kind!=='vent'&&!m.second){
    if(was&&rank!==3)assert.equal(i-t0,was==='rush'?228-48+rushDuration:180)
    was=m.kind;t0=i
    if(was==='rush')rushDuration=Math.ceil(m.distance/rushStep)
   }
   if(m.kind==='fire'){
    for(const a of snap.arrows.slice(-m.rays.length)){
     near(a.x,s.x+m.pose.mx);near(a.y-30,s.y+m.pose.my)
     assert.equal(a.speed,164);fans.push(a)
    }
   }
  }
  if(m.heat!==heat.at(-1))heat.push(m.heat)
  if(m.runner?.hp>0)seen.push(m.runner.id)
  assert.ok(m.spots.length<=[2,2,2,3,4,8][rank]&&snap.arrows.length<=48&&snap.actors.length<=2)
  snap.arrows.length=0
  if(m.stage==='close')break
 }
 assert.equal(cool,180);assert.equal(s.phase,phase);assert.equal(route,rank===1?83:0)
 assert.deepEqual(heat,[0,1,2,3,4,0]);assert.equal(vents.length,rank===5?2:1)
 assert.equal(Math.sign(vents[0]),phase===1?1:-1)
 if(rank===5)near(vents[0],-vents[1])
 assert.equal(new Set(seen).size,rank===4?1:0)
 assert.equal(stages.filter(v=>v==='stomp').length,1)
 assert.equal(stages.filter(v=>v==='rush').length,2)
 assert.equal(stages.filter(v=>v==='fire').length,rank===3?2:rank===4?0:1)
 assert.deepEqual(fans.map(q=>Math.round((q.a-Math.atan2(snap.p.y-q.y,snap.p.x-q.x))*180/Math.PI)),rank===4?[]:rank===3?[-60,-48,-36,-24,-12,12,24,36,48,60]:[-60,-40,-20,0,20,40,60])
})
test('Shell: runner kill, expiry, full cooldown and death cancel',()=>{
 for(const fate of ['kill','expire']){
  const {m,snap,s,tick}=setup(4)
  for(let i=0;i<600&&!m.runner;i++)tick()
  if(fate==='kill')m.runner.hp=0
  else m.runner.ttl=1
  tick();assert.equal(m.runner.hp,0);assert.equal(m.heat,2)
  for(let i=0;i<300&&m.heat<3;i++)tick()
  assert.equal(m.heat,3)
  snap.actors[0].hp=0
  for(let i=0;i<90;i++)tick()
  assert.equal(s.defeated,true)
  assert.deepEqual([snap.arrows.length,m.spots.length,m.runner.hp],[0,0,0])
 }
})
test('Shell: contact, single swept rush, immobilised lock, wall, gates and shot ceiling',()=>{
 for(const k of ['stomp','rush','fire','vent']){
  const {b,s,m,snap,tick,hits}=setup(2)
  armShell(b,snap.p,k)
  const a=m.dir
  snap.p.x=480+(k==='rush'?110:62)*Math.cos(a);snap.p.y=295+62*Math.sin(a)
  if(k==='fire')snap.arrows.length=47
  if(k==='vent')snap.p.x=800
  for(let i=0;i<m.wind+m.active;i++){
   if(k==='vent'&&i===10)snap.p.x=695
   if(k==='vent'&&i===65)snap.p.x=542
   tick();near(a,m.dir)
  }
  if(k==='fire')assert.equal(snap.arrows.length,48)
  else assert.deepEqual(hits,[k==='vent'?1.5:.5])
  if(k==='rush')near(m.travel,300)
 }
 const {b,s,m,snap,tick}=setup()
 s.x=865;snap.p.x=900
 armShell(b,snap.p,'rush')
 for(let i=0;i<m.wind+1;i++)tick()
 near(s.x,870);near(s.hp,117);assert.equal(m.heat,1)
 for(let i=0;i<36;i++)tick()
 near(s.x,865)
})
test('Shell: no reset on a mid-attack threshold, death clears active spots',()=>{
 const {b,s,m,snap,tick}=setup()
 armShell(b,snap.p,'stomp');snap.actors[0].hp=51
 for(let i=0;i<m.wind+5;i++)tick()
 assert.equal(s.phase,1);assert.equal(m.heat,1)
 for(let i=0;i<60;i++)tick()
 assert.equal(s.phase,2);assert.equal(m.heat,1)
 armShell(b,snap.p,'vent')
 for(let i=0;i<m.wind+3;i++)tick()
 assert.equal(m.spots.length,2)
 snap.actors[0].hp=0;tick()
 assert.equal(m.spots.length,0);assert.equal(s.state,'dying')
})
test('Shell: reachable radial escape at 105/s after 12-tick reaction; sector boundary',()=>{
 for(const [r,t] of [[68,104],[78,104],[186,120],[222,144]]){
  assert.ok((t-12)*105/60>r)
  for(const a of [0,.6,2.4,-3.1]){
   const at=(d,u)=>inVent(d*Math.cos(a+u),d*Math.sin(a+u),a,r)
   assert.ok(at(r,75*Math.PI/180));assert.ok(!at(r+.1,0)&&!at(r,76*Math.PI/180))
  }
 }
})
test('Shell: all eight headings, planted support and repeatable action poses',()=>{
 for(let j=0;j<8;j++){
  const trace=()=>{
   const {s,m,tick,snap}=setup()
   const a=j*Math.PI/4,out=[]
   snap.p={x:s.x+340*Math.cos(a),y:s.y+340*Math.sin(a)}
   for(let i=0;i<1200;i++){
    const prev=m.legs.feet.map(f=>({...f}))
    tick()
    if(i===101)assert.equal(m.row,j)
    for(const [k,f] of m.legs.feet.entries())if(!f.z&&!prev[k].z){near(f.x,prev[k].x);near(f.y,prev[k].y)}
    out.push([s.x,s.y,m.pose.sink,m.pose.lift,m.pose.mx,m.pose.my,m.stage,m.heat])
   }
   return out
  }
  assert.deepEqual(trace(),trace())
 }
})
test('Shell: 90 ticks of compression, 300 units of continuous fast travel',()=>{
 const {tick,s,m,b,snap}=setup()
 armShell(b,snap.p,'rush')
 for(let i=0;i<90;i++){tick();near(s.x,480)}
 for(let i=0;i<48;i++){tick();near(s.x,480+6.25*(i+1))}
 near(m.travel,300)
})
test('Shell: ignitions capture two hero positions, never track, allow walking out',()=>{
 for(const escape of [true,false]){
  const {b,snap,tick,hits,m}=setup()
  armShell(b,snap.p,'vent')
  for(let i=1;i<=kindle;i++){
   tick()
   if(escape&&i>12)snap.p.y+=105/60
   near(m.spots[0].y,295)
   assert.equal(hits.length,0)
  }
  tick();assert.equal(hits.length,escape?0:1)
  snap.p.x=685
  while(m.time<55)tick()
  assert.deepEqual(m.spots.map(p=>p.x),[820,685])
  snap.p.x=780;tick()
  assert.deepEqual(m.spots.map(p=>p.x),[820,685])
 }
})
test('Shell: ring has open lanes, reaches opposite wall and leaves the impact gradually',()=>{
 for(const heat of [0,3]){
  const {b,m,s,snap,tick,hits}=setup()
  m.heat=heat;armShell(b,snap.p,'stomp')
  for(let i=0;i<104;i++)tick()
  assert.equal(snap.arrows.length,0)
  tick()
  const shots=snap.arrows
  assert.equal(hits.length,0)
  assert.equal(shots.length,heat?18:14)
  for(const [i,a] of shots.entries()){
   assert.ok(a.shell&&a.remaining>=940&&a.speed===143)
   near(Math.hypot(a.x-s.x,a.y-s.y),38)
   if(i)near(a.a-shots[i-1].a,2*Math.PI/shots.length)
  }
  assert.ok(125*Math.sin(Math.PI/shots.length)>17)
 }
})
test('Shell: vent reaches a distant hero only when the flames arrive',()=>{
 const {b,snap,tick,hits,m}=setup()
 armShell(b,snap.p,'vent')
 for(let j=0;j<m.wind;j++){if(j===10)snap.p.x=690;if(j===66)snap.p.x=751;tick()}
 snap.p.x=646
 for(let j=0;j<20;j++)tick()
 assert.equal(hits.length,0)
 for(let j=20;j<36;j++)tick()
 assert.deepEqual(hits,[1])
})
