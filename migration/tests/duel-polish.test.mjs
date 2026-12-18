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
  assert.equal(b.morel.waves.length,[1,2,2,3,3,5][rank])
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
  if(q){
   assert.deepEqual([q.x,q.y],locked.slice(0,2))
   if(q.kind==='triple')near(q.angle,locked[2])
   else if(q.elapsed===q.wind)near(q.angle,Math.atan2(snap.p.y-q.y,snap.p.x-q.x))
  }
  if(q?.elapsed===q?.wind&&q?.kind==='triple'){
   const h=m.heads.find(h=>h.side===q.side)
   for(const a of snap.arrows){near(h.mx,a.x);near(h.my,a.y-30)}
  }
  snap.arrows.length=0
  if(m.cycle===1)break
 }
 assert.equal(m.cycle,1)
 assert.equal(shield,rank===4);assert.equal(blink,rank===5);assert.equal(turned,rank===1)
 assert.equal(actions.filter(([k])=>k==='triple').length,[6,6,6,6,8,10][rank])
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
     assert.equal(m.spots.at(-1).age,1);burst++
     near(m.spots.at(-1).x,snap.p.x);near(m.spots.at(-1).y,snap.p.y)
    }
   }
   assert.ok(m.spots.length<=[2,2,2,3,4,8][rank]&&snap.actors.length<=2)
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
test('Morel: escalating salvos, three distinct beats per cascade, no retarget between beats',()=>{
 const beats=[[[3],[3],[3]],[[4],[4],[4]],[[3],[2,2,2],[3]],[[2,2,2],[2,2,2],[2,2,2]],
  [[1,2,2],[2,2,1],[1,2,2],[2,2,1]],[[2,2,2],[2,2,1],[2,2,2],[1,2,2],[2,2,2]]]
 for(const rank of morelSeeds.keys()){
  const {tick,b,snap}=setup(rank)
  const series=[]
  for(let i=0;i<300;i++){
   tick()
   const q=b.morel.cue
   if(q?.kind!=='triple')continue
   if(!q.elapsed){series.push([]);snap.p.y=420-snap.p.y/2}
   if(!snap.arrows.length)continue
   const emitted=series.at(-1),angles=snap.arrows.splice(0).map(a=>a.a)
   assert.equal(q.elapsed-q.wind,6*emitted.length)
   emitted.push(angles)
   assert.equal(new Set(emitted.flat()).size,emitted.flat().length)
  }
  assert.deepEqual(series.map(s=>s.map(a=>a.length)),beats[rank])
 }
})
test('Morel: delayed waves and diverging fans grow by distance with the same footprint for hits',async()=>{
 const {waveTick,sproutRadius}=await import('../src/morel-combat.js')
 for(const rank of morelSeeds.keys()){
  const {b,snap}=setup(rank),m=b.morel
  b.s.x=100
  lockMorel(b,snap.p,'wave',1)
  growWave(m,m.cue)
  assert.deepEqual(m.waves.map(w=>Math.abs(w.age)),[[0],[0,32],[0,21],[0,18,36],[0,0,0],[0,0,0,0,0]][rank])
  for(const w of m.waves){
   for(const [i,n] of w.nodes.entries()){
    if(i)assert.ok(n.r>w.nodes[i-1].r)
    assert.equal(sproutRadius(9,n.r),n.r)
   }
  }
  const line=m.waves.find(w=>w.nodes.at(-1).x>890)
  assert.ok(line.nodes.at(-1).r>2*line.nodes[0].r)
  for(const n of [line.nodes[0],line.nodes.at(-1)])for(const delta of [-.01,.01]){
   let hits=0
   waveTick({waves:[{nodes:[n],age:n.birth+10,until:n.birth+36}]},{guardHit(){hits++}},{x:n.x,y:n.y+n.r+delta})
   assert.equal(hits,delta<0?1:0)
  }
 }
})
test('Shell: distinguish the six stomp patterns by timing, direction and origin',()=>{
 for(const rank of shellSeeds.keys()){
  const {b,snap,tick}=setup(rank,true),m=b.shell,bursts=[]
  armShell(b,snap.p,'stomp')
  for(let i=-m.wind;i<=60;i++){
   tick()
   const shots=snap.arrows.splice(0)
   if(!shots.length)continue
   bursts.push([i,shots.length])
   assert.ok(i>=0&&shots.every(a=>a.speed===143&&a.damage===.5&&a.radius===6))
   if(rank===4){
    for(const [j,a] of shots.entries())near(a.x-Math.cos(a.a)*14,b.s.x+(j<10?-1:1)*m.separation)
   }else{
    const shift=rank===3?i/42:rank===5?i/66:i?.5:0
    near(shots[0].a,m.dir+shift*2*Math.PI/shots.length)
   }
  }
  assert.deepEqual(bursts,[[[0,14]],[[0,10],[28,10]],[[0,16]],[[0,4],[7,4],[14,4],[21,4],[28,4],[35,4]],[[0,20]],[[0,8],[22,8],[44,8]]][rank])
  assert.equal(m.heat,1)
 }
})
test('Shell: all charges emit increasingly dense pairs along the travelled path',()=>{
 for(const rank of shellSeeds.keys()){
  const {b,snap,tick}=setup(rank,true)
  armShell(b,snap.p,'rush')
  const times=[]
  for(let i=-b.shell.wind;i<48;i++){
   tick()
   if(!snap.arrows.length)continue
   times.push(i)
   const [l,r]=snap.arrows.splice(0)
   near(r.a-l.a,Math.PI);near(r.a-b.shell.dir,Math.PI/2)
   near(Math.hypot(l.x-b.s.x,l.y-b.s.y),22)
  }
  assert.deepEqual(times,[[12,36],[7,23,39],[5,15,25,35,45],[4,14,24,34,44],[4,12,20,28,36,44],[3,10,17,24,31,38,45]][rank])
 }
})
test('Shell: intercepting the courier prevents its delayed ring',()=>{
 for(const block of [true,false]){
  const {b,snap,tick}=setup(4,true),m=b.shell
  const pulses=[]
  for(let i=0;i<650;i++){
   tick()
   if(block&&m.runner)m.runner.hp=0
   if(snap.arrows.length===12)pulses.push(m.age)
   snap.arrows.length=0
  }
  assert.deepEqual(pulses,block?[]:[m.delivered+21])
 }
})
test('Shell: the shoulders and shell rock out of phase on fixed feet, then settle',()=>{
 for(const rank of shellSeeds.keys()){
  const {b,snap,tick}=setup(rank,true),m=b.shell,trace=[]
  armShell(b,snap.p,'vent',rank===5)
  for(let i=0;i<m.wind+m.active;i++)tick()
  const feet=()=>m.legs.feet.map(f=>[f.x,f.y,f.z]),planted=feet()
  for(let i=0;i<180;i++){
   tick()
   assert.equal(m.stage,'cool')
   assert.deepEqual(feet(),planted)
   trace.push(m.pose.sway)
   if(i===31)assert.ok(m.pose.lag>.3&&m.pose.sway<0)
  }
  assert.ok(Math.max(...trace)>.85&&Math.min(...trace)<-.85)
  near(trace.at(-1),0);near(m.pose.lag,0)
  tick();assert.equal(m.stage,'close')
 }
})
test('Morel: each delayed line takes a new bearing without bending the live lines',async()=>{
 const {waveTick}=await import('../src/morel-combat.js')
 for(const rank of [1,2,3]){
  const {b,snap}=setup(rank),m=b.morel
  lockMorel(b,snap.p,'wave',1)
  const q=m.cue
  growWave(m,q)
  const directions=[0,Math.PI/2,Math.PI]
  const starts=m.waves.map(w=>-w.age)
  q.angle=0
  for(let i=1;i<=44;i++){
   const j=i<=starts[1]?1:2,a=directions[j]
   waveTick(m,{guardHit(){}},{x:q.x+150*Math.cos(a),y:q.y+150*Math.sin(a)})
   for(const [k,w] of m.waves.entries()){
    if(i<starts[k])continue
    const n=w.nodes.at(-1),angle=k?directions[k]:Math.atan2(snap.p.y-q.y,snap.p.x-q.x)
    near(Math.atan2(n.y-q.y,n.x-q.x),angle)
   }
  }
 }
})
test('Shell: higher ranks ignite extra ground at distinct hero positions with a full escape delay',()=>{
 for(let rank=0;rank<6;rank++){
  const {b,tick,snap}=setup(rank,true),m=b.shell
  armShell(b,snap.p,'vent')
  const sources=[]
  for(let i=0;i<148;i++){
   snap.p.x=140+i*2
   tick()
   if(m.spots.at(-1)?.age===1)sources.push(snap.p.x)
   for(const [j,w] of m.spots.entries()){
    near(w.x,sources[j])
    assert.equal(w.ttl+w.age,214)
   }
  }
  assert.equal(sources.length,[2,2,2,3,4,5][rank])
 }
})
test('Duo: painted meteor and seed use champion pigment, warm amber remains unchanged',async()=>{
 const {createCanvas,loadImage}=await import('@napi-rs/canvas')
 const {shotPalette}=await import('../src/duel-fx.js')
 const image=await loadImage('migration/art/095/duel-fx/atlas.png')
 const previous=globalThis.document
 try{
  globalThis.document={createElement:()=>createCanvas(1,1)}
  assert.equal(shotPalette(image,0),image)
  assert.equal(shotPalette(image,3),image)
  for(const rank of [1,2,4,5]){
   const atlas=shotPalette(image,rank)
   assert.equal(atlas,shotPalette(image,rank))
   for(let j=0;j<2;j++){
    const data=atlas.getContext('2d').getImageData(0,160*j,480,160).data
    let tinted=0
    for(let i=0;i<data.length;i+=4){
     const r=data[i],g=data[i+1],b=data[i+2]
     if(data[i+3]<120)continue
     if(rank===1?b>g&&g>r+55:rank===2?r>g+55&&r>b+55:rank===4?g>b&&b>r+45:b>r&&r>g+35)tinted++
    }
    assert.ok(tinted>1000,'rank '+rank+' strip '+j)
   }
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
})
