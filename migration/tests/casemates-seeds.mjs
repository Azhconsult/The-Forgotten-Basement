import assert from 'node:assert/strict'
import {dungeon} from '../src/dungeon-core.ts'
import {buildFootprints,geometryFor,arrivalAt} from '../src/dungeon-footprints.js'
import {projectFloor,limitDungeonWalk,crossedDungeonDoor} from '../src/dungeon-walk.js'
import {arrange} from '../src/casemates/layouts.ts'
import {centerOf,themeFor} from '../src/casemates/theme.ts'
import {encounterFor} from '../src/dungeon-encounters.js'
import {buildObstacles} from '../src/dungeon-obstacles.js'
import {performance} from 'node:perf_hooks'
import {spreadRewards} from '../src/casemates/rewards.ts'
import {inPit} from '../src/casemates/navigation.ts'
const stats={pure:0,pair:0,swarms:0,jumpers:0,shooters:0,cenActors:0,rewardGroups:0,previewActors:0,structured:0,vaults:0,puzzles:0,runs:0,floors:0,rooms:0,ports:0,actors:0,shapes:{},corners:new Set(),plans:new Set()}
function legal(g,p){return projectFloor(p,g)===p}
function inspect(seed,depth){
 const m=dungeon(seed,1,0),layout=buildFootprints(m,seed,{composite:true}),region='prison'
 const all=Object.values(layout.rooms),fights=all.filter(r=>m.rooms[r.anchor].type==='fight').sort((a,b)=>Number(!!b.puzzle)-Number(!!a.puzzle)||m.rooms[a.anchor].seed-m.rooms[b.anchor].seed)
 const danger=fights.slice(0,themeFor({region,depth}).dangerRooms)
 const candidates=fights.filter(q=>!q.puzzle)
 const swarm=depth===1&&candidates.length>1?candidates[(seed>>>4)%candidates.length].id:null
 const spaces=all.map(r=>({...geometryFor(layout,m,r.anchor),region,depth,hazard:danger.includes(r)}))
 assert.equal(spaces.filter(g=>g.puzzle).length,1)
 assert(spaces.filter(g=>g.cells.length>1).length<=1)
 const byCell=i=>spaces.find(g=>g.id===layout.cellOwner[i])
 const distance=new Map([[byCell(84),0]])
 for(const [g,d] of distance)for(const p of g.ports)if(!distance.has(byCell(p.to)))distance.set(byCell(p.to),d+1)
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
  if(g.puzzle){
   stats.puzzles++
   assert.equal(blocks.length,0)
   assert.equal(tiles.filter(t=>t.kind==='plate').length,2)
   // Crossing in one retraction window, no dash. Include entry from any side.
   for(const t of tiles){
    assert(t.y>=192&&t.y<=400&&t.x>=180&&t.x<=780)
    if(t.y===192||t.y===400)assert(t.x>=240&&t.x<=720)
   }
   const safe=g.ports.map(port=>arrivalAt(g,port))
   for(let x=120;x<=840;x+=60)for(let y=192;y<=400;y+=52)
    if(!tiles.some(t=>t.kind==='spike'&&t.x===x&&t.y===y))safe.push({x,y})
   const reached=new Set([safe[0]])
   for(const a of reached)for(const b of safe){
    const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y)
    if(Math.max(dx,dy)+.415*Math.min(dx,dy)<Math.floor(99*.96*1.4*128/60)-35)reached.add(b)
   }
   assert.equal(reached.size,safe.length)
   for(const p of g.ports){
    const a=arrivalAt(g,p)
    assert(tiles.every(q=>Math.hypot(q.x-a.x,q.y-a.y)>38))
   }
  }
  const hazards=[...blocks,...tiles.filter(t=>!g.puzzle&&t.kind!=='plate'&&g.type!=='trial').map(t=>({...t,radius:28}))]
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
  const arch=g.plan.architecture
  if(arch){
   stats.structured++
   const entry=centerOf(g)
   const preview=encounterFor(g,1,[...blocks,{...entry,radius:66}]).roster
   assert(preview.length>0)
   for(const a of preview){
    assert(Math.hypot(entry.x-a.x,entry.y-a.y)>=84+a.radius)
    assert(arch.nav.reached(a))
    stats.previewActors++
   }
   for(const [id,p] of [['clear',entry],['island',arch.island]]){
    if(!p)continue
    for(let n=3;n<=6;n++){
     const items=Array.from({length:n},()=>({}))
     spreadRewards(g,{id,...p},items)
     for(const [i,q] of items.entries()){
      assert(!inPit(q,arch.pits,16))
      assert(arch.nav.reached(q)===(id==='clear'))
      assert(Math.hypot(q.x-p.x,q.y-p.y)>48)
      for(let j=0;j<i;j++)assert(Math.hypot(q.x-items[j].x,q.y-items[j].y)>42)
     }
     stats.rewardGroups++
    }
   }
   // Bent routes replace the old straight-line certificate. Verify all real
   // arrivals, clear loot and spawns in the same component on the full map.
   assert(arch.nav.reached(centerOf(g)))
   if(arch.island){stats.vaults++;assert(!arch.nav.reached(arch.island))}
   for(const z of g.zones)assert(arch.nav.near({x:z.x+480,y:z.y+285},14)>=0)
  }
  const center=z=>({x:z.x+480,y:z.y+285})
  const reached=new Set([g.zones[0]])
  for(const z of reached)for(const q of g.zones)if(!reached.has(q)&&(z.x===q.x||z.y===q.y)){
   if(!arch)path(center(z),center(q))
   reached.add(q)
  }
  assert.equal(reached.size,g.zones.length)
  for(const p of g.ports){
   assert(byCell(p.to).ports.some(q=>q.id===p.otherPort&&q.otherPort===p.id))
   const a=arrivalAt(g,p),z=g.zones[g.cells.indexOf(p.from)]
   if(arch)assert(arch.nav.reached(a))
   else path(a,center(z))
   const b={...a,[p.axis]:p.plane},v=limitDungeonWalk(a,b,[],g)
   assert.equal(crossedDungeonDoor(a,v,b.x-a.x,b.y-a.y,[],g),p.id)
   stats.ports++
  }
  if(g.type==='fight'&&!g.puzzle){
   const actors=encounterFor(g,1,buildObstacles(g)).roster
   assert(actors.length>0)
   for(const a of actors){assert(legal(g,a));if(arch)assert(arch.nav.reached(a));stats.actors++}
   const enemies=encounterFor(g,distance.get(g)??1,buildObstacles(g),undefined,g.id===swarm?'pack-swarm':'mixed').roster
   assert(enemies.length>0)
   const roster=new Set(enemies.map(a=>a.type))
   assert(roster.size<=2)
   if(g.id===swarm)assert(roster.has('cen011')&&enemies.length>=4)
   stats[roster.size===1?'pure':'pair']++
   if(roster.has('cen011'))stats.swarms++
   if(roster.has('cen094'))stats.jumpers++
   if(enemies.some(a=>['cen012','cen013','cen022','cen040','cen041','cen050','cen062','cen072','cen082','cen092','cen120'].includes(a.type)))stats.shooters++
   for(const a of enemies){assert(legal(g,a));if(arch)assert(arch.nav.reached(a));stats.cenActors++}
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
