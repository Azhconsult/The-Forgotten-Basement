import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dungeon} from '../src/dungeon-core.ts'
import {buildFootprints,geometryFor} from '../src/dungeon-footprints.js'
import {buildObstacles} from '../src/dungeon-obstacles.js'
import {encounterFor,threatBudget} from '../src/dungeon-encounters.js'
test('1000 layouts: independent deterministic roster, safe spawns and composition limits',()=>{
 let mobs=0,rooms=0,short=0;const kinds=new Set()
 for(let seed=1;seed<=1000;seed++){
  const m=dungeon(seed,1,0),layout=buildFootprints(m,seed)
  const shape=Object.values(layout.rooms).find(r=>m.rooms[r.anchor].type==='fight')
  const g={...geometryFor(layout,m,shape.anchor),seed:m.rooms[shape.anchor].seed,type:'fight'},blocks=buildObstacles(g),d=seed%8
  const a=encounterFor(g,d,blocks);assert.deepEqual(a,encounterFor(g,d,blocks))
  const min=g.cells.length===1?2:g.cells.length===2?3:4,max=g.cells.length===1?5:g.cells.length===2?7:9
  if(a.roster.length<min)short++
  assert(a.roster.length>=2&&a.roster.length<=max);assert(a.roster.reduce((s,m)=>s+m.cost,0)<=a.budget);assert(Math.abs(a.budget-threatBudget(g,d))<=1)
  for(const id of ['puff','EN03'])assert(a.roster.filter(m=>m.type===id).length<=2)
  for(const [i,p] of a.roster.entries()){
   kinds.add(p.type)
   for(const port of g.ports)assert(Math.hypot(p[port.axis]-port.plane,p[port.cross]-port.center)>=180)
   for(const b of blocks)assert(Math.hypot(p.x-b.x,p.y-b.y)>=b.radius+p.radius+18)
   for(const q of a.roster.slice(0,i))assert(Math.hypot(p.x-q.x,p.y-q.y)>=75)
  }
  mobs+=a.roster.length;rooms++
 }
 assert.equal(rooms,1000);assert.deepEqual(kinds,new Set(['cap','puff','EN03','EN04']));assert(short===0,`${short} below target`);console.log({rooms,mobs,short})
})
