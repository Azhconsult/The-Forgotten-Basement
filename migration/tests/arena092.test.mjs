import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {roster} from '../src/arena.js'
import {Guardian} from '../src/guardian.js'
import {create} from '../.generated/combat.js'
import {Campaign} from '../src/campaign.ts'
import {geometryFor} from '../src/dungeon-footprints.js'
import {sporeFrame} from '../src/spore.js'
import {ATTACKS} from '../art/dungeon-003/guardian/boss-rules.mjs'
const make=()=>create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
test('every arena opponent can run a live encounter',()=>{
 const game=make(),all=roster()
 assert.equal(new Set(all.map(v=>v.name)).size,62)
 for(const {region,depth,seed,type} of all){
  game.newRun(918)
  game.enter('quiet',-1,false,{x:250,y:372,dir:0},false,undefined,[[type||'keeper',480,310]])
  const actor=game.snapshot().actors[0],boss=new Guardian()
  if(!type){boss.configure({region,depth},seed);actor.hp=boss.s.hp}
  for(let i=0;i<240;i++){if(!type)boss.tick(game);game.step()}
  assert(Number.isFinite(actor.x)&&Number.isFinite(actor.y))
 }
})
test('only a connected door leading to the boss has the special frame on all four sides',()=>{
 const game=make(),sides=new Set()
 for(let seed=1;seed<=36;seed++){
  const r=new Campaign(game,seed,'prison').current
  for(const room of Object.values(r.layout.rooms)){
   const g=geometryFor(r.layout,r.map,room.anchor)
   for(const e of g.segments){
    const p=g.ports.find(p=>p.id===e.port)
    assert.equal(e.boss,!!p&&p.to===r.map.boss)
    if(e.boss)sides.add(e.side)
   }
  }
 }
 assert.equal(sides.size,4)
})
test('spore atlas, all 90 cells have visible art, every attack passes through six phases',async()=>{
 const c=createCanvas(192,192).getContext('2d')
 for(const action of ['walk','attack','death']){
  const a=await loadImage('migration/art/092/'+action+'.png')
  assert.deepEqual([a.width,a.height],[1152,960])
  for(let i=0;i<30;i++){
   c.clearRect(0,0,192,192);c.drawImage(a,-(i%6)*192,-Math.floor(i/6)*192)
   assert(c.getImageData(0,0,192,192).data.some(v=>v>100))
  }
 }
 for(const a of Object.values(ATTACKS)){
  const frames=new Set()
  for(const state of ['windup','active','recover'])for(let ticks=a[state];ticks>0;ticks--)
   frames.add(sporeFrame({state,ticks},0,false,a,a.recover)[1])
  assert.deepEqual([...frames],[0,1,2,3,4,5])
 }
})
