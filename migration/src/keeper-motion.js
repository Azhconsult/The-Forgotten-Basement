// The golem leads with the shoulders. Feet stay locked in world space.
// phase, advance, crouch, torso roll, lead reach/lift, other reach/lift,
import {ATTACKS} from '../art/dungeon-003/guardian/boss-rules.mjs'
// lateral spread, wrist rotation (turns / 2), ember intensity
import {Feet,octant,track} from './spore-motion.js'

const rest=[0,0,0,0,0,0,0,0,0,0,0]
const end=[2,...rest.slice(1)]
export const keeperKeys={
 sweep:[rest,[.24,-3,6,.02,-4,-1,3,2,2,.03,0],
  [.62,-8,-4,-.115,-1,57,9,10,9,.7,0],
  [.82,-6,-8,-.14,10,86,10,15,4,.99,0],
  [.91,1,-1,-.04,21,59,3,7,5,.67,0],
  [1,12,17,.13,39,-7,11,0,-8,.02,0],
  [1.12,12,17,.125,40,-7,13,-1,-8,0,0],
  [1.45,5,11,.05,19,-4,7,2,-3,.03,0],
  [1.81,-2,-2,-.01,-2,3,0,0,0,0,0],end],
 slam:[rest,[.25,1,7,.01,5,-2,5,-2,-3,.015,.05],
  [.58,-3,-9,-.015,2,12,2,12,11,.06,.36],
  [.81,-4,-12,0,-2,16,-2,16,14,.08,.72],
  [.91,0,1,0,5,5,5,5,7,.03,.91],
  [1,4,26,0,8,-6,8,-6,-5,0,1],
  [1.08,4,24,0,9,-6,9,-6,-6,0,.76],
  [1.4,-2,-5,.01,2,6,2,6,5,.03,.16],
  [1.73,0,2,0,1,0,1,0,0,0,0],end],
 roots:[rest,[.2,-2,6,.02,-3,-3,-2,-1,-2,0,0],
  [.57,-3,-5,-.05,3,41,4,29,16,.43,0],
  [.82,-4,-9,0,4,63,4,63,19,.7,0],
  [.94,1,4,0,7,27,7,27,23,.31,0],
  [1,4,13,0,12,-5,12,-5,14,0,0],
  [1.17,4,14,.01,11,-4,11,-4,13,0,0],
  [1.54,0,-4,0,-3,6,-3,6,7,.04,0],end],
 charge:[rest,[.3,-4,4,.02,-4,5,2,8,1,.04,0],
  [.7,-12,13,.08,4,11,-12,8,-6,.2,0],
  [.9,-10,12,.07,10,12,-9,14,-4,.25,0],
  [1,11,7,-.05,29,18,8,13,-5,.39,0],
  [1.08,15,16,-.075,32,8,13,3,0,.29,0],
  [1.31,-5,3,.04,2,-1,-1,0,10,.07,0],
  [1.61,1,-2,.01,-1,4,-2,4,3,.01,0],end]
}
// Monotone cubic with a shared tangent through moving keys. No stop on
// every intermediate key, no overshoot at planted fists or extreme poses.
const slope=(a,b,c,j)=>{
 if(!a||!c)return 0
 const u=(b[j]-a[j])/(b[0]-a[0]),v=(c[j]-b[j])/(c[0]-b[0])
 return u*v<=0?0:2*u*v/(u+v)
}
export function keeperPose(name,t){
 const list=keeperKeys[name]
 let i=1
 while(i<list.length-1&&t>list[i][0])i++
 const a=list[i-1],b=list[i],h=b[0]-a[0],u=Math.min(1,Math.max(0,(t-a[0])/h))
 return a.map((v,j)=>v+(b[j]-v)*u*u*(3-2*u)+h*u*(1-u)*((1-u)*slope(list[i-2],a,b,j)-u*slope(a,b,list[i+1],j)))
}
export const dustLife=22
export class KeeperMotion{
 constructor(s){
  this.angle=s.aim;this.row=octant(s.aim)
  this.legs=new Feet(s.x,s.y,22,10)
  this.trail=[];this.pose=rest
  this.last=s.state
 }
 advance(x,y,rush){
  const l=this.legs
  const dx=x-l.x,dy=y-l.y
  for(const p of this.trail)p.age++
  while(this.trail[0]?.age>=dustLife)this.trail.shift()
  if(rush&&Math.hypot(dx,dy)>.1){
   const sign=l.next?1:-1
   const k=15/Math.hypot(dx,dy)
   this.trail.push({x:l.x+sign*15-dx*k,y:l.y-1-dy*k,age:0,sign})
  }
  l.step(x,y,rush)
 }
 update(boss){
  const s=boss.s
  const delta=Math.atan2(Math.sin(s.aim-this.angle),Math.cos(s.aim-this.angle))
  this.angle+=Math.max(-.183,Math.min(.183,delta))
  const d=this.angle-this.row*Math.PI/4
  if(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>Math.PI*.142)this.row=octant(this.angle)
  this.advance(s.x,s.y,s.attack==='charge'&&this.last==='active')
  this.last=s.state
  if(s.hp)this.pose=keeperPose(...track(s,boss.recovery))
 }
 // Reconstruct inspection frames from the clip clock, including the dust
 // emitted on the final displacement before recovery.
 static seek(boss,at,walking){
  const s=boss.s,h=ATTACKS[s.attack]
  const u=walking?at:at%(h.windup+h.active+h.recover)
  const start=walking?Math.max(0,20*Math.floor(u/20)-40):Math.min(u,h.windup)
  const place=i=>{
   const d=walking?i*boss.variant.speed:s.attack==='charge'?h.speed*(Math.min(h.active,Math.max(0,i-h.windup))-h.active/2):0
   s.x=480+d*Math.cos(s.aim);s.y=310+d*Math.sin(s.aim)
  }
  place(start)
  const m=new KeeperMotion(s)
  if(walking||s.attack==='charge')for(let i=start+1;i<=u;i++){
   place(i);m.advance(s.x,s.y,!walking&&i<=h.windup+h.active)
  }
  if(s.attack==='roots')s.targets=[[0,0],[-60,35],[60,-35]].map(([x,y])=>({x:480+125*Math.cos(s.aim)+x,y:310+95*Math.sin(s.aim)+y}))
  m.pose=keeperPose(...track(s))
  return m
 }
}
