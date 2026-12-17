// Shared encounter motion. Everything advances on simulation ticks, never on draw.
import {ATTACKS} from '../art/dungeon-003/guardian/boss-rules.mjs'

const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
const unit=Math.PI/4
const turn=(from,to,limit)=>{
 const d=Math.atan2(Math.sin(to-from),Math.cos(to-from))
 return from+Math.max(-limit,Math.min(limit,d))
}
export const octant=a=>(Math.round(a/unit)%8+8)%8

// phase, weight shift forward, vertical compression, roll, leading wrist
// forward/lift, other wrist forward/lift, spread, claw extension, brace.
const rest=[0,0,0,0,0,0,0,0,0,0,0]
export const keys={
 sweep:[rest,[.24,-3,3,-.03,-6,3,2,-1,1,0,0],
  [.68,-9,-3,-.09,-13,28,5,0,6,.22,0],
  [.83,-8,-4,-.08,-10,34,4,0,7,.38,0],
  [1,9,7,.083,37,8,-6,-2,-5,1,0],
  [1.13,10,9,.095,40,-5,-9,-1,-12,1,0],
  [1.38,4,6,.055,18,-10,-6,0,-6,.62,0],[1.76,-1,-1,-.01,-2,2,1,2,0,0,0],[2,...rest.slice(1)]],
 slam:[rest,[.22,-1,7,0,0,-5,0,-5,4,0,0],
  [.62,-4,-8,.018,5,41,5,38,12,.5,0],
  [.82,-5,-9,.017,7,46,7,45,11,.63,0],
  [.92,1,-3,0,14,30,14,30,5,.9,0],
  [1,8,17,0,20,-7,20,-7,-9,1,0],
  [1.09,7,15,0,22,-9,22,-9,-7,1,0],
  [1.3,4,9,0,14,-4,14,-4,0,.7,0],[1.72,-1,-3,0,-2,6,-2,6,2,0,0],[2,...rest.slice(1)]],
 roots:[rest,[.23,1,5,0,7,0,7,0,-9,0,0],
  [.57,-2,-6,-.026,3,23,3,17,4,0,0],
  [.8,-4,-9,.018,-5,32,-5,31,14,0,0],
  [.92,-2,-5,0,0,27,0,27,17,0,0],
  [1,3,10,0,7,0,7,0,20,0,0],
  [1.15,3,11,0,10,-3,10,-3,19,0,0],
  [1.58,-1,-2,0,3,7,3,7,8,0,0],[2,...rest.slice(1)]],
 charge:[rest,[.36,-6,5,-.025,7,6,-4,0,-3,0,.2],
  [.79,-11,11,-.04,13,9,-10,4,-6,0,.65],
  [.94,-6,10,0,19,8,-11,4,-6,0,.8],
  [1,9,7,.04,24,7,-13,6,-6,.14,1],
  [1.1,14,12,.045,27,4,-9,2,-3,.18,1],
  [1.36,-3,3,-.025,3,-3,3,-1,8,0,.23],[1.68,-2,-2,0,-4,4,1,2,2,0,0],[2,...rest.slice(1)]]
}
export function track(s,recovery){
 if(s.state==='phaseShift')return ['roots',.8*Math.sin(Math.PI*s.ticks/48)]
 const h=ATTACKS[s.attack]
 if(!h)return ['sweep',0]
 if(s.state==='windup')return [s.attack,1-s.ticks/h.windup]
 if(s.state==='active')return [s.attack,1]
 if(s.state==='recover')return [s.attack,2-s.ticks/(recovery||h.recover)]
 return ['sweep',0]
}
export function sample(name,u){
 const a=keys[name]
 let i=1
 while(i<a.length-1&&u>a[i][0])i++
 const left=a[i-1],right=a[i]
 const f=smooth((u-left[0])/(right[0]-left[0]))
 return f===1?right:f===0?left:left.map((v,j)=>mix(v,right[j],f))
}

// A planted foot remains at its world position for the support phase.
// Replan the loose foot against the current heading on every tick.
export class Feet{
 constructor(x,y,gap,period,lead=0){
  this.x=x;this.y=y;this.gap=gap;this.period=period;this.next=lead
  this.feet=[-1,1].map(side=>({x:x+gap*side,y,z:0,side}))
  this.pace=0;this.blend=0
 }
 step(x,y,rush=false){
  const dx=x-this.x,dy=y-this.y,speed=Math.hypot(dx,dy)
  this.x=x;this.y=y
  const n=rush?4:this.period
  this.blend=mix(this.blend,Number(speed>.01),.31)
  if(speed>.01)this.pace+=Math.PI/n
  if(!this.swing){
   const err=this.feet.map(f=>Math.hypot(x+f.side*this.gap-f.x,y-f.y))
   if(speed>.01||Math.max(...err)>.5){
    const j=speed>.01?this.next:Number(err[1]>err[0])
    this.next=1-j
    this.swing={j,k:0,from:{...this.feet[j]}}
   }
  }
  if(!this.swing)return
  const q=this.swing,f=this.feet[q.j]
  const t=clamp(++q.k/n),lead=n*(1.4-t)
  f.x=mix(q.from.x,x+f.side*this.gap+dx*lead,smooth(t))
  f.y=mix(q.from.y,y+dy*lead,smooth(t))
  f.z=t===1?0:Math.sin(Math.PI*t)*this.gap*(rush?.55:.29)*(speed>.01?1:.52)
  if(t===1)this.swing=null
 }
}
export class SporeMotion{
 constructor(s){
  this.angle=s.aim;this.row=octant(s.aim)
  this.legs=new Feet(s.x,s.y,18,9)
  this.buds=new Map()
  this.credit=10
 }
 tick(boss,game,advanceWorld=true){
  const s=boss.s,old=s.state
  boss.tick(game)
  if(old==='recover'&&s.state==='idle'){
   this.credit+=s.ticks
   s.ticks+=Math.floor(this.credit/20);this.credit%=20
  }
  // Campaign has already resolved hero movement, contacts and shots.
  if(advanceWorld)game.step()
  this.update(s,game.snapshot().actors)
 }
 update(s,actors=[]){
  this.angle=turn(this.angle,s.aim,Math.PI/15)
  const d=this.angle-this.row*unit
  if(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>unit*.57)this.row=octant(this.angle)
  this.legs.step(s.x,s.y,s.attack==='charge'&&(s.state==='active'||s.state==='recover'&&s.ticks>=ATTACKS.charge.recover-1))
  for(const w of actors){
   if(w.type!=='runner')continue
   if(!w.hp){this.buds.delete(w.id);continue}
   let b=this.buds.get(w.id)
   if(!b){
    b={legs:new Feet(w.x,w.y,6,7,w.id%2),angle:Math.PI/2}
    this.buds.set(w.id,b)
   }
   if(!(w.rising>0))b.angle=turn(b.angle,w.angle,.24)
   b.legs.step(w.x,w.y)
  }
 }
}
