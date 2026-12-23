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
 assert.equal(pool.length,38)
 assert.deepEqual(Object.keys(sheet.frames).sort(),[...new Set(Object.values(species).map(s=>s.art??s.id))].sort())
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
  assert(new Set(roster.map(s=>s.id)).size<=2)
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
  const approach=k.family===6||k.skill==='fan'||k.skill==='bolt'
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

test('Silk catches once, slows walking by 65%, permits escape and expires',()=>{
 const {r,g}=gameFor(species.cen050)
 const advance=n=>{for(let i=0;i<n;i++)r.step()}
 for(let i=0;i<420&&g.snapshot().silk!==1;i++)r.step()
 const s=g.snapshot(),p=s.p
 assert.equal(s.silk,1)
 const x=p.x
 g.key('d',true);advance(7)
 assert.equal(p.x,x)
 advance(5)
 const from=p.x
 advance(10)
 assert.equal(g.snapshot().silk,.65)
 assert(Math.abs(p.x-from-10*105*1.4*.35/60)<1e-5)
 advance(64)
 assert.equal(g.snapshot().silk,undefined)
 const free=p.x
 advance(5)
 assert(Math.abs(p.x-free-5*105*1.4/60)<1e-5)
 g.key('d',false)
 advance(110)
 assert(!g.snapshot().zones.includes(s.zones[0]))
})
test('Sporebearer eruptions stay fixed for 84 ticks and can be dodged on foot',()=>{
 for(const escape of [true,false]){
  const {g,r}=gameFor(species.cen020,106)
  r.inspect('boss')
  const b=r.guardian.s
  for(let i=0;i<460&&!(b.attack==='roots'&&b.state==='windup');i++)r.step()
  assert.equal(r.guardian.variant.key,'prison-1-2')
  assert.equal(b.ticks,84)
  const sites=structuredClone(b.targets),hp=g.snapshot().health.hp
  assert.equal(sites.length,3)
  for(let i=0;i<86;i++){
   if(escape&&i===54)g.key('w',true)
   r.step()
   assert.deepEqual(b.targets,sites)
  }
  assert.equal(g.snapshot().actors.filter(a=>a.type==='runner').length,2)
  assert.equal(g.snapshot().health.hp===hp,escape)
 }
})
test('Flock holds a compact formation, dives in sequence and replaces its leader',()=>{
 const {g,r}=gameFor(species.cen011)
 const squad=g.snapshot().actors
 assert.equal(squad.length,5)
 assert(squad.every(a=>Math.hypot(a.x-squad[0].x,a.y-squad[0].y)<130))
 const launches=new Map()
 for(let i=0;i<240;i++){
  r.step()
  for(const a of squad)if(a.phase==='active'&&!launches.has(a))launches.set(a,i)
 }
 assert.equal(launches.size,5)
 const ticks=[...launches.values()]
 assert(ticks.slice(1).every((t,i)=>t-ticks[i]>=13))
 const lead=squad[0]
 Object.assign(lead,{x:200,y:220})
 g.blast(lead.x,lead.y)
 const follower=squad.find(a=>a.hp>0)
 const old=follower.attacks
 for(let i=0;i<330;i++)r.step()
 assert(follower.attacks>old)
})
test('Every animated actor has a defined clip, monotone gait and deterministic rendering samples',async()=>{
 const {sampleMotion,advanceMotion}=await import('../src/bestiary/motion.js')
 for(const s of Object.values(species)){
  const w={id:1,type:s.id,spec:s,x:140,y:160,angle:0,hp:s.hp,phase:'chase',age:0,wind:s.wind||1}
  let distance=0
  for(let i=0;i<180;i++){
   w.angle=i<50?0:Math.PI
   if(i<70)w.x+=Math.cos(w.angle)
   w.phase=i<70?'chase':i<100?'windup':i<130?'active':'recovery'
   w.age=i<70?i/60:((i-70)%30)/30*(w.phase==='windup'?w.wind:s.active||1)
   advanceMotion(w,i/60)
   assert(w.motion.step>=distance)
   distance=w.motion.step
   const snapshot=structuredClone(w),sample=sampleMotion(w)
   assert.deepEqual(sampleMotion(w),sample)
   assert.deepEqual(snapshot,w)
   assert(sheet.frames[s.art??s.id][sample.pose],s.id)
   assert([sample.pitch,sample.size,sample.lift,sample.ax,sample.ay].every(Number.isFinite),s.id)
  }
 }
})
test('No targeting guides during windup. New ranged forms fire real shots',async()=>{
 const {paintGround}=await import('../src/bestiary/paint.js')
 const ctx={save(){},restore(){}}
 for(const s of pool){
  const {g,r,w}=gameFor(s)
  paintGround(ctx,{actors:[{...w,phase:'windup'}]},[])
  if(!['cen012','cen013','cen022','cen040','cen062','cen072','cen092','cen120'].includes(s.id))continue
  let fired=false
  for(let i=0;i<720&&!fired;i++){
   r.step()
   fired=g.snapshot().arrows.some(arrow=>arrow.spore&&arrow.damage>0)
  }
  assert(fired,s.id)
 }
})

