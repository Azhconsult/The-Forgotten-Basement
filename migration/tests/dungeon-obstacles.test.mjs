import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dungeon} from '../src/dungeon-core.ts'
import {buildFootprints,geometryFor} from '../src/dungeon-footprints.js'
import {buildObstacles,accessible,corridorTargets} from '../src/dungeon-obstacles.js'
test('seeded obstacles: reachable actual and hidden approaches, all shapes, stable IDs',()=>{
 let tested=0,total=0;const shapes=new Set()
 for(let seed=1;seed<=1000;seed++){
  const m=dungeon(seed,1,0),f=buildFootprints(m,seed)
  const room=Object.values(f.rooms).filter(q=>m.rooms[q.anchor].type==='fight').sort((a,b)=>b.cells.length-a.cells.length)[0]
  const g={...geometryFor(f,m,room.anchor),type:'fight',seed:m.rooms[room.anchor].seed},objects=buildObstacles(g)
  assert.deepEqual(objects,buildObstacles(g));assert(accessible(g,objects));assert(objects.length<=g.cells.length*6)
  assert.equal(new Set(objects.map(o=>o.id)).size,objects.length)
  for(const o of objects)for(const p of corridorTargets(g))assert(Math.hypot(p.x-o.x,p.y-o.y)>o.radius+16)
  tested++;total+=objects.length;shapes.add(g.cols+'x'+g.rows)
 }
 assert.equal(tested,1000);assert(shapes.has('2x2'));assert(total>2000);console.log({tested,total,shapes:[...shapes]})
})
test('safe start/special rooms contain no blocking props',()=>{
 for(const type of ['start','treasure','boss','shop','SECRET','SUPER_SECRET','ULTRA_SECRET'])assert.deepEqual(buildObstacles({type}),[])
})
