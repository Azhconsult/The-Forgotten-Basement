import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {create} from '../.generated/combat.js'
import {Campaign} from '../src/campaign.ts'
import {drive} from './casemates-play.mjs'
import {arrange} from '../src/casemates/layouts.ts'
import {geometryFor} from '../src/dungeon-footprints.js'
import {limitDungeonWalk,projectFloor} from '../src/dungeon-walk.js'
import manifest from '../art/casemates/manifest.json' with {type:'json'}
const make=seed=>new Campaign(create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1}),seed,'prison')
test('Casemates · original PNG cuts match both atlas pages',async()=>{
 const root='migration/art/casemates/'
 for(let i=0;i<2;i++){
  const image=await loadImage(root+'atlas'+i+'.png')
  const ctx=createCanvas(image.width,image.height).getContext('2d')
  ctx.drawImage(image,0,0)
  for(const [id,{page,rect:[x,y,w,h]}] of Object.entries(manifest.frames)){
   if(page!==i)continue
   const raw=await loadImage(root+'sprites/'+id+'.png')
   assert.equal(w,raw.width);assert.equal(h,raw.height)
   const check=createCanvas(w,h).getContext('2d');check.drawImage(raw,0,0)
   assert(Buffer.from(ctx.getImageData(x,y,w,h).data).equals(Buffer.from(check.getImageData(0,0,w,h).data)),id)
  }
 }
})
test('Casemates · the same seed reproduces the same room and doors, 3rd floor retains its original theme',()=>{
 const a=make(109),b=make(109)
 a.current.inspect('bend');b.current.inspect('bend')
 assert.deepEqual(a.current.space,b.current.space)
 const g=a.current.space
 assert.equal(g.zones.length,3)
 for(let y=0;y<1080;y+=25)for(let x=0;x<1920;x+=25){
  const q=limitDungeonWalk({x,y},{x,y},[],g)
  assert.equal(q,projectFloor(q,g))
 }
 for(let i=0;i<2;i++){a.current.guardian.s.defeated=true;a.advance()}
 assert.equal(a.current.space.theme,undefined)
 assert.equal(a.current.space.zones,undefined)
})
test('Casemates · pressure plate disables damage, solid blocks survive, bombs break rock, attacks break crates',()=>{
 const c=make(109),r=c.current
 r.inspect('hazard')
 const t=r.traps,p=r.game.snapshot().p
 Object.assign(p,t.tiles.find(q=>q.kind==='plate'));t.tick(r.game)
 assert(!t.disabled)
 Object.assign(p,t.tiles.filter(q=>q.kind==='plate')[1]);t.tick(r.game)
 assert(t.disabled)
 Object.assign(p,t.tiles[0]);for(let n=0;n<160;n++)t.tick(r.game)
 assert.equal(r.game.snapshot().health.hp,5)
 const items=new Map()
 for(let n=0;n<150;n++){
  const g={...geometryFor(r.layout,r.map,r.room.id),type:'fight',hazard:false,seed:n}
  for(const b of arrange(g).blocks)items.set(b.art,b)
 }
 const strike=(id,bomb=false)=>r.debris.strike(r.space,r.drops,items.get(id),bomb)
 strike('stone');assert.equal(items.get('stone').hp,1)
 strike('stone',true);assert.equal(items.get('stone').state,'destroyed')
 strike('pier',true);assert.equal(items.get('pier').state,'intact')
 strike('crate');assert.equal(items.get('crate').state,'damaged')
 strike('crate');strike('crate');assert.equal(items.get('crate').state,'destroyed')
})
test('Casemates · Rogue run with directional movement and real attacks defeats both bosses',()=>{
 const result=drive()
 assert.deepEqual(result.bosses.map(b=>[b.depth,b.id]),[[1,0],[2,1]])
 assert(result.log.at(-1)[2]>0)
})
test('Spike gates require both distinct pads on both floors and stay open on re-entry',()=>{
 for(const level of [1,2]){
  const c=make(28)
  if(level===2)c.inspectSecondFloor()
  const r=c.current
  r.inspect('hazard')
  const {p,actors}=r.game.snapshot(),pads=r.traps.tiles.filter(t=>t.kind==='plate')
  assert.equal(actors.length,0)
  assert.equal(pads.length,2)
  for(let n=0;n<392;n++)r.step()
  assert(!r.room.cleared&&r.space.ports.every(p=>p.state==='shut'))
  assert.equal(r.game.snapshot().health.hp,5)
  Object.assign(p,pads[0]);r.step();r.step()
  assert(!r.room.cleared&&r.space.ports.every(p=>p.state==='shut'))
  Object.assign(p,pads[1]);r.step()
  assert(r.room.cleared&&r.traps.disabled&&r.space.ports.some(p=>p.state==='open'))
  const prev=r.room,paid=r.drops.fights
  r.enter(r.map.rooms[84]);r.enter(prev);r.step()
  assert(r.traps.disabled);assert.equal(r.drops.fights,paid)
 }
})
test('Powder barrel takes two ordinary hits and explodes once after twelve ticks',()=>{
 const r=make(28).current
 let b
 for(let seed=1;seed<150&&!b;seed++)b=arrange({...r.space,type:'fight',hazard:true,seed}).blocks.find(v=>v.art==='barrel')
 assert(b)
 r.debris.blocks(r.space).push(b)
 let explosions=0
 r.game.blast=()=>explosions++
 r.debris.strike(r.space,r.drops,b);assert.equal(b.state,'damaged')
 for(let i=0;i<30;i++)r.step()
 assert.equal(explosions,0)
 r.debris.strike(r.space,r.drops,b)
 for(let i=0;i<11;i++)r.step()
 assert.equal(explosions,0);r.step();assert.equal(explosions,1)
 for(let i=0;i<30;i++)r.step()
 assert.equal(explosions,1)
})
test('All four secret wall orientations open reciprocal rubble breaches only after blast',()=>{
 const sides=new Set()
 for(let seed=0;seed<120&&sides.size<4;seed++){
  const r=make(seed).current,m=r.map
  for(const from of m.near(m.secret).filter(id=>m.main.includes(id))){
   r.enter(m.rooms[from])
   const e=r.space.segments.find(e=>e.cell===from&&from+[-13,1,13,-1][e.side]===m.secret)
   if(!e||sides.has(e.side))continue
   assert.equal(e.state,'wall')
   const pos={x:e.ox+[480,880,480,80][e.side],y:e.oy+[115,285,475,285][e.side]}
   r.bombs.active.push({...pos,age:68});r.step()
   assert(r.space.segments.some(edge=>edge.cell===from&&edge.side===e.side&&edge.breach))
   r.enter(m.rooms[m.secret])
   assert(r.space.segments.some(q=>q.breach&&q.side===(e.side+2)%4))
   sides.add(e.side)
  }
 }
 assert.equal(sides.size,4)
})
test('Walking into a pit returns to safe ground with one half-heart lost and never blocks the route',()=>{
 for(let seed=0;seed<100;seed++){
  const r=make(seed).current
  try{r.inspect('prop-pit')}catch(e){if(!/Missing inspection/.test(e.message))throw e;continue}
  const b=r.debris.blocks(r.space).find(b=>b.art==='pit'),g=r.game,p=g.snapshot().p
  Object.assign(p,{x:b.x-64,y:b.y})
  g.key('d',true)
  for(let n=0;n<40&&!r.space.fallTicks;n++)r.step()
  assert(r.space.fallTicks>0)
  g.key('d',false)
  for(let n=0;n<25;n++)r.step()
  assert.equal(g.snapshot().health.hp,4.5)
  assert(Math.hypot(p.x-b.x,p.y-b.y)>42)
  assert(!r.space.fallTicks)
  return
 }
 assert.fail('No pit found')
})
test('Base walk and preview boost affect movement only. Unlimited mana refills an actual dash',()=>{
 const r=make(28).current,g=r.game,p=g.snapshot().p
 g.key('d',true)
 for(let n=0;n<20;n++)r.step()
 assert(Math.abs(p.x-529)<1)
 r.testing={pace:2,unlimited:true}
 for(let n=0;n<20;n++)r.step()
 assert(Math.abs(p.x-627)<1)
 g.action('smoke')
 assert(g.snapshot().rogue.mana<g.snapshot().rogue.cap)
 r.step()
 assert.equal(g.snapshot().rogue.mana,g.snapshot().rogue.cap)
 assert.equal(make(28).current.testing,undefined)
})
test('No residual debris after 48 ticks',()=>{
 const r=make(109).current
 r.inspect('fight')
 for(const b of r.debris.blocks(r.space))r.debris.strike(r.space,r.drops,b,true)
 for(let i=0;i<55;i++)r.debris.tick(r.space)
 const broken=r.debris.blocks(r.space).filter(b=>b.state==='destroyed')
 assert(broken.length&&broken.every(b=>b.age===48))
})
test('The exit on both prison floors uses the stone stairwell and restores the rendering context',()=>{
 const campaign=make(28)
 for(let level=1;level<=2;level++){
  if(level===2)campaign.inspectSecondFloor()
  const boss=campaign.current.guardian,c=createCanvas(960,540).getContext('2d')
  const seen=[]
  boss.s.defeated=true
  let depth=0
  const save=c.save.bind(c),restore=c.restore.bind(c)
  c.save=()=>{depth++;save()};c.restore=()=>{depth--;restore()}
  boss.art(c,{world091:{},casemates:{ready:true,label:(_,key)=>seen.push(key)}},'ground')
  assert.deepEqual(seen,['stairs'])
  assert.equal(depth,0)
 }
})
