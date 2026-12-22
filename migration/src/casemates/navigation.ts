import type {DungeonGeometry} from '../core'
import type {Block} from '../breakables'
import {centerOf} from './theme.ts'
type Point={x:number,y:number}
export type Pit=Point & {w:number,h:number}
export function inPit(p:Point,pits:Pit[],pad=0){
 return pits.some(q=>p.x>=q.x-pad&&p.x<q.x+q.w+pad&&p.y>=q.y-pad&&p.y<q.y+q.h+pad)
}
// A node is a whole 20px square. Inflate the blocked region by half a cell
// in both axes as well as by the hero's radius. Orthogonal edges then have
// continuous clearance, even when both endpoint distances are just sufficient.
const step=20
export class WalkGrid {
 cols:number
 rows:number
 mask:Uint8Array
 count=0
 constructor(g:DungeonGeometry,pits:Pit[],blocks:Block[],traps:Point[]){
  this.cols=Math.ceil(g.width/step);this.rows=Math.ceil(g.height/step)
  const n=this.cols*this.rows,mask=this.mask=new Uint8Array(n)
  for(const z of g.zones!){
   const l=Math.ceil((z.left-10)/step),r=Math.floor((z.right-10)/step)
   for(let j=Math.ceil((z.top-10)/step);j*step+10<=z.bottom;j++)mask.fill(1,j*this.cols+l,j*this.cols+r+1)
  }
  for(const q of pits){
   const l=Math.max(0,Math.floor((q.x-16)/20)),r=Math.min(this.cols,Math.ceil((q.x+q.w+16)/20))
   for(let j=Math.max(0,Math.floor((q.y-16)/20));j<Math.min(this.rows,Math.ceil((q.y+q.h+16)/20));j++)
    mask.fill(0,j*this.cols+l,j*this.cols+r)
  }
  const exclude=(q:Point,r:number)=>{
   for(let j=Math.max(0,Math.floor((q.y-r)/step));j<this.rows&&j*step<=q.y+r;j++)
    for(let i=Math.max(0,Math.floor((q.x-r)/step));i<this.cols&&i*step<=q.x+r;i++){
     const x=Math.max(0,Math.abs(i*step+10-q.x)-10),y=Math.max(0,Math.abs(j*step+10-q.y)-10)
     if(x*x+y*y<=r*r)mask[j*this.cols+i]=0
    }
  }
  blocks.forEach(q=>exclude(q,q.radius+16));traps.forEach(q=>exclude(q,44))
  const first=this.index(centerOf(g))
  if(mask[first]!==1)return
  const queue=new Int32Array(n)
  queue[0]=first;mask[first]=2
  let end=1
  for(let k=0;k<end;k++){
   const i=queue[k]
   for(const a of [i-this.cols,i+this.cols,i-1,i+1])if(mask[a]===1){mask[a]=2;queue[end++]=a}
  }
  this.count=end
 }
 index(p:Point){return Math.floor(p.y/step)*this.cols+Math.floor(p.x/step)}
 point(i:number){return {x:i%this.cols*step+10,y:Math.floor(i/this.cols)*step+10}}
 reached(p:Point){return this.mask[this.index(p)]===2}
 waypoint(p:Point,hero:Point){return guide(this,p,hero)}
 near(p:Point,n=1){
  const k=this.index(p)
  if(this.mask[k]===2)return k
  let best=-1,d=Infinity
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
   if(k%this.cols+i<0||k%this.cols+i>=this.cols)continue
   const u=k+i+j*this.cols
   if(this.mask[u]!==2)continue
   const q=this.point(u),cost=(p.x-q.x)**2+(p.y-q.y)**2
   if(cost<d){best=u;d=cost}
  }
  return best
 }
 // Check *potential* breaches too, so revealing a wall never rebuilds the plan.
 valid(g:DungeonGeometry){
  return this.count>90&&g.segments.every(e=>{
   const x=e.ox+[480,856,480,104][e.side],y=e.oy+[131,285,436,285][e.side]
   return this.reached({x,y})
  })
 }
}
// Shared reverse search for all ground enemies, recomputed only when the target
// changes cell. A flyer can be above the void but its landing node is reachable.
const fields=new WeakMap<WalkGrid,{target:number,next:Int32Array}>()
export function guide(grid:WalkGrid,p:Point,hero:Point){
 const src=grid.near(p,3),target=grid.near(hero,8)
 if(src<0||target<0||src===target)return hero
 let field=fields.get(grid)
 if(!field||field.target!==target){
  const next=new Int32Array(grid.mask.length).fill(-1),q=new Int32Array(next.length)
  let end=1;q[0]=target;next[target]=target
  for(let i=0;i<end;i++){
   const k=q[i]
   for(const v of [k+1,k-1,k+grid.cols,k-grid.cols])
    if(grid.mask[v]===2&&next[v]===-1){next[v]=k;q[end++]=v}
  }
  fields.set(grid,field={target,next})
 }
 const next=field.next[src]
 return grid.point(grid.reached(p)&&next>=0?next:src)
}
