import {elevation} from './air.js'
// The same ground origin and orientation numbering as the campaign.
export const release=[[16.24,-10.64],[-24.64,-12.32],[-25.2,-32.48],[-25.76,-48.16],[28.56,-52.08],[28,-49.28],[28,-32.48],[28,-13.44]]
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,u)=>a+(b-a)*u
const ease=t=>clamp(t)**2*(3-2*clamp(t))
const tau=Math.PI*2
// A foot spends half the stride at a fixed world point, then clears the floor.
export function foot(t,stride=46){
 const u=t-Math.floor(t)
 if(u<.5)return [stride*(.25-u),0]
 const f=(u-.5)*2
 return [stride*(ease(f)*.5-.25),Math.sin(Math.PI*f)**1.6*4.6]
}
export class Motion{
 constructor(){this.phase=.25;this.walk=0;this.aim=0;this.clock=0;this.heading=0}
 advance(p,attack){
  const d=this.x==null?0:Math.hypot(p.x-this.x,p.y-this.y)
  this.x=p.x;this.y=p.y;this.clock++
  // Blend the gait basis through turns. Looking or shooting never changes it.
  const active=p.moving&&d>0&&d<6
  const to=p.dir*Math.PI/4
  if(this.gait==null||d>30)this.gait=to
  const diff=Math.atan2(Math.sin(to-this.gait),Math.cos(to-this.gait))
  this.gait+=Math.sign(diff)*Math.min(Math.abs(diff),.54)
  if(d>30)this.walk=0
  this.walk=clamp(this.walk+(active?.18:-.15))
  if(active)this.phase=(this.phase+d/40)%1
  if(attack){this.aim=10;this.heading=attack.dir}
  else if(this.aim)this.aim--
  else this.heading=p.dir
 }
}
export function pose(m,p,attack,action={}){
 const {phase,walk,clock}=m
 const seat=action.seat||0,meal=action.meal||0,reach=action.reach||0,fall=action.fall||0
 const dir=seat?0:attack?.dir??m.heading
 const a=dir*Math.PI/4,b=seat?0:(m.gait??p.dir*Math.PI/4),fx=-Math.sin(a),fy=Math.cos(a)
 const vx=-Math.sin(b),vy=Math.cos(b),cycle=Math.sin(tau*phase),swing=Math.cos(tau*phase)
 const air=(action.air||0)*(1-seat)*(1-fall)
 const altitude=elevation(air,clock)
 const stride=walk*(1-seat)*(1-fall)*(1-air),weight=cycle*stride
 const age=attack?.age||0,hit=attack?.release||.069,end=attack?.duration||.23
 const wind=attack?ease(age/(.54*hit))*(1-ease((age-.54*hit)/(.46*hit))):0
 const blow=attack?ease((age-.54*hit)/(.46*hit))*(1-ease((age-hit-.022)/(end-hit-.022))):0
 const step=1.85*weight*weight,breath=Math.sin(clock*.071)*(1-stride)
 const bend=reach*13+seat*4+fall*18
 const travel=walk*(1-seat)*(1-fall)
 const lean=vx*travel*(2.5+air*2)+fx*(reach*9+blow*3.5-wind*3)+(Math.abs(fy)>.6?weight*1.6:0)
 const hips=[vx*travel*.62+reach*fx*2,-20+step*.48+bend*.53-seat*2]
 const center=[lean,-32+step+breath*.72+bend+reach*fy*2]
 const head=[lean*1.19,-60+step*.7+breath*.8+bend*1.18+reach*fy*4+meal*2.7+Math.sin(clock*.09)*.3]
 const legs=[],arms=[]
 for(const z of [-1,1]){
  const [offset,height]=foot(phase+(z<0?.5:0),40)
  const run=offset*stride,up=height*stride
  const hip=[hips[0]+z*vy*5.2,hips[1]-z*vx*2]
  const trail=air*(3.4+walk*3.1+z*.65)
  const drift=Math.sin(clock*.093+z*1.45)
  const x=z*vy*6.5+z*vx*2.7*(1-stride)+vx*(run-trail)+air*(1.4*drift-z*vx*7.9)
  const y=-z*vx*3.1+vy*(run*.5-trail*.29)-up-air*(3.3+z*.8+drift)
  const toe=[mix(x,z*9.4,seat),mix(y,3+Math.sin(clock*.12+z)*1.8,seat)]
  // The calf axis passes through the same boot pivot at all poses.
  const angle=vx*(-run*.028+up*.028+air*(.24+walk*.16+z*.13))-seat*z*.14
  const knee=[toe[0]+Math.sin(angle)*14,toe[1]-Math.cos(angle)*14]
  legs.push({hip,z,toe,knee,zOrder:y+up*.7,lift:up,tilt:angle})
  const shoulder=[center[0]+fy*z*11.3,center[1]-5-z*fx*2.7]
  const lead=(fx<-.1?-1:1)
  const use=z===lead
  let wrist=[shoulder[0]+fy*z*4.4+fx*3+vx*swing*z*8*stride,shoulder[1]+17+vy*swing*z*6*stride+weight*z]
  if(use){
   const [hx,hy]=action.anchor||release[dir]
   const lift=[shoulder[0]-fx*22+z*2,shoulder[1]-7-fy*4]
   for(let i=0;i<2;i++)wrist[i]=mix(mix(wrist[i],lift[i],wind),i===0?hx:hy,blow)
   wrist[0]=mix(wrist[0],fx*19+fy*10,reach)
   wrist[1]=mix(wrist[1],-3-fx*z*3+fy*4,reach)
  }else{
   wrist[0]-=fx*(8*blow-5*wind)
   wrist[1]-=4*blow+3*reach
  }
  wrist[0]=mix(wrist[0],z*10,seat);wrist[1]=mix(wrist[1],-17,seat)
  if(z===1){wrist[0]=mix(wrist[0],4,meal);wrist[1]=mix(wrist[1],head[1]+14,meal)}
  if(!use||!attack){
   wrist[0]+=air*(z*fy*4-vx*7)
   wrist[1]-=air*(4+Math.sin(clock*.093+z))
  }
  const elbow=[mix(shoulder[0],wrist[0],.47)+z*3.5*fy-fx*4, mix(shoulder[1],wrist[1],.5)+3.6+meal*3]
  arms.push({z,shoulder,elbow,wrist,use,front:Math.abs(fx)<.1?fy>0:z*fx<0||use&&(blow>0||reach>0)})
 }
 return {head,hips,center,air,altitude,walkDir:(Math.round(b*4/Math.PI)%8+8)%8,legs:legs.sort((a,b)=>a.zOrder-b.zOrder),arms,dir,fx,fy,tilt:weight*.034+vx*air*walk*.115+fx*(reach*.38+blow*.12-wind*.16),wind,blow,reach,seat,meal,fall}
}
