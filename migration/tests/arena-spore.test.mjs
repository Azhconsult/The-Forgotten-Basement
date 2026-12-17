import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {Guardian} from '../src/guardian.js'
import {SporeMotion,Feet,sample,track,keys,octant} from '../src/spore-motion.js'
import {paintSpore,paintBud} from '../src/spore-paint.js'
import {ATTACKS} from '../art/dungeon-003/guardian/boss-rules.mjs'
import {create} from '../.generated/combat.js'

function encounter(){
 const boss=new Guardian()
 boss.configure({region:'prison',depth:1},106)
 const game=create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 game.newRun(918)
 game.enter('quiet',-1,false,{x:330,y:390,dir:0},false,undefined,[['keeper',480,310]])
 game.snapshot().actors[0].hp=boss.s.hp
 boss.s.y=310
 return {boss,game,motion:new SporeMotion(boss.s)}
}
test('only the arena wrapper budgets 5 percent more pursuit time',()=>{
 for(const updated of [false,true]){
  const boss=new Guardian()
  boss.configure({region:'prison',depth:1},106);boss.s.y=310
  const motion=new SporeMotion(boss.s)
  const snap={health:{},actors:[{hp:boss.s.hp}],arrows:[],p:{x:870,y:465}}
  const game={step(){},snapshot:()=>snap,guardHit(){},summon(){}}
  let walk=0
  const order=[]
  for(let t=0;t<1500&&order.length<11;t++){
   const prev=boss.s.state
   if(updated)motion.tick(boss,game)
   else boss.tick(game)
   if(boss.moving)walk++
   if(prev!==boss.s.state&&boss.s.state==='windup')order.push(boss.s.attack)
  }
  assert.equal(walk,updated?189:180)
  assert.deepEqual(order,['sweep','roots','sweep','slam','sweep','roots','sweep','slam','sweep','roots','sweep'])
  assert(Math.abs(boss.variant.speed-1.4)<1e-8)
 }
})
test('planted foot stays fixed and both feet settle after braking',()=>{
 const feet=new Feet(0,0,18,9)
 for(let t=1;t<=90;t++){
  const prev=feet.feet.map(f=>({...f}))
  feet.step(1.4*t,0)
  assert(feet.feet.some((f,i)=>f.z===0&&f.x===prev[i].x&&f.y===prev[i].y))
 }
 for(let i=0;i<36;i++)feet.step(126,0)
 for(const f of feet.feet)assert(Math.hypot(f.x-126-f.side*18,f.y,f.z)<.51)
})
test('distinct motion tracks meet at rest and reach their authored active pose',()=>{
 const signatures=new Set()
 for(const name of Object.keys(ATTACKS)){
  const h=ATTACKS[name]
  const read=(state,ticks)=>sample(...track({state,ticks,attack:name},h.recover)).slice(1)
  assert.deepEqual(read('windup',h.windup),read('recover',0))
  assert.deepEqual(read('active',h.active),keys[name].find(k=>k[0]===1).slice(1))
  signatures.add(JSON.stringify(read('active',1)))
  for(const state of ['windup','active','recover'])
   for(let t=h[state];t>0;t--)assert(read(state,t).every(Number.isFinite))
 }
 assert.equal(signatures.size,4)
})
test('turns follow adjacent octants and keep the current stepping foot',()=>{
 const s={x:0,y:0,aim:0},m=new SporeMotion(s)
 for(let i=0;i<20;i++){
  const prev=m.row
  s.x--;s.aim=Math.PI;m.update(s)
  assert([0,1,7].includes((m.row-prev+8)%8))
 }
 assert.equal(m.row,4)
})
test('real controller spawns two runners and replay reproduces all joints',()=>{
 function run(){
  const {boss,game,motion}=encounter()
  const snapshots=[]
  for(let t=1;t<=305;t++){
   Object.assign(game.snapshot().p,{x:330,y:390})
   motion.tick(boss,game)
   if(t===236||t===270||t===305)snapshots.push(JSON.stringify([boss.s,motion,[...motion.buds]]))
  }
  assert.equal(motion.buds.size,2)
  for(const b of motion.buds.values())assert(b.legs.pace>0)
  return snapshots
 }
 assert.deepEqual(run(),run())
})
test('RGBA rig, four attacks in eight directions, bud growth and palette',async()=>{
 const atlas=await loadImage('migration/art/092/arena/spore.png')
 assert.deepEqual([atlas.width,atlas.height],[960,256])
 const c=createCanvas(320,256).getContext('2d')
 for(const attack of Object.keys(ATTACKS))for(let i=0;i<8;i++){
  const s={x:160,y:202,state:'active',aim:i*Math.PI/4,attack,ticks:1}
  const m=new SporeMotion(s)
  assert.equal(octant(m.angle),i)
  c.clearRect(0,0,320,256)
  paintSpore(c,atlas,{s,age:10,variant:{tint:0}},m)
  assert(c.getImageData(0,0,320,256).data.some(x=>x>200))
 }
 const w={id:1,type:'runner',hp:1,x:80,y:140,angle:0}
 const s={x:0,y:0,aim:0},m=new SporeMotion(s)
 for(const rising of [.55,.25,.13,.01,-.015]){
  w.rising=rising;m.update(s,[w])
  for(const tint of [0,178,324,33,96,243]){
   c.clearRect(0,0,320,256)
   paintBud(c,atlas,w,m.buds.get(1),tint)
   assert(c.getImageData(0,0,320,256).data.some(x=>x>150))
  }
 }
})
