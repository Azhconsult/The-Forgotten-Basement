import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Campaign,Recovery,Purse} from '../src/campaign.ts'
import {create} from '../.generated/combat.js'
import {createCanvas} from '@napi-rs/canvas'
function game(){return create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})}
test('income, remaining cash, failed receipt and single settlement',()=>{
 const p=new Purse()
 assert(!p.reward('buy',-1));p.reward('a',23);assert.equal(p.transferable,5)
 p.reward('b',-20);assert.equal(p.transferable,3)
 assert(!p.settle(()=>false));let paid=0
 assert(p.settle(n=>!!(paid+=n)));assert(!p.settle(()=>true));assert.equal(paid,3)
})
test('outside recovery survives reload and expires at 60 seconds',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}
 new Recovery(storage).outside(100)
 const r=new Recovery(storage)
 assert.equal(r.remaining(100),60);assert.equal(r.remaining(60099),1);assert.equal(r.remaining(60100),0)
})
for(const region of ['prison','garden'])test(region+' five maps, gates, carryover and loss',()=>{
 const g=game(),c=new Campaign(g,705,region),maps=new Set()
 const d=c.current.drops
 assert.deepEqual([d.keys,d.bombs,d.coins],[0,0,0])
 d.keys=2;d.bombs=3;d.receive('a',32)
 assert(g.grantDrop('IT-011'))
 for(let i=1;i<=5;i++){
  const r=c.current
  assert.equal(c.floor,i);maps.add(r.seed)
  assert.deepEqual([r.drops.keys,r.drops.bombs,r.drops.coins],[2,3,32])
  assert(g.inventory().owned.includes('IT-011'))
  assert(!c.advance());r.guardian.s.defeated=true
  assert.equal(c.advance(),i<5)
 }
 assert.equal(maps.size,5)
 const restart=new Campaign(g,900,region)
 assert.equal(restart.purse.coins,0);assert.equal(g.inventory().owned.length,0)
})
import {rosterFor} from '../src/dungeon-encounters.js'
test('thematic floor pools, split, contact and real pursuit',()=>{
 for(let i=1;i<=5;i++){
  const ids=r=>rosterFor(r,i).map(q=>q.id)
  assert(ids('garden').includes('gnat')&&ids('prison').includes('gnat'))
  assert(!ids('prison').some(id=>['EN01','EN02'].includes(id)))
 }
 const g=game(),r=new Campaign(g,705,'prison').current
 g.summon('nest',600,270);g.blast(600,270)
 const children=g.snapshot().actors.filter(a=>a.type==='runner')
 assert.equal(children.length,2)
 const x=children[0].x
 for(let i=0;i<100;i++)r.step()
 assert(children[0].x<x)
 r.startGuardianDemo()
 const {p,health}=g.snapshot()
 Object.assign(p,{x:480,y:295});r.step();assert(g.snapshot().health.hp<health.hp)
 Object.assign(r.guardian.s,{state:'windup',ticks:1,attack:'roots',targets:[{x:350,y:260},{x:260,y:350},{x:600,y:340}]})
 r.step();assert(g.snapshot().actors.length>=3)
})
import {selectBoss,weights} from '../src/boss-pool.js'
test('stable boss rarity, champions and final source of corruption',()=>{
 for(const r of ['prison','garden']){
  const count=weights.map(()=>0),variants=new Set()
  for(let i=0;i<10000;i++){
   const b=selectBoss(i,r,1)
   assert.deepEqual(b,selectBoss(i,r,1))
   count[b.id]++;variants.add(b.id+':'+b.rank)
   assert(selectBoss(i,'garden',5).final)
  }
  assert.equal(variants.size,30)
  count.forEach((v,i)=>assert(Math.abs(v-weights[i]*100)<160))
 }
})
test('traps are telegraphed, reachable, active only in combat and clear on exit',()=>{
 for(const region of ['prison','garden']){
  const g=game(),r=new Campaign(g,1716,region).current
  const room=r.layout.rooms[[...r.hazardRooms][0]]
  r.enter(r.map.rooms[room.anchor]);assert(r.traps.tiles.length)
  const tile=r.traps.tiles[0];Object.assign(g.snapshot().p,tile)
  for(let i=0;i<127;i++)r.traps.tick(g)
  assert.equal(g.snapshot().health.hp,5)
  r.traps.tick(g);assert.equal(g.snapshot().health.hp,4.5)
  r.enter(r.map.rooms[84]);assert.equal(r.traps.tiles.length,0)
 }
})
import {styles,applyStyle} from '../src/loadouts.ts'
test('eight starting builds, human and troll, shared rewards',()=>{
 for(const [i,[,shape,element,rate]] of styles.entries()){
  const g=game()
  for(const fit of ['human','troll']){
   new Campaign(g,701,'garden');applyStyle(g,i,fit)
   assert.equal(g.config().shape,shape)
   assert.deepEqual(g.config().elements,element?[element]:[])
   assert.equal(g.settings.rate,rate)
   assert.equal(!!g.snapshot().health.shield,fit==='troll')
  }
 }
 for(let i=101;i<=113;i++){
  const g=game(),c=new Campaign(g,701,'prison'),id='IT-'+i
  assert(g.catalog.some(q=>q.id===id&&q.pools.includes('treasure')))
  const d=c.current.drops
  assert(d.receive('item',0,id,()=>g.grantDrop(id)))
  assert(g.inventory().owned.includes(id))
  assert.equal(d.keys,i===104?2:0)
 }
})
test('hazards pay once and the fifteenth relic does not lock the next treasure',()=>{
 const g=game(),c=new Campaign(g,1716,'garden'),r=c.current
 const room=r.layout.rooms[[...r.hazardRooms][0]]
 r.enter(r.map.rooms[room.anchor])
 for(const a of g.snapshot().actors)a.hp=0
 r.step()
 const list=r.drops.list(room.id)
 assert.equal(list.length,1);assert.equal(list[0].kind,'key')
 r.enter(r.map.rooms[room.anchor]);r.step()
 assert.equal(list.length,1)
 for(const i of [1,2,3,4,11,12,13,16,21,22,23,24,25,31]){
  assert(g.grantDrop('IT-'+String(i).padStart(3,'0')))
  for(let n=0;n<100;n++)r.step()
 }
 r.guardian.s.defeated=true;c.advance()
 const next=c.current
 next.enter(Object.values(next.map.rooms).find(q=>q.type==='treasure'))
 Object.assign(g.snapshot().p,{x:430,y:276})
 next.drops.keys=1;assert(next.claim())
})
test('pollen expands, crown fires curved spores and switches rotation',()=>{
 const g=game(),c=new Campaign(g,810,'garden')
 for(let i=1;i<5;i++){c.current.guardian.s.defeated=true;c.advance()}
 const r=c.current
 r.startGuardianDemo()
 const s=r.guardian.s
 for(const phase of [1,2]){
  g.snapshot().arrows.length=0
  Object.assign(s,{phase,state:'windup',ticks:1,attack:'roots',targets:[]})
  r.step()
  const shots=g.snapshot().arrows
  assert.equal(shots.length,12)
  const angle=shots[0].a
  r.step();assert.equal(Math.sign(shots[0].a-angle),phase===1?1:-1)
 }
 r.traps.garden=true;r.traps.clock=128;assert.equal(r.traps.radius,30)
 r.traps.clock=155;assert.equal(r.traps.radius,50)
})
import {blankLedger,recordVictory,validLedger,discoveries} from '../src/chronicle.ts'
test('ledger is bounded, deduplicates encounters and covers thirteen future unlocks',()=>{
 const l=blankLedger()
 for(const region of ['prison','garden'])for(let id=0;id<5;id++)for(let rank=0;rank<=5;rank++){
  recordVictory(l,{region,id,rank});recordVictory(l,{region,id,rank})
 }
 assert(validLedger(l));assert.equal(discoveries(l).length,13)
 assert.deepEqual(l.prison,[63,63,63,63,63])
 l.prison[1]=64;assert(!validLedger(l))
})
test('every class can defeat a live guardian with its own projectiles',()=>{
 // Controlled DPS fixture: auto-line-up and heal the hero. Never touch target HP.
 for(const [index,[name]] of styles.entries()){
  const g=game(),r=new Campaign(g,705,'prison').current
  applyStyle(g,index,'human')
  r.startGuardianDemo()
  const {p,actors}=g.snapshot()
  for(let n=0;n<9000&&!r.guardian.s.defeated;n++){
   const target=actors[0],left=target.x<164
   p.x=left?target.x+170:Math.max(83,target.x-160)
   p.y=target.y
   g.key('arrowright',!left);g.key('arrowleft',left)
   g.healDrop(5);r.step()
  }
  assert(r.guardian.s.defeated,name)
  assert(g.snapshot().hits>0&&g.snapshot().shots>0)
  assert.equal(r.drops.list(r.space.id).filter(d=>d.id==='guardian').length,1)
 }
})
import {FloorTalent} from '../src/loadouts.ts'
test('talents trigger once under the class condition and refresh on new floors',()=>{
 for(let style=0;style<8;style++){
  const t=new FloorTalent(),calls=[]
  t.style=style
  const g={snapshot:()=>({health:{hp:2}}),action:a=>calls.push(a),healDrop:n=>calls.push(n)}
  for(let n=0;n<6;n++)t.onWin(g,n===3,(kind,count)=>calls.push([kind,count]))
  if(style===0||style===7){assert(t.consume(style));assert(!t.consume(style))}
  assert.deepEqual(calls,[[],[['bomb',1]],['refill'],['shield'],[['coin',2]],[.5],[1],[]][style])
  assert(t.used)
 }
 const c=new Campaign(game(),705,'prison')
 c.current.talent.used=true;c.current.guardian.s.defeated=true;c.advance()
 assert(!c.current.talent.used)
})
test('a key is never mandatory to reach the boss across 1000 campaign maps',()=>{
 const g=game()
 for(let seed=0;seed<1000;seed++){
  const r=new Campaign(g,seed,seed%2?'prison':'garden').current
  const seen=new Set([84])
  for(const id of seen)for(const to of r.map.rooms[id].doors)if(r.lockId(id,to)===undefined)seen.add(to)
  assert(seen.has(r.map.boss),'seed '+seed)
 }
})
test('seed 3 keeps the corridor open and charges only for a successful pickup',()=>{
 for(const style of [0,1]){
  const r=new Campaign(game(),3,'prison').current
  r.talent.style=style;r.enter(r.map.rooms[83])
  assert(r.space.ports.every(p=>p.state==='open'))
  Object.assign(r.game.snapshot().p,{x:430,y:276})
  if(style===1){assert(!r.claim());r.drops.keys=1}
  assert(r.claim());assert.equal(r.drops.keys,0)
  assert.equal(r.talent.used,style===0);assert(!r.claim())
 }
})
import {volley} from '../src/volley.js'
test('ten different slam trajectories, finite, repeatable, bounded',()=>{
 const patterns=new Set()
 for(const region of ['prison','garden'])for(let id=0;id<5;id++){
  const v={id,count:[8,10,7,9,12][id]}
  const s={x:480,y:285,aim:.4,phase:1,attack:'slam'}
  const shots=volley(region,v,s,3,2)
  assert.deepEqual(shots,volley(region,v,s,3,2))
  assert.equal(shots.length,v.count)
  assert(shots.every(q=>q.spore&&Number.isFinite(q.a)&&q.speed>0&&q.remaining<=510))
  patterns.add(JSON.stringify(shots))
 }
 assert.equal(patterns.size,10)
})
import {inflict,tickVenom} from '../src/afflictions.js'
test('poison refreshes without stacking, lightning picks one neighbour and shadow executes',()=>{
 const make=x=>({x,y:200,hp:3,spec:{hp:10},magic:{}})
 const [w,a,b]=[make(5),make(75),make(45)]
 const room={time:0,actors:[w,a,b],damage:(actor,n)=>actor.hp-=n}
 inflict(w,room,['storm','poison','shadow']);assert.equal(w.hp,2.7)
 room.time=.4;inflict(w,room,['storm','poison'])
 assert.equal(a.hp,3);assert.equal(b.hp,2.6)
 for(let i=1;i<=180;i++){room.time=i/60;tickVenom(w,room)}
 assert(Math.abs(w.hp-2.25)<1e-6)
})
test('the first prison fan leaves wider gaps, higher floors and other attacks unchanged',()=>{
 const fan=(region,id,depth,attack='sweep')=>volley(region,{id,count:7},{attack,aim:0,x:480,y:285},1,depth).length
 assert.equal(fan('prison',2,1),5)
 assert.equal(fan('prison',2,2),7)
 assert.equal(fan('prison',2,1,'slam'),7)
 assert.equal(fan('garden',2,1),7)
})
test('a key cannot skip the ambush, a shop charges once on contact',()=>{
 const g=game(),r=new Campaign(g,9979,'prison').current
 const find=t=>Object.values(r.map.rooms).find(a=>a.type===t)
 r.enter(find('trial'));r.drops.keys=1;r.use()
 assert.equal(r.trial,1);assert(!r.room.cleared);assert.equal(r.drops.keys,1)
 assert.equal(r.drops.list(r.space.id).length,0)
 r.enter(find('shop'));const o=r.special.stock.get(r.room.id).find(o=>o.resource==='bomb')
 r.drops.receive('cash',10);Object.assign(g.snapshot().p,{x:o.x,y:o.y})
 r.step();r.step();assert.equal(r.drops.coins,10-o.price);assert.equal(r.drops.bombs,1)
})
test('disjoint floor pools and exact heart increments, including projectiles',()=>{
 const keys=new Set(),names=new Set()
 for(const region of ['prison','garden'])for(let depth=1;depth<=5;depth++)for(let seed=0;seed<500;seed++){
  const b=selectBoss(seed,region,depth)
  keys.add(b.key);names.add(b.name.split(' · ')[0])
  assert.equal(.5*b.damage,b.rank?1:.5)
  for(const a of volley(region,b,{attack:'slam',aim:0,x:480,y:285},1,depth))assert.equal(a.damage,b.rank?1:.5)
 }
 assert.equal(keys.size,50);assert.equal(names.size,50)
 const l=blankLedger();recordVictory(l,{region:'prison',depth:5,id:4,rank:1})
 assert.equal(l.prison[24],2);assert.equal(l.prison[4],0);assert(validLedger(l))
})
test('walk onto the right edge of a centred treasure, no E and no duplicate',()=>{
 const g=game(),r=new Campaign(g,9979,'garden').current
 r.enter(Object.values(r.map.rooms).find(a=>a.type==='treasure'))
 r.drops.keys=1
 Object.assign(g.snapshot().p,{x:502,y:270})
 r.step();r.step()
 assert.equal(g.inventory().owned.length,1)
 assert.equal(r.room.rewardClaimed,true)
})
