import assert from 'node:assert/strict'
import {dungeon} from '../src/dungeon-core.ts'
import {buildFootprints,geometryFor,arrivalAt} from '../src/dungeon-footprints.js'
import {projectFloor,limitDungeonWalk,crossedDungeonDoor} from '../src/dungeon-walk.js'
import {arrange} from '../src/casemates/layouts.ts'
import {centerOf,themeFor} from '../src/casemates/theme.ts'
import {encounterFor} from '../src/dungeon-encounters.js'
import {buildObstacles} from '../src/dungeon-obstacles.js'
import {performance} from 'node:perf_hooks'
const stats={runs:0,floors:0,rooms:0,ports:0,actors:0,shapes:{},corners:new Set(),plans:new Set()}
function legal(g,p){return projectFloor(p,g)===p}
function inspect(seed,depth){
 const m=dungeon(seed,1,0),layout=buildFootprints(m,seed,{composite:true}),region='prison'
 const all=Object.values(layout.rooms),danger=all.filter(r=>m.rooms[r.anchor].type==='fight').sort((a,b)=>m.rooms[a.anchor].seed-m.rooms[b.anchor].seed).slice(0,themeFor({region,depth}).dangerRooms)
 const spaces=all.map(r=>({...geometryFor(layout,m,r.anchor),region,depth,hazard:danger.includes(r)}))
 const byCell=i=>spaces.find(g=>g.id===layout.cellOwner[i])
 const queue=new Set([byCell(84)])
 for(const g of queue)for(const p of g.ports){
  const to=byCell(p.to)
  if(to.type!=='treasure'||to.ports.length>1)queue.add(to)
 }
 assert(queue.has(byCell(m.boss)))
 assert.equal(byCell(m.boss).ports.length,1)
 assert.equal(m.near(m.boss).filter(i=>layout.cellOwner[i]!=null).length,1)
 for(const g of spaces){
  const {blocks,tiles,layouts}=g.plan=arrange(g)
  stats.rooms++
  const style=g.form+(g.form==='long'||g.form==='double'?g.cols:'')
  stats.shapes[style]=(stats.shapes[style]||0)+1
  if(g.form==='bend')stats.corners.add([0,1,13,14].find(i=>!g.cells.includes(g.y*13+g.x+i)))
  if(g.type==='treasure')assert.equal(g.cells.length,1)
  for(const name of layouts)stats.plans.add(name)
  assert(legal(g,centerOf(g)))
  const hazards=[...blocks,...tiles.filter(t=>t.kind!=='plate'&&g.type!=='trial').map(t=>({...t,radius:28}))]
  for(const b of hazards)assert(legal(g,b))
  for(let i=0;i<blocks.length;i++)for(const q of blocks.slice(i+1))assert(Math.hypot(blocks[i].x-q.x,blocks[i].y-q.y)>blocks[i].radius+q.radius)
  // Construct an explicit collision-free path between each port, cell centre and adjacent cell.
  // Continuous segment/disk distance avoids missing thin barriers between samples.
  function path(a,b){
   assert(a.x===b.x||a.y===b.y)
   const clamp=(n,u,v)=>Math.min(Math.max(u,v),Math.max(Math.min(u,v),n))
   for(const h of hazards){
    const x=clamp(h.x,a.x,b.x),y=clamp(h.y,a.y,b.y)
    assert((x-h.x)**2+(y-h.y)**2>(h.radius+16)**2)
   }
   for(let j=0;j<=8;j++)assert(legal(g,{x:a.x+(b.x-a.x)*j/8,y:a.y+(b.y-a.y)*j/8}))
  }
  const center=z=>({x:z.x+480,y:z.y+285})
  const reached=new Set([g.zones[0]])
  for(const z of reached)for(const q of g.zones)if(!reached.has(q)&&(z.x===q.x||z.y===q.y)){
   path(center(z),center(q));reached.add(q)
  }
  assert.equal(reached.size,g.zones.length)
  for(const p of g.ports){
   assert(byCell(p.to).ports.some(q=>q.id===p.otherPort&&q.otherPort===p.id))
   const a=arrivalAt(g,p),z=g.zones[g.cells.indexOf(p.from)]
   path(a,center(z))
   const b={...a,[p.axis]:p.plane},v=limitDungeonWalk(a,b,[],g)
   assert.equal(crossedDungeonDoor(a,v,b.x-a.x,b.y-a.y,[],g),p.id)
   stats.ports++
  }
  if(g.type==='fight'){
   const actors=encounterFor(g,1,buildObstacles(g)).roster
   assert(actors.length>0)
   for(const a of actors){assert(legal(g,a));stats.actors++}
  }
 }
 stats.floors++
}
const start=performance.now()
for(let i=0;i<Number(process.argv[2]??10000);i++){
 try{inspect(i,1);inspect((i+0x9e3779b9)>>>0,2);stats.runs++}catch(e){console.error('seed',i);throw e}
}
console.log({...stats,seconds:(performance.now()-start)/1000})
assert.equal(stats.corners.size,4)
assert.equal(Object.keys(stats.shapes).length,7)
