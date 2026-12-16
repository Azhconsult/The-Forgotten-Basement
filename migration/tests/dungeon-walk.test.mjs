import {test} from 'node:test'
import assert from 'node:assert/strict'
import {limitDungeonWalk,crossedDungeonDoor,atDungeonDoor} from '../src/dungeon-walk.js'
const cases=[
 {d:-13,from:{x:480,y:115},out:{x:480,y:40},dx:0,dy:-1,tangent:'x'},
 {d:1,from:{x:880,y:285},out:{x:920,y:285},dx:1,dy:0,tangent:'y'},
 {d:13,from:{x:480,y:475},out:{x:480,y:500},dx:0,dy:1,tangent:'x'},
 {d:-1,from:{x:80,y:285},out:{x:40,y:285},dx:-1,dy:0,tangent:'y'}
]
for(const [i,c] of cases.entries()){
 test(`side ${c.d}: only open, centered, outward movement crosses the visible plane`,()=>{
  for(const state of ['open','shut','wall']){
   const doors=Array(4).fill('wall');doors[i]=state
   let p={...c.from};let result
   for(let n=0;n<100;n++){
    const next=limitDungeonWalk(p,{x:p.x+c.dx,y:p.y+c.dy},doors)
    result=crossedDungeonDoor(p,next,c.dx,c.dy,doors);p=next
    if(result!==undefined)break
   }
   assert.deepEqual(p,state==='open'?c.out:c.from)
   assert.equal(result,state==='open'?c.d:undefined)
   assert.equal(atDungeonDoor(p,c.d,doors),state==='open')
   assert.equal(crossedDungeonDoor(p,p,0,0,doors),undefined)
   assert.equal(crossedDungeonDoor(p,p,-c.dx,-c.dy,doors),undefined)
  }
 })
 test(`side ${c.d}: off-center wall, corridor edge, reverse, stationary`,()=>{
  const doors=Array(4).fill('wall');doors[i]='open'
  for(const offset of [-25,25,-100,100]){
   const from={...c.from,[c.tangent]:c.from[c.tangent]+offset},to={x:from.x+c.dx*2,y:from.y+c.dy*2}
   assert.deepEqual(limitDungeonWalk(from,to,doors),from)
  }
  const inside={x:c.out.x-c.dx*10,y:c.out.y-c.dy*10}
  const lateral={...inside,[c.tangent]:inside[c.tangent]+100}
  const edge=limitDungeonWalk(inside,lateral,doors)
  assert.equal(edge[c.tangent],inside[c.tangent]+24)
  assert.equal(crossedDungeonDoor(inside,edge,0,0,doors),undefined)
  assert.deepEqual(limitDungeonWalk(inside,inside,doors),inside)
  assert.deepEqual(limitDungeonWalk(inside,c.from,doors),c.from)
 })
}
