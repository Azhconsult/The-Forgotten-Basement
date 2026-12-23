import {installBestiary} from '../src/bestiary/ai.js'
import {test} from 'node:test'
import fs from 'node:fs'
import {createCanvas} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
import {Expedition} from '../src/run.ts'
import {arrivalFor} from '../src/dungeon-walk.js'
const src=fs.readFileSync('migration/.generated/combat.js','utf8')
const agent=fs.readFileSync('fantasy/tests/agent.cjs','utf8').split('tick++){')[1].split('update(1/60)')[0]
// Inject only the original agent's steering into a private simulation. No direct damage.
const create=Function('installBestiary','return '+src.slice(src.indexOf('function create')).replace('return {start,key,clearInput','return {steer(){'+agent+'},start,key,clearInput'))(installBestiary)
function init(singleCell=true){
 const game=create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 game.start('duel')
 game.wear('hood',true)
 game.preset({shape:'orb',motion:'homing',emission:3,elements:['fire']})
 game.settings.speed=180;game.settings.rate=6
 return new Expedition(game,2093922135,singleCell)
}
function fight(run){
 const g=run.game
 assert(!run.room.cleared)
 assert(!run.move(run.room.doors[0]-run.room.id))
 for(let i=0;i<2700&&!run.room.cleared&&!g.snapshot().health.dead;i++){g.steer();run.step()}
 assert(run.room.cleared,'room '+run.room.id+' hp '+g.snapshot().health.hp)
 assert(!g.snapshot().arrows.length&&!g.snapshot().zones.length)
 for(let i=0;i<50;i++)run.step()
}
test('2093922135: travel, fight, unclaimed return, claim once, backtrack, technical end',()=>{
 const run=init(),g=run.game
 assert(!Object.values(g.snapshot().slots).some(Boolean))
 assert.equal(g.settings.speed,105);assert.equal(g.settings.rate,3.9)
 assert.equal(g.config().emission,1);assert.deepEqual(g.config().elements,[])
 const checkpoint=run.checkpoint();checkpoint.rooms.find(r=>r.id===84).doors.length=0
 assert(run.room.doors.length>0)
 const go=d=>{assert(run.move(d),'cannot exit '+run.room.id);const s=g.snapshot();assert(!s.projectiles.length&&!s.zones.length&&!s.arrows.length&&!s.pending)}
 go(1);go(-13);fight(run);go(1)
 const offer=g.inventory().spoils.offer
 assert(offer)
 go(-1);assert(!g.snapshot().actors.length);go(1)
 assert.deepEqual(g.inventory().spoils.offer,offer)
 // The reward is no longer within reach from the reciprocal entrance.
 assert(!run.claim())
 g.key('d',true)
 for(let i=0;i<240&&g.snapshot().p.x<410;i++)run.step()
 g.key('d',false)
 assert(run.claim());assert(!run.claim())
 for(let i=0;i<60;i++)run.step()
 go(-1);go(1)
 assert(!g.inventory().spoils.offer)
 assert.equal(g.inventory().spoils.count,1)
 go(-1);go(-1);fight(run);go(-13);fight(run);go(-1)
 assert(run.ended);assert.equal(run.clears,3)
 assert(!run.move(1))
})
test('real movement, death, reset, deterministic discovery and secret rules',()=>{
 let run=init()
 run.game.key('w',true)
 for(let i=0;i<110;i++)run.step()
 run.game.key('w',false)
 assert.equal(run.room.id,84)
 assert(run.game.snapshot().p.y<115)
 run.use()
 assert.equal(run.room.id,84)
 run.game.key('w',true)
 for(let i=0;i<240&&run.room.id===84;i++)run.step()
 run.game.key('w',false)
 assert.equal(run.room.id,71)
 const {x,y,dir}=run.game.snapshot().p
 assert.deepEqual({x,y,dir},arrivalFor(-13))
 run.game.action('kill')
 for(let i=0;i<110;i++)run.step()
 assert(run.game.snapshot().health.dead)
 assert(!run.move(13))
 run=new Expedition(run.game,run.seed,true)
 assert.equal(run.game.snapshot().health.hp,5)
 assert(!run.map.rooms[71].visited)
 assert(run.move(13,'door'))
 fight(run)
 assert(run.move(1,'red'));assert(run.move(1))
 assert(run.map.rooms[111].discovered);assert(run.move(13))
 assert.equal(run.room.id,111)
 assert(!run.move(-1,'red'))
})

