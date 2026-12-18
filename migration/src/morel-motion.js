// Fixed 60 Hz. A single articulated pose feeds both rendering and hit detection.
import {Feet,octant} from './spore-motion.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const rest=[0,0,0,0,0,0,0,0,0]
// phase, sink, lean, active reach/lift, passive reach/lift, spread, jaw
export const morelKeys={
 wave:[rest,[.35,4,-5,-9,4,0,0,2,0],[.78,-5,-9,-18,18,0,0,6,.64],[1,10,9,34,-8,0,0,2,1],[1.22,8,7,27,-4,0,0,0,.3],[1.66,1,-1,0,2,0,0,0,0],[2,...rest.slice(1)]],
 triple:[rest,[.4,3,-2,-4,4,0,0,3,.32],[.84,-4,-5,-9,11,0,0,5,.9],[1,1,2,0,0,0,0,0,1],[1.13,0,-5,-9,5,0,0,3,.6],[1.65,0,0,0,0,0,0,0,0],[2,...rest.slice(1)]],
 overhead:[rest,[.42,3,-5,-7,14,0,0,3,.22],[.88,-9,-6,-10,36,0,0,8,.95],[1,15,7,6,-18,0,0,6,1],[1.15,10,5,3,-13,0,0,4,.5],[1.78,-2,0,0,1,0,0,0,0],[2,...rest.slice(1)]]
}
const slope=(a,b,c,j)=>{if(!a||!c)return 0;const p=(b[j]-a[j])/(b[0]-a[0]),q=(c[j]-b[j])/(c[0]-b[0]);return p*q<=0?0:2*p*q/(p+q)}
export function morelPose(name,u){const a=morelKeys[name]||morelKeys.wave;let i=1;while(i<a.length-1&&u>a[i][0])i++;const l=a[i-1],r=a[i],h=r[0]-l[0],t=clamp((u-l[0])/h);return l.map((v,j)=>v+(r[j]-v)*smooth(t)+h*t*(1-t)*((1-t)*slope(a[i-2],l,r,j)-t*slope(l,r,a[i+1],j)))}
export class MorelMotion{
 constructor(s){
  this.angle=s.aim;this.row=octant(s.aim);this.legs=new Feet(s.x,s.y,32,10)
  this.waves=[];this.pose=rest;this.open=0;this.side=-1;this.age=0;this.cycle=0;this.step=0;this.time=0
  this.update({s})
 }
 update(boss){
  const s=boss.s,delta=Math.atan2(Math.sin(s.aim-this.angle),Math.cos(s.aim-this.angle))
  const turn=this.cue&&this.cue.kind!=='triple'&&this.cue.elapsed>this.cue.wind*.55?.068:.19
  this.angle+=Math.max(-turn,Math.min(turn,delta))
  const d=this.angle-this.row*Math.PI/4
  if(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>Math.PI*.142)this.row=octant(this.angle)
  this.legs.step(s.x,s.y)
  const q=this.cue
  const recoil=q?Math.max(0,q.elapsed-q.wind-q.hold)/q.recovery:0
  if(s.hp)this.pose=q?morelPose(q.kind,q.elapsed<q.wind?q.elapsed/q.wind:1+recoil):rest
  const [,sink,lean,reach,lift,,,spread,jaw]=this.pose.map(v=>s.hp?v:v*smooth((s.ticks-66)/24))
  const dx=Math.cos(this.angle),dy=Math.sin(this.angle),sway=this.legs.blend*Math.sin(this.legs.pace)
  const death=s.hp?0:clamp(1-s.ticks/90),fall=smooth(death*1.6),breath=Math.sin(this.age*.075)
  const twist=this.stage==='turn'?Math.sin((this.time+1)*Math.PI/30)*this.side:0
  const bx=dx*lean+dx*3.2+twist*6+Math.sin(this.age*.9)*(boss.flash||0)*.46,by=sink*.55-Math.abs(sway)*2+fall*26+breath*1.65
  this.body={bx,by,sway,fall,death,twist}
  if(death&&!this.collapse)this.collapse=this.heads
  this.heads=[-1,1].map(side=>{
   const active=q?.side===side,plate=side===this.side?this.open:0
   const distance=active?reach:-reach*.16
   const h={side,plate,jaw:active?jaw:0,
    x:bx+side*(34-9*Math.abs(dx)+plate*7+fall*18+(active?spread:0))+dx*distance,
    y:-83+by+side*dx*8-5*Math.abs(dx)+dy*distance*.62-(active?lift:lift*.14)+fall*20-plate*6+Math.sin(this.age*.085+side)*2.5,
    rot:side*(.01+fall*.65+plate*.1)+dx*distance*.006+sway*.035}
   // A locked muzzle is the end of the windup, even during breathing.
   if(active){
    const u=q.elapsed/q.wind
    const shot=q.kind==='triple',high=q.kind==='overhead'
    const blend=shot?.46:high?.52:q.second?.76:.64
    const weight=smooth((u-1+blend)/blend)*
     (1-smooth((recoil-.09)/.73))
    // The neck drives the leading edge. A ground shock carries the remaining distance.
    const tx=shot?q.x:q.x+dx*48
    const ty=shot?q.y:s.y-26+dy*31
    let ux=tx-s.x-dx*7-side*22,uy=ty-s.y-17+75
    const k=shot?1:Math.min(1,79/Math.max(1,Math.hypot(ux,uy)))
    const arc=shot?0:Math.sin(Math.PI*weight)*(q.elapsed<=q.wind?1:-.32)
    h.x+=(side*22+ux*k-h.x)*weight+side*arc*(high?8:9)
    h.y+=(-75+uy*k-h.y)*weight-arc*(high?16:6)
    h.rot+=weight*dx*.14
   }
   if(q&&!active&&q.kind!=='triple'){
    // Counterbalance the swing across the fork. The resting cap clears the striking cap.
    const u=q.elapsed/q.wind,v=recoil
    const cross=clamp(-q.side*dx)
    const brace=smooth((u-.38)/.55)*(1-smooth((v-.09)/.85))
    h.y-=brace*(9+cross*22)
    h.x+=brace*(side*8-dx*13)
    h.rot+=brace*side*.17
   }
   if(death&&this.collapse){
    const from=this.collapse.find(h=>h.side===side),u=smooth(death*3)
    for(const k of ['x','y','rot','jaw'])h[k]=from[k]+(h[k]-from[k])*u
   }
   if(!this.walkPreview)h.y=Math.max(h.y,61-s.y)
   h.mx=s.x+h.x+dx*7;h.my=s.y+h.y+17
   return h
  }).sort((a,b)=>a.y-b.y)
 }
 static seek(boss,at){
  const s=boss.s,start=Math.max(0,Math.floor(at/20)*20-40)
  const place=i=>{const d=i*boss.variant.speed;s.x=480+d*Math.cos(s.aim);s.y=310+d*Math.sin(s.aim)}
  place(start)
  const m=new MorelMotion(s)
  m.walkPreview=true
  for(let i=start+1;i<=at;i++){place(i);m.age=i;m.update(boss)}
  return m
 }
}
