import type {CasematesArt} from './art'
import type {Architecture} from './templates'
import {inPit,type Pit} from './navigation.ts'
import {stream} from '../drops.ts'

// Merge the exposed runs of touching rectangles. An internal seam never
// receives a rim, a wall face or a double outline. Holes retain their floor.
export function boundary(pits:Pit[]){
 const edges:{x:number,y:number,n:number,side:number}[]=[]
 for(const vertical of [false,true]){
  const coords=(v:boolean)=>[...new Set(pits.flatMap(q=>v?[q.y,q.y+q.h]:[q.x,q.x+q.w]))].sort((a,b)=>a-b)
  const along=coords(vertical)
  for(const a of coords(!vertical)){
   let last
   for(let i=1;i<along.length;i++){
    const l=along[i-1],r=along[i],m=(l+r)/2
    const inside=(d:number)=>inPit(vertical?{x:a+d,y:m}:{x:m,y:a+d},pits)
    const high=inside(.01),low=inside(-.01)
    if(high===low){last=undefined;continue}
    const side=vertical?(high?3:1):(high?0:2)
    if(last&&last.side===side)last.n+=r-l
    else{last={x:vertical?a:l,y:vertical?l:a,n:r-l,side};edges.push(last)}
   }
  }
 }
 return edges
}
export function cliffs(c:CanvasRenderingContext2D,art:CasematesArt,plan:Architecture,seed:number){
 const rand=stream(seed^0x21734),edges=boundary(plan.pits)
 c.save()
 c.beginPath()
 for(const q of plan.pits)c.rect(q.x,q.y,q.w,q.h)
 c.fillStyle='#170e14';c.fill()
 c.save();c.clip()
 for(const e of edges)if(e.side===0){
  const count=Math.ceil(e.n/32),w=e.n/count
  for(let i=0;i<count;i++)art.stamp(c,'cliff'+rand(4),e.x+i*w-.5,e.y,w+1,36+rand(10))
 }
 c.restore()
 // Join the horizontal and vertical ends with a chamfered keystone.
 // A corner belongs to a single edge pair, including the inside of a ring.
 const joints=new Map<string,{x:number,y:number,dx:number,dy:number}>()
 const joint=(x:number,y:number,dx:number,dy:number)=>{
  const k=x+':'+y,p=joints.get(k)??{x,y,dx:0,dy:0}
  p.dx+=dx;p.dy+=dy;joints.set(k,p)
 }
 for(const e of edges){
  const v=e.side%2,r=Math.min(10,e.n*.25)
  joint(e.x,e.y,v?0:r,v?r:0)
  joint(e.x+(v?0:e.n),e.y+(v?e.n:0),v?0:-r,v?-r:0)
  c.save();c.translate(e.x,e.y)
  if(v)c.rotate(Math.PI/2)
  c.fillStyle='#210f18';c.fillRect(r-3,-5,e.n-2*r+6,10)
  const count=Math.max(1,Math.round((e.n-2*r)/29)),w=(e.n-2*r)/count
  for(let i=0;i<count;i++){
   const h=12+rand(6)
   c.save();c.translate(r+(i+.5)*w,rand(5)-2);c.rotate((rand(13)-6)*.017)
   art.stamp(c,'lip'+rand(4),-w/2-1.6,-h/2,w+3.2,h)
   c.restore()
  }
  c.restore()
 }
 for(const {x,y,dx,dy} of joints.values()){
  const w=Math.hypot(dx,dy)+7
  c.save();c.translate(x+dx*.42,y+dy*.42);c.rotate(Math.atan2(dy,-dx))
  art.stamp(c,'lip'+rand(4),-w/2,-8,w,17)
  c.restore()
 }
 for(const d of plan.decor){
  const key=d.art
  art.label(c,key,d.x,d.y-(key==='column'||key==='pier'?17:4),d.w)
 }
 c.restore()
}
