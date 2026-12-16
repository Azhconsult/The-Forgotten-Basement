import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {create} from '../.generated/combat.js'
import {Expedition} from '../src/run.ts'
function room(n){
 const g=create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 const r=new Expedition(g,9979)
 r.startPrisonReview(n)
 return r
}
test('inherit movement only on release, including longitudinal velocity',()=>{
 function first(dir){
  const r=room(1),g=r.game
  if(dir)g.key(dir,true)
  g.key('arrowright',true)
  for(let i=0;i<30;i++){
   r.step()
   const shot=g.snapshot().projectiles[0]
   if(shot){
    const a=shot.angle
    if(dir)g.key(dir,false)
    g.key('w',true);r.step();assert.equal(shot.angle,a)
    return shot
   }
  }
  assert.fail('no projectile')
 }
 const normal=first()
 assert(first('s').angle>normal.angle&&first('w').angle<normal.angle)
 assert(first('d').inheritedSpeed>normal.inheritedSpeed&&first('a').inheritedSpeed<normal.inheritedSpeed)
})
test('actual puff death by blast emits a single fan of ten spores',()=>{
 const r=room(2),g=r.game
 const a=g.snapshot().actors.find(w=>w.type==='puff')
 assert(a);assert(g.snapshot().actors.some(w=>w.type==='cap'))
 g.blast(a.x,a.y);g.blast(a.x,a.y)
 assert.equal(a.hp,0);assert.equal(g.snapshot().arrows.filter(q=>q.spore).length,10)
})
test('review scenes and reciprocal breach',()=>{
 for(const [i,t] of ['start','fight','treasure','shop','SECRET','boss'].entries()){
  const r=room(i+1)
  assert.equal(r.room.type,t)
  if(i===0)assert(!r.space.segments.some(e=>e.breach))
  if(i===4){
   assert(r.space.segments.some(e=>e.breach))
   r.enter(r.map.rooms[84]);assert(r.space.segments.some(e=>e.breach))
  }
 }
})
test('a final puff still releases its volley before the gates reopen',()=>{
 const r=room(2),g=r.game
 for(const w of g.snapshot().actors)if(w.type!=='puff')w.hp=0
 for(const w of g.snapshot().actors)if(w.type==='puff')g.blast(w.x,w.y)
 r.step()
 assert(!r.room.cleared&&g.snapshot().arrows.length>0)
 for(let i=0;i<240;i++)r.step()
 assert(r.room.cleared);assert.equal(g.snapshot().arrows.length,0)
})
