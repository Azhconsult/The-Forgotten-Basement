// DUNGEON-003.04–05. A separate physical-room graph over the frozen cell donor.
// This module never changes the donor rooms, RNG, hidden locations or links.
export const CELL_W=960,CELL_H=540,GRID=13
const sides=[-13,1,13,-1]
const xy=i=>[i%GRID,Math.floor(i/GRID)]
const near=i=>sides.map(d=>i+d).filter(j=>j>=0&&j<GRID*GRID&&Math.abs(j%GRID-i%GRID)<=1)
const mix=x=>{x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0}
const rect=(id,cols,rows)=>{
 const [x,y]=xy(id)
 if(x+cols>GRID||y+rows>GRID)return []
 return Array.from({length:cols*rows},(_,j)=>id+(j%cols)+GRID*Math.floor(j/cols))
}
function roomShape(cells,members){
 cells=[...cells].sort((a,b)=>a-b);members=[...members].sort((a,b)=>a-b)
 const xs=cells.map(i=>xy(i)[0]),ys=cells.map(i=>xy(i)[1])
 const x=Math.min(...xs),y=Math.min(...ys)
 const cols=Math.max(...xs)-x+1,rows=Math.max(...ys)-y+1
 return {id:cells[0],anchor:members[0],cells,members,x,y,cols,rows,width:cols*CELL_W,height:rows*CELL_H}
}
const sortedUnique=a=>[...new Set(a)].sort((a,b)=>a-b)
const adjacentOwners=(cell,owner,main)=>sortedUnique(near(cell).filter(i=>main.has(i)).map(i=>owner[i]))
function connectedMembers(members,map){
 const set=new Set(members),seen=new Set([members[0]])
 for(const cell of seen)for(const to of map.rooms[cell].doors)if(set.has(to))seen.add(to)
 return seen.size===set.size
}
export function buildFootprints(map,seed,{singleCell=false,composite=false}={}){
 const owner=Array(GRID*GRID).fill(null)
 /** @type {Record<number,ReturnType<typeof roomShape>>} */
 const rooms={}
 for(const r of Object.values(map.rooms)){
  const shape=roomShape([r.id],[r.id]);rooms[shape.id]=shape;owner[r.id]=shape.id
 }
 const originalMain=new Set(map.main),physicalMain=new Set(map.main)
 const hidden=[map.secret,map.sup,map.ultra]
 const counts=hidden.map(i=>adjacentOwners(i,owner,physicalMain).length)
 // Keep all possible red access cells and all hidden/boss neighbours untouched.
 const protectedCells=new Set([map.boss,...hidden,...map.via].flatMap(i=>[i,...near(i)]))
 // A timed puzzle needs a full, unmerged cell. Keep a second fight when possible.
 const fights=map.main.filter(i=>map.rooms[i].type==='fight')
 let singles=fights.length
 let additions=0
 function candidates(cols,rows,emptyAllowed,omit=-1){
  const list=[]
  for(let id=0;id<GRID*GRID;id++){
   const cells=rect(id,cols,rows).filter((_,j)=>j!==omit);if(!cells.length)continue
   const members=cells.filter(i=>map.rooms[i]),missing=cells.filter(i=>!map.rooms[i])
   if(!members.length||members.some(i=>!originalMain.has(i)||map.rooms[i].type!=='fight'||rooms[owner[i]]?.cells.length!==1))continue
   if(composite&&singles-members.length<1)continue
   if(missing.length&&(!emptyAllowed||additions+missing.length>4||missing.some(i=>owner[i]!==null||protectedCells.has(i)||i%GRID===0||i%GRID===12||i<13||i>=156)))continue
   if(!connectedMembers(members,map))continue
   const next=owner.slice(),nextMain=new Set(physicalMain)
   for(const i of cells){next[i]=id;nextMain.add(i)}
   if(hidden.some((h,i)=>adjacentOwners(h,next,nextMain).length!==counts[i]))continue
   // Physical adjacency to boss must remain precisely its original sole entrance.
   if(near(map.boss).filter(i=>nextMain.has(i)).length!==1)continue
   list.push({cells,members,missing,rank:mix((seed>>>0)^id^0xD003^(cols<<8)^(rows<<16))})
  }
  return list.sort((a,b)=>a.missing.length-b.missing.length||a.rank-b.rank||a.cells[0]-b.cells[0])
 }
 function apply(c){
  const shape=roomShape(c.cells,c.members)
  for(const i of c.members)delete rooms[owner[i]]
  for(const i of c.cells){owner[i]=shape.id;physicalMain.add(i)}
  singles-=c.members.length
  rooms[shape.id]=shape;additions+=c.missing.length
 }
 if(!singleCell){
  // Prefer 2x2, then long rooms; permit bounded safe expansion when necessary.
  const style=mix(seed^0xC09)%5
  const bends=composite&&style<3?[0,1,2,3].flatMap(k=>candidates(2,2,true,k))
    .sort((a,b)=>a.missing.length-b.missing.length||a.rank-b.rank):[]
  const big=bends[0]??(!composite||style!==4?candidates(2,2,true)[0]:undefined)
  if(big)apply(big)
  for(let n=0;n<(composite?(big?0:1):2);n++){
   const options=[...candidates(2,1,true),...candidates(1,2,true)].sort((a,b)=>a.missing.length-b.missing.length||a.rank-b.rank)
   if(!options.length)break
   apply(options[0])
  }
 }
 if(composite&&!singleCell)for(const r of Object.values(rooms)){
  const narrow=r.cells.length===2&&(mix(seed^r.id^0x89b)&1)
  r.form=r.cells.length===3?'bend':r.cells.length===4?'quad':narrow?'long':r.cells.length===2?'double':'single'
  r.insetX=narrow&&r.rows===2?196:0
  r.insetY=narrow&&r.cols===2?72:0
  // z.x / z.y are the origins of the original centred art, cropped to a
  // smaller section. The camera, physics, spawns and ports use world pixels.
  const w=r.cols===2?680:CELL_W,h=r.rows===2?408:CELL_H
  r.width=w*r.cols;r.height=h*r.rows
  r.zones=r.cells.map(i=>{
   const u=(i%GRID-r.x)*w,v=(Math.floor(i/GRID)-r.y)*h
   const inner=d=>near(i).includes(i+d)&&r.cells.includes(i+d)
   return {x:u+(w-CELL_W)/2,y:v+(h-CELL_H)/2,left:u+(inner(-1)?0:80+r.insetX),right:u+w-(inner(1)?0:80+r.insetX),
    top:v+(inner(-13)?0:115+r.insetY),bottom:v+h-(inner(13)?0:65+r.insetY)}
  })
 }
 if(composite&&!singleCell){
  const pool=Object.values(rooms).filter(r=>r.cells.length===1&&map.rooms[r.anchor].type==='fight')
  pool.sort((a,b)=>Number(map.rooms[b.anchor].doors.length>1)-Number(map.rooms[a.anchor].doors.length>1)||map.rooms[a.anchor].seed-map.rooms[b.anchor].seed)
  if(pool.length)pool[0].puzzle=true
 }
 return {version:2,cellOwner:owner,rooms,added:additions,legacyFixture:singleCell}
}
export function ensureFootprint(layout,cell){
 if(layout.cellOwner[cell]!==null)return layout.rooms[layout.cellOwner[cell]]
 const shape=roomShape([cell],[cell]);layout.cellOwner[cell]=cell;layout.rooms[cell]=shape;return shape
}
export function footprintOf(layout,cell){return layout.rooms[layout.cellOwner[cell]]}
export function portId(from,to){return from*GRID*GRID+to}
// World geometry. Every exterior cell side is a segment; no interior walls.
// A physical neighbour without a real donor link is always a wall.
/** @typedef {{id:number,from:number,to:number,otherPort:number,side:number,state:'open'|'shut'|'wall',axis:'x'|'y',cross:'x'|'y',sign:number,plane:number,inner:number,center:number}} DungeonPort */
/** @param {(from:number,to:number)=>boolean} canLeave */
export function geometryFor(layout,map,cell,canLeave=(_from,_to)=>true){
 const shape=footprintOf(layout,cell),segments=[]
 /** @type {DungeonPort[]} */
 const ports=[]
 for(const i of shape.cells){
  const [x,y]=xy(i)
  for(let side=0;side<4;side++){
   const other=i+sides[side],valid=near(i).includes(other)
   if(valid&&layout.cellOwner[other]===shape.id)continue
   const w=shape.width/shape.cols,h=shape.height/shape.rows
   const ox=(x-shape.x)*w+(w-CELL_W)/2+[0,-1,0,1][side]*((CELL_W-w)/2+(shape.insetX||0))
   const oy=(y-shape.y)*h+(h-CELL_H)/2+[1,0,-1,0][side]*((CELL_H-h)/2+(shape.insetY||0))
   const linked=valid&&map.rooms[i]?.doors.includes(other)&&map.rooms[other]?.doors.includes(i)
   const state=linked?(canLeave(i,other)?'open':'shut'):'wall'
   const edge={cell:i,side,ox,oy,state,boss:!!linked&&map.rooms[other].type==="boss"}
   if(linked){
    const vertical=side===0||side===2,sign=side===1||side===2?1:-1
    const plane=vertical?oy+(side===0?40:500):ox+(side===1?920:40)
    const inner=vertical?oy+(side===0?115:475):ox+(side===1?880:80)
    const center=vertical?ox+480:oy+285
    const port={id:portId(i,other),from:i,to:other,otherPort:portId(other,i),side,state,axis:vertical?'y':'x',cross:vertical?'x':'y',sign,plane,inner,center}
    ports.push(port);edge.target=map.rooms[other].type;edge.port=port.id;edge.breach=[i,other].some(id=>map.rooms[id].type.includes('SECRET'))
   }
   segments.push(edge)
  }
 }
 return {...shape,seed:map.rooms[shape.anchor].seed,type:map.rooms[shape.anchor].type,legacyFixture:layout.legacyFixture,segments,ports}
}
export function arrivalAt(geometry,port){
 const axis=port.axis,cross=port.cross,dir=[0,2,4,6][port.side]
 const inside=port.sign<0?Math.max(port.plane+64,port.inner+16):Math.min(port.plane-64,port.inner-16)
 return {[axis]:inside,[cross]:port.center,dir}
}
export function cameraOffset(geometry,point){
 return {x:Math.max(0,Math.min(geometry.width-CELL_W,point.x-CELL_W/2)),y:Math.max(0,Math.min(geometry.height-CELL_H,point.y-CELL_H/2))}
}