test('Blue fly contact costs half a heart without a shot. No stacking or damage from a corpse',()=>{
 const {g,r,w}=gameFor(species.cen012,34)
 for(let i=0;i<45;i++)r.step()
 const {p,health}=g.snapshot(),initial=health.hp
 Object.assign(w,{x:p.x+22,y:p.y,phase:'windup',age:0,wind:.62})
 r.step()
 assert.equal(g.snapshot().health.hp,initial)
 w.x=p.x+21
 r.step()
 assert.equal(w.contacts,1)
 assert.equal(g.snapshot().health.hp,initial-.5)
 for(let i=0;i<20;i++){
  w.x=p.x;w.y=p.y
  r.step()
  assert.equal(g.snapshot().arrows.length,0)
  assert.equal(g.snapshot().health.hp,initial-.5)
 }
 w.hp=0
 for(let i=0;i<110;i++){w.x=p.x;w.y=p.y;r.step()}
 assert.equal(w.contacts,1)
 assert.equal(g.snapshot().health.hp,initial-.5)
})
test('CEN09 head plants, tail pushes, the wave stops at rest and bends follow a bounded path',async()=>{
 const {advanceMotion}=await import('../src/bestiary/motion.js')
 for(const spec of Object.values(species).filter(s=>s.family===9)){
  const w={spec,type:spec.id,id:0,angle:0,x:0,y:0,phase:'chase',hp:1,age:0}
  const step=i=>advanceMotion(w,i/60)
  let plant=false,push=false,head,tail
  for(let i=0;i<180;i++){
   w.x=i;step(i)
   const {joints,path}=w.motion.crawl
   assert(path.length<=88&&joints.length>=4)
   const a=joints[0].x,b=joints.at(-1).x
   if(i>30){
    if(a-head<.12&&b-tail>1.1)plant=true
    if(b-tail<.12&&a-head>1.1)push=true
   }
   head=a;tail=b
  }
  assert(plant&&push,spec.id)
  for(let i=180;i<189;i++){w.angle=Math.PI/2;w.y++;step(i)}
  const {joints,length}=w.motion.crawl
  assert(joints.at(-1).y<w.y-3,spec.id)
  for(let i=189;i<260;i++)step(i)
  assert.equal(w.motion.crawl.length,length)
  assert(joints.every(q=>q.drive<1e-5))
  for(let i=260;i<360;i++){
   w.angle=i<310?Math.PI/2:-Math.PI/2
   w.y+=Math.sign(Math.sin(w.angle));step(i)
   for(let j=1;j<joints.length;j++){
    const a=joints[j-1],b=joints[j]
    assert(Math.hypot(a.x-b.x,a.y-a.lift-b.y+b.lift)<.4*(a.width+b.width))
   }
  }
 }
})