test('all four reciprocal entrances, original start, repeat and no immediate bounce',()=>{
 for(const delta of [-13,1,13,-1]){
  const run=init()
  const pos=()=>{const {x,y,dir}=run.game.snapshot().p;return {x,y,dir}}
  assert.deepEqual(pos(),{x:480,y:285,dir:0})
  assert(run.move(delta))
  assert.deepEqual(pos(),arrivalFor(delta))
  const id=run.room.id
  for(let i=0;i<30;i++)run.step()
  assert.equal(run.room.id,id)
 }
})

test('live composite chamber has reciprocal arrival and continuous traversal across the former cell seam',()=>{
 const run=init(false),g=run.game
 g.key('w',true)
 for(let i=0;i<240&&run.room.id===84;i++)run.step()
 g.key('w',false)
 assert(run.space.members.includes(71));assert.equal(run.space.width,1920);assert.equal(run.space.height,1080)
 const p=run.space.ports.find(q=>q.to===84)
 assert(p);assert.equal(g.snapshot().p.x,p.center);assert.equal(g.snapshot().p.y,p.plane-64)
 // Same real combat bridge; quiet fixture isolates geometry from enemy damage.
 g.enter('quiet',0,false,{x:480,y:285,dir:6},false,run.space)
 g.key('d',true)
 for(let i=0;i<400;i++)g.step(['wall','wall','wall','wall'],run.space)
 g.key('d',false)
 assert(g.snapshot().p.x>960,'hero cannot cross the old internal x=960 seam')
 const cp=run.checkpoint();assert.equal(cp.genVersion,2);assert.equal(cp.currentLogical,run.space.id);assert(cp.footprints.some(r=>r.cols===2&&r.rows===2))
})

