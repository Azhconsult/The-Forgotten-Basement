import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dungeon} from '../src/dungeon-core.ts'
import {buildFootprints,footprintOf,ensureFootprint,geometryFor,arrivalAt,cameraOffset} from '../src/dungeon-footprints.js'
const shapes=['1x1','1x2','2x1','2x2']
const data=m=>JSON.stringify({main:m.main,rooms:m.rooms,boss:m.boss,secret:m.secret,sup:m.sup,ultra:m.ultra,via:m.via})
const physicalMain=(m,f)=>new Set(m.main.flatMap(i=>footprintOf(f,i).cells))
const neighbors=(m,f,i)=>new Set(m.near(i).filter(c=>physicalMain(m,f).has(c)).map(c=>f.cellOwner[c]))
function validate(m,f){
 assert(f.added<=4)
 const seen=new Set(),main=physicalMain(m,f)
 for(const r of Object.values(f.rooms)){
  assert(shapes.includes(`${r.cols}x${r.rows}`));assert.equal(r.cells.length,r.cols*r.rows)
  assert.equal(r.width,r.cols*960);assert.equal(r.height,r.rows*540)
  assert.equal(r.id,Math.min(...r.cells));assert(r.members.includes(r.anchor))
  if(r.cells.length>1)assert(r.members.every(i=>m.rooms[i].type==='fight'))
  for(const c of r.cells){assert(!seen.has(c));seen.add(c);assert.equal(f.cellOwner[c],r.id)}
  for(const c of r.members)assert(r.cells.includes(c))
  const g=geometryFor(f,m,r.anchor)
  assert.equal(g.segments.length,2*(r.cols+r.rows));assert.equal(g.ports.length,g.segments.filter(s=>s.state==='open').length)
  for(const p of g.ports){
   assert(m.rooms[p.from].doors.includes(p.to));assert.notEqual(f.cellOwner[p.from],f.cellOwner[p.to])
   const other=geometryFor(f,m,p.to),q=other.ports.find(q=>q.id===p.otherPort)
   assert(q);assert.equal(q.otherPort,p.id);assert.equal(q.side,(p.side+2)%4)
   const a=arrivalAt(other,q);assert(a.x>=80&&a.x<=other.width-80&&a.y>=115&&a.y<=other.height-65)
  }
  for(const s of g.segments.filter(s=>s.state==='wall'))assert(!('port' in s))
 }
 assert.equal(f.cellOwner.filter(i=>i!==null).length,seen.size)
 for(const c of Object.keys(m.rooms).map(Number))assert(footprintOf(f,c).members.includes(c))
 for(const id of [84,m.boss,m.secret,m.sup,m.ultra])assert.equal(footprintOf(f,id).cells.length,1)
 assert.equal(m.near(m.boss).filter(i=>main.has(i)).length,1)
 assert.equal(neighbors(m,f,m.sup).size,1);assert.equal(neighbors(m,f,m.ultra).size,0)
 assert.equal(neighbors(m,f,m.secret).size,m.near(m.secret).filter(i=>m.main.includes(i)).length)
 for(const i of m.via)assert.equal(f.cellOwner[i],null)
 const reachable=new Set([f.cellOwner[84]])
 for(const i of reachable)for(const p of geometryFor(f,m,f.rooms[i].anchor).ports)reachable.add(f.cellOwner[p.to])
 assert(m.main.every(c=>reachable.has(f.cellOwner[c])))
}
test('1000 donor maps: no mutation, deterministic shapes, reciprocal ports and preserved hidden geometry',()=>{
 let compound=0,big=0
 for(let seed=1;seed<=1000;seed++){
  const m=dungeon(seed,1,0),before=data(m),f=buildFootprints(m,seed)
  assert.equal(data(m),before);assert.deepEqual(f,buildFootprints(m,seed));validate(m,f)
  const rooms=Object.values(f.rooms);compound+=Number(rooms.some(r=>r.cells.length>1));big+=Number(rooms.some(r=>r.cells.length===4))
 }
 assert(compound>=950,`${compound} compound`);assert(big>=500,`${big} big`)
 console.log({maps:1000,compound,big})
})
test('four shapes use a real continuous world and a clamped, unscaled camera',()=>{
 const m=dungeon(2093922135,1,0),f=buildFootprints(m,2093922135);validate(m,f)
 const all=new Set()
 for(let seed=1;seed<=100;seed++)for(const r of Object.values(buildFootprints(dungeon(seed,1,0),seed).rooms)){
  all.add(`${r.cols}x${r.rows}`)
  assert.deepEqual(cameraOffset(r,{x:-20,y:-20}),{x:0,y:0})
  assert.deepEqual(cameraOffset(r,{x:r.width+20,y:r.height+20}),{x:r.width-960,y:r.height-540})
 }
 assert.deepEqual([...all].sort(),shapes.sort())
})
test('a hidden cell is not a port until linked; dynamic red room adds a single footprint',()=>{
 const m=dungeon(2093922135,1,0),f=buildFootprints(m,2093922135),from=m.near(m.secret).find(i=>m.main.includes(i))
 assert(!geometryFor(f,m,from).ports.some(p=>p.to===m.secret))
 m.link(m.rooms[from],m.rooms[m.secret]);assert(geometryFor(f,m,from).ports.some(p=>p.to===m.secret))
 const cell=m.via[0],source=m.near(cell).find(i=>m.main.includes(i))
 m.rooms[cell]=m.room(cell,'red');m.link(m.rooms[source],m.rooms[cell]);ensureFootprint(f,cell)
 const g=geometryFor(f,m,cell,()=>false);assert.equal(g.cells.length,1);assert.equal(g.ports[0].state,'shut')
})
