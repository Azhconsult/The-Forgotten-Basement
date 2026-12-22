// DUNGEON-003.02: temporary single-cell bounds, aligned with the S01 door art.
// Coordinates are ground anchors; the 48px usable opening excludes the jambs.
const dungeonPortals=[
 {axis:'y',cross:'x',inner:115,plane:40,center:480,sign:-1,delta:-13},
 {axis:'x',cross:'y',inner:880,plane:920,center:285,sign:1,delta:1},
 {axis:'y',cross:'x',inner:475,plane:500,center:480,sign:1,delta:13},
 {axis:'x',cross:'y',inner:80,plane:40,center:285,sign:-1,delta:-1}
]
const dungeonGap=24
const dungeonClamp=(n,a,b)=>Math.max(Math.min(a,b),Math.min(Math.max(a,b),n))
const inDungeonGap=(q,g)=>Math.abs(q[g.cross]-g.center)<=dungeonGap
const walkPorts=(doors,space)=>space?space.ports:dungeonPortals.map((p,i)=>({...p,state:doors[i],id:p.delta}))
// Ground-anchor projection onto a union of joined walkable rectangles.
export function projectFloor(p,space){
 let best=Infinity,point=p
 for(const z of space.zones){
  const x=dungeonClamp(p.x,z.left,z.right),y=dungeonClamp(p.y,z.top,z.bottom)
  const d=(p.x-x)**2+(p.y-y)**2
  if(!d)return p
  if(d<best){point={x,y};best=d}
 }
 return point
}
export function limitDungeonWalk(from,to,doors,space){
 for(const g of walkPorts(doors,space)){
  if(g.state!=='open'||g.sign*(to[g.axis]-g.inner)<=0)continue
  if(space?.zones&&g.sign*(from[g.axis]-g.plane)>0)continue
  const outside=g.sign*(from[g.axis]-g.inner)>0
  let valid=outside&&inDungeonGap(from,g)
  if(!outside){
   const t=(g.inner-from[g.axis])/(to[g.axis]-from[g.axis])
   valid=Math.abs(from[g.cross]+(to[g.cross]-from[g.cross])*t-g.center)<=dungeonGap
  }
  if(valid)return {...to,[g.axis]:dungeonClamp(to[g.axis],g.inner,g.plane),[g.cross]:dungeonClamp(to[g.cross],g.center-dungeonGap,g.center+dungeonGap)}
 }
 if(space?.zones)return projectFloor(to,space)
 return {x:dungeonClamp(to.x,80,(space?.width??960)-80),y:dungeonClamp(to.y,115,(space?.height??540)-65)}
}
export function crossedDungeonDoor(from,to,dx,dy,doors,space){
 for(const g of walkPorts(doors,space)){
  const forward=g.axis==='x'?dx:dy
  if(g.state==='open'&&g.sign*forward>0&&g.sign*(from[g.axis]-g.plane)<=0&&to[g.axis]===g.plane&&inDungeonGap(to,g))return g.id
 }
}
export function atDungeonDoor(point,delta,doors,space){
 return walkPorts(doors,space).some(g=>g.id===delta&&g.state==='open'&&point[g.axis]===g.plane&&inDungeonGap(point,g))
}

// DUNGEON-003.03: spawn on the inward side of the reciprocal doorway.
// The north door has a deeper existing collision margin; never spawn inside a shut corridor.
export function arrivalFor(delta){
 switch(delta){
  case -13:return {x:480,y:436,dir:4}
  case 1:return {x:104,y:285,dir:6}
  case 13:return {x:480,y:131,dir:0}
  case -1:return {x:856,y:285,dir:2}
  default:throw new Error('Invalid dungeon exit '+delta)
 }
}
