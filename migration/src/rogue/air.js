// A transformation or an item can own the request. The review key is only
// one possible caller. No permanent inventory or stat changes live here.
const low=new Set(['rock','stump','pot','roots','chest','mushroom'])
export const elevation=(air,clock)=>air*(20+2.35*Math.sin(clock*.093))
export class Glide{
 requested=false
 ticks=0
 blocked=false
 get air(){const t=this.ticks/23;return t*t*(3-2*t)}
 set(on){this.requested=!!on}
 cross=(b,d,gap)=>{
  if(!low.has(b.kind))return false
  if(d<gap)this.blocked=true
  return true
 }
 step(p,enabled,dead){
  if(dead||!enabled)this.set(false)
  const wait=this.blocked&&!dead&&enabled
  if(!enabled)this.ticks=0
  else if(this.requested)this.ticks=Math.min(23,this.ticks+1)
  else if(!wait||this.ticks>16)this.ticks=Math.max(0,this.ticks-1)
  this.blocked=false
  if(this.ticks>=13&&!dead){
   if(!p.clearLow)Object.defineProperty(p,'clearLow',{value:this.cross,configurable:true})
  }
  else if(p.clearLow===this.cross)delete p.clearLow
 }
}