test('actual dungeon: incoming health preserved, activation delay, no automatic clear/door heal',()=>{
 const run=init(false),g=run.game
 g.newRun(run.seed,{hp:3.5,shield:.5,dead:false})
 assert.equal(g.snapshot().health.hp,3.5)
 assert.equal(g.snapshot().health.shield,.5)
 assert(run.move(-13))
 assert.equal(g.snapshot().health.hp,3.5)
 const before=g.snapshot().actors.map(a=>[a.x,a.y,a.hp])
 assert(before.length>=4)
 for(let i=0;i<35;i++)run.step()
 assert.deepEqual(g.snapshot().actors.map(a=>[a.x,a.y,a.hp]),before)
 g.complete(0)
 assert.equal(g.snapshot().health.hp,3.5)
 assert.equal(g.snapshot().health.shield,.5)
 g.enter('quiet',0,false,{x:480,y:285,dir:0},false,run.space)
 assert.equal(g.snapshot().health.hp,3.5)
})
test('live treasure: locked from outside, one debit, free backtracking',()=>{
 const r=init(false)
 const t=Object.values(r.map.rooms).find(q=>q.type==='treasure')
 const a=r.map.rooms[t.doors[0]]
 for(const q of Object.values(r.map.rooms))q.cleared=true
 r.enter(a)
 const p=r.space.ports.find(q=>q.to===t.id)
 assert.equal(p.state,'shut')
 assert(!r.travelPort(p.id))
 r.use();assert.equal(r.drops.keys,1)
 const hero=r.game.snapshot().p
 hero[p.axis]=p.inner;hero[p.cross]=p.center
 r.drops.keys=0;r.use();assert(!r.travelPort(p.id))
 r.drops.keys=1;r.use();assert.equal(r.drops.keys,0)
 assert(r.travelPort(p.id));assert(r.travelPort(p.otherPort));assert(r.travelPort(p.id))
})
test('live blocks: blast, normal hit masks, debris, no re-entry respawn',()=>{
 const r=init(false)
 r.move(-13)
 const blocks=r.debris.blocks(r.space)
 assert(blocks.length)
 for(const b of blocks){
  for(let i=0;i<3;i++)r.debris.strike(r.space,r.drops,b)
  assert.equal(b.state==='destroyed',b.damageMask.includes('normal'))
 }
 for(const b of blocks){
  r.explode(b)
  assert.equal(b.state==='destroyed',b.damageMask!=='none')
 }
 const n=r.drops.list(r.space.id).length
 r.enter(r.room)
 for(const b of blocks)r.explode(b)
 assert.equal(r.drops.list(r.space.id).length,n)
 assert.equal(r.debris.blocks(r.space),blocks)
})
test('shop prices, refusal, single debit, shrine choice and return',()=>{
 const r=init(false),g=r.game,d=r.drops
 for(const type of ['shop','shrine']){
  const room=Object.values(r.map.rooms).find(a=>type==='shop'?a.type===type:['pact','altar','curse','choice','exchange'].includes(a.type))
  r.enter(room)
  const stock=r.special.stock.get(room.id)
  assert.equal(stock.length,type==='shop'?3:2)
  const offer=stock.at(-1)
  Object.assign(g.snapshot().p,{x:offer.x,y:offer.y})
  if(type==='shop'){r.use();assert(!offer.sold);d.receive('funds',25);assert(offer.price>=3&&offer.price<=5)}
  const before=d.coins
  r.use();r.use()
  assert(offer.sold);assert.equal(d.coins,before-offer.price)
  if(type==='shrine')assert(stock.every(i=>i.sold))
  r.enter(room);assert.equal(stock,r.special.stock.get(room.id))
 }
})
test('live Q fuse opens both hidden types, reciprocal links, scarlet key spent once',()=>{
 const r=init(false),m=r.map,g=r.game
 for(const q of Object.values(m.rooms))q.cleared=true
 for(const id of [m.secret,m.sup]){
  const a=m.near(id).find(n=>m.main.includes(n))
  r.enter(m.rooms[a])
  const e=r.space.segments.find(e=>e.cell===a&&[-13,1,13,-1][e.side]===id-a)
  const p=g.snapshot().p
  p.x=e.ox+[480,880,480,80][e.side];p.y=e.oy+[115,285,475,285][e.side];p.dir=[4,6,0,2][e.side]
  r.drops.bombs=1;assert(r.plant());assert(!r.plant())
  for(let i=0;i<68;i++)r.step()
  assert(!m.rooms[id].discovered)
  r.step();assert(m.rooms[id].doors.includes(a));assert(m.rooms[a].doors.includes(id))
  r.enter(m.rooms[id])
  for(let i=0;i<60;i++)r.step()
  if(id===m.secret){assert(r.drops.list(id).length>=3);assert(r.drops.list(id).every(q=>q.n===1))}else assert.equal(r.drops.list(id).length,1)
 }
 Object.assign(g.snapshot().p,{x:530,y:270});r.use();r.use();assert.equal(r.special.red,1)
 const via=m.via[0],from=m.near(via).find(i=>m.main.includes(i))
 r.enter(m.rooms[from])
 const edge=r.redEdges().find(e=>e.cell===from&&[-13,1,13,-1][e.side]===via-from)
 Object.assign(g.snapshot().p,{x:edge.ox+[480,880,480,80][edge.side],y:edge.oy+[115,285,475,285][edge.side]})
 r.use();assert.equal(r.special.red,0);r.enter(m.rooms[via])
 assert(r.room.doors.includes(m.ultra));assert.equal(m.near(m.boss).filter(i=>m.rooms[i]).length,1)
})
test('optional trial, two waves separated by 90 ticks, one persistent chest',()=>{
 const r=init(false),g=r.game,t=Object.values(r.map.rooms).find(a=>a.type==='trial')
 r.drops.keys=0;r.enter(t);assert(t.cleared);r.use();assert(r.confirming)
 r.enter(t);assert(!r.confirming);r.use();r.use()
 for(const n of [1,2]){
  assert.equal(r.trial,n);assert(!t.cleared);assert(g.snapshot().actors.length)
  for(const a of g.snapshot().actors){assert(Math.hypot(a.x-480,a.y-285)>=180);a.hp=0}
  r.step()
  if(n===1){assert.equal(r.waitWave,90);for(let i=0;i<90;i++)r.step()}
 }
 assert(t.cleared);r.enter(t)
 const list=r.drops.list(t.id)
 assert.equal(list.length,1);assert(!list[0].locked)
 r.use();for(let i=0;i<24;i++)r.drops.tick(t.id)
 assert(list.length>=6&&list.length<=8);assert(list.every(q=>q.n===1))
})
import {guardianInput} from './guardian-input.mjs'
import {create as createCombat} from '../.generated/combat.js'
function arena(){
 const g=createCombat({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 const r=new Expedition(g,9979)
 r.startGuardianDemo()
 assert.equal(g.snapshot().actors[0].hp,r.guardian.s.maxHp)
 return r
}
test('guardian: holding fire at the west entrance cannot clear the arena',()=>{
 const r=arena(),g=r.game
 g.key('arrowright',true)
 for(let i=0;i<3600&&!g.snapshot().health.dead;i++)r.step()
 assert(g.snapshot().health.dead)
 assert(!r.room.cleared)
 assert.equal(r.drops.list(r.room.id).length,0)
})
test('guardian: dodges, two phases, death delay, backtracking and voluntary portal',()=>{
 const r=arena(),g=r.game,b=r.room
 assert(!r.ended);assert(!b.cleared)
 const gate=r.space.ports[0];assert.equal(gate.state,'shut')
 let dying=0,tick=0,keys=[],phaseAt=0
 const attacks=new Set()
 for(;tick<6000&&!b.cleared;tick++){
  const s=r.guardian.s
  if(tick%3===0){
   const next=guardianInput(s,g.snapshot().p)
   for(const k of keys)if(!next.includes(k))g.key(k,false)
   for(const k of next)if(!keys.includes(k))g.key(k,true)
   keys=next
  }
  r.step()
  if(s.state==='active')attacks.add(s.attack)
  if(s.phase===2&&!phaseAt)phaseAt=tick
  if(s.state==='dying'){dying++;assert(!b.cleared)}
 }
 for(const k of keys)g.key(k,false)
 assert.equal(attacks.size,4)
 assert(tick>=3600&&tick<=6000)
 assert(phaseAt>1200&&tick-phaseAt>1200)
 assert.equal(r.guardian.s.phase,2);assert(r.guardian.s.defeated);assert(dying>=89)
 assert(!r.ended);assert(b.cleared);assert.equal(r.drops.list(b.id).length,1)
 assert(r.travelPort(gate.id));r.enter(b)
 assert.equal(r.drops.list(b.id).length,1)
 Object.assign(g.snapshot().p,{x:348,y:270});r.use()
 assert.equal(r.drops.list(b.id).length,0)
 for(let i=0;i<80;i++)r.step()
 r.enter(b);assert.equal(r.drops.list(b.id).length,0)
 let returned=0;r.leave=()=>returned++
 Object.assign(g.snapshot().p,{x:650,y:270})
 r.use();assert.equal(returned,0);r.use();assert.equal(returned,1)
})
