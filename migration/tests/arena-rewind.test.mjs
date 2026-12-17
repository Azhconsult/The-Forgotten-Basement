import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {ArenaTimeline,previousPoseTick,nextPoseTick} from '../src/arena-timeline.js'
import {Guardian} from '../src/guardian.js'
import {roster} from '../src/arena.js'
import {create} from '../.generated/combat.js'

test('frame navigation clamps at zero and crosses repeated animation cycles',()=>{
 const frame=t=>Math.floor(t/6)%6
 for(let t=0;t<500;t++){
  assert.equal(previousPoseTick(t,frame),Math.max(0,Math.floor(t/6)*6-6))
  assert.equal(nextPoseTick(t,frame),Math.floor(t/6)*6+6)
 }
 assert.equal(previousPoseTick(90,()=>0),0)
 assert.equal(nextPoseTick(90,()=>0),90)
})
test('input history restores recorded targets, supports new branches and resets',()=>{
 const h=new ArenaTimeline({x:1,y:2})
 assert.deepEqual(h.next(0,{x:2,y:3}),{x:2,y:3})
 assert.deepEqual(h.next(1,{x:3,y:4}),{x:3,y:4})
 const replay=[]
 h.replay(1,q=>replay.push(q),q=>replay.push(q))
 assert.deepEqual(replay,[{x:1,y:2},{x:2,y:3}])
 assert.deepEqual(h.next(1,{x:9,y:9}),{x:3,y:4})
 h.branch(1)
 assert.deepEqual(h.next(1,{x:9,y:9}),{x:9,y:9})
 h.reset({x:5,y:6})
 assert.equal(h.end,0)
 assert.deepEqual(h.at(0),{x:5,y:6})
})
test('a live encounter reconstructs the same boss, actors, projectiles and health after stepping back and forward',()=>{
 const entry=roster()[2],initial={x:250,y:372}
 const h=new ArenaTimeline(initial)
 let game,boss
 function reset(target){
  game=create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
  game.newRun(918)
  game.enter('quiet',-1,false,{...target,dir:0},false,undefined,[['keeper',480,310]])
  boss=new Guardian()
  boss.configure({region:entry.region,depth:entry.depth},entry.seed)
  game.snapshot().actors[0].hp=boss.s.hp
  boss.s.x=480;boss.s.y=310
 }
 function step(target){
  Object.assign(game.snapshot().p,target)
  boss.tick(game)
  game.step()
 }
 function snapshot(){
  const s=game.snapshot()
  return JSON.parse(JSON.stringify({boss:boss.s,age:boss.age,moving:boss.moving,turn:boss.turn,flash:boss.flash,recovery:boss.recovery,p:s.p,health:s.health,time:s.time,actors:s.actors.map(({type,x,y,hp,phase,age,angle,walk})=>({type,x,y,hp,phase,age,angle,walk})),arrows:s.arrows,zones:s.zones}))
 }
 reset(initial)
 const states=[snapshot()]
 for(let t=0;t<180;t++){
  step(h.next(t,t<80?initial:{x:710,y:390}))
  states.push(snapshot())
 }
 for(const t of [179,120,79,1,0]){
  h.replay(t,reset,step)
  assert.deepEqual(snapshot(),states[t])
  step(h.next(t,{x:1,y:1}))
  assert.deepEqual(snapshot(),states[t+1])
 }
})
