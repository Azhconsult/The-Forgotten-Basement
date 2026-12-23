import type {DungeonGeometry} from '../core'
import type {Drop} from '../drops'
import {inPit} from './navigation.ts'

// The last slot belongs to the non-coin bonus. Rotate the whole group together
// so it stays legible, with zero impact on rolls, receipts or pickup radii.
export function spreadRewards(g:DungeonGeometry,box:Drop,items:Drop[]){
 const plan=g.plan,arch=plan?.architecture
 const allowed=(x:number,y:number)=>{
  if(!g.zones?.some(z=>x>=z.left&&x<=z.right&&y>=z.top&&y<=z.bottom))return false
  if(arch&&inPit({x,y},arch.pits,16))return false
  if(arch&&box.id!=='island'&&!arch.nav.reached({x,y}))return false
  return !plan?.blocks.some(b=>Math.hypot(x-b.x,y-b.y)<b.radius+20)
 }
 const count=items.length
 // The island has four clipped corners. Keep the bonus on the left,
 // opposite the ruined pillar, and use both ends of each narrow arm.
 if(box.id==='island'&&count<=6){
  const sockets=[[-62,0],[62,0],[-22,62],[22,-62],[22,62],[-22,-62]]
  items.forEach((d,i)=>{
   const [x,y]=sockets[count-1-i]
   d.x=box.x+x;d.y=box.y+y;d.offset=x;d.dy=y
  })
  return
 }
 for(const radius of [62,56,50]){
  for(let turn=0;turn<12;turn++){
   const points=items.map((_,i)=>{
    const a=2*Math.PI*(i+1+turn/12)/count
    return {x:Math.round(Math.cos(a)*radius),y:Math.round(Math.sin(a)*radius)}
   })
   if(!points.every(p=>allowed(box.x+p.x,box.y+p.y)))continue
   items.forEach((d,i)=>{
    const {x,y}=points[i]
    d.x=box.x+x;d.y=box.y+y;d.offset=x;d.dy=y
   })
   return
  }
 }
 // Narrow bank near the centre of a reliquary. Reserve space for the
 // bonus first and spread the remaining coins along the connected shore.
 const placed:Drop[]=[]
 for(const d of [...items].reverse()){
  let best=-1,x=box.x,y=box.y
  for(const r of [62,84,108]){
   for(let i=0;i<24;i++){
    const a=i*Math.PI/12,u=box.x+Math.round(r*Math.cos(a)),v=box.y+Math.round(r*Math.sin(a))
    if(!allowed(u,v))continue
    const score=Math.min(60,...placed.map(q=>Math.hypot(u-q.x,v-q.y)))
    if(score>best){best=score;x=u;y=v}
   }
   if(best>=48||box.id==='island')break
  }
  d.x=x;d.y=y;d.offset=x-box.x;d.dy=y-box.y
  placed.push(d)
 }
}
