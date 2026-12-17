// Two independent necks, shared root body. Fixed tick pose, no changes to combat.
import {ATTACKS} from '../art/dungeon-003/guardian/boss-rules.mjs'
import {Feet,octant,track} from './spore-motion.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const rest=[0,0,0,0,0,0,0,0,0]
// phase, body sink, lean, left head reach/lift, right head reach/lift, spread, charge
export const morelKeys={
 sweep:[rest,[.35,4,-5,-9,4,0,0,2,0],[.78,-5,-9,-18,18,3,-2,8,.35],[1,10,9,34,-8,-4,4,-5,1],[1.22,8,7,27,-4,1,1,-2,.3],[1.66,1,-1,0,2,0,0,0,0],[2,...rest.slice(1)]],
 slam:[rest,[.34,6,-3,-5,4,-5,4,5,.25],[.78,-10,-6,-12,16,-12,16,10,.88],[1,15,7,19,-7,19,-7,-5,1],[1.18,11,5,12,-4,12,-4,-1,.3],[1.72,-2,0,0,1,0,1,0,0],[2,...rest.slice(1)]],
 roots:[rest,[.4,6,-3,-9,7,-9,7,4,.2],[.8,-9,-3,-7,22,-7,18,12,.8],[1,8,3,7,-3,7,-3,12,1],[1.28,5,0,3,2,3,2,8,.28],[1.74,0,0,0,0,0,0,0,0],[2,...rest.slice(1)]],
 charge:[rest,[.35,6,-6,-8,3,-8,3,-3,0],[.84,12,-13,-5,1,-5,1,-8,.45],[1,7,13,23,-2,20,-2,-8,1],[1.12,12,9,18,-2,14,-2,-5,.5],[1.55,0,-1,1,0,0,0,0,0],[2,...rest.slice(1)]]
}
const slope=(a,b,c,j)=>{if(!a||!c)return 0;const p=(b[j]-a[j])/(b[0]-a[0]),q=(c[j]-b[j])/(c[0]-b[0]);return p*q<=0?0:2*p*q/(p+q)}
export function morelPose(name,u){const a=morelKeys[name]||morelKeys.sweep;let i=1;while(i<a.length-1&&u>a[i][0])i++;const l=a[i-1],r=a[i],h=r[0]-l[0],t=clamp((u-l[0])/h);return l.map((v,j)=>v+(r[j]-v)*smooth(t)+h*t*(1-t)*((1-t)*slope(a[i-2],l,r,j)-t*slope(l,r,a[i+1],j)))}
export class MorelMotion{
 constructor(s){this.angle=s.aim;this.row=octant(s.aim);this.legs=new Feet(s.x,s.y,18,10);this.pose=rest;this.dust=[];this.last=s.state}
 update(boss){const s=boss.s,delta=Math.atan2(Math.sin(s.aim-this.angle),Math.cos(s.aim-this.angle));this.angle+=Math.max(-.19,Math.min(.19,delta));const d=this.angle-this.row*Math.PI/4;if(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>Math.PI*.142)this.row=octant(this.angle);const dx=s.x-this.legs.x,dy=s.y-this.legs.y,rush=s.attack==='charge'&&this.last==='active';for(const p of this.dust)p.age++;this.dust=this.dust.filter(p=>p.age<18);if(rush&&Math.hypot(dx,dy)>.1)this.dust.push({x:this.legs.x,y:this.legs.y,age:0});this.legs.step(s.x,s.y,rush);this.last=s.state;this.pose=morelPose(...track(s,boss.recovery));}
 static seek(boss,at,walking){const s=boss.s,h=ATTACKS[s.attack],u=walking?at:at%(h.windup+h.active+h.recover),start=walking?Math.max(0,Math.floor(u/20)*20-40):Math.max(0,u-45);const place=i=>{const d=walking?i*boss.variant.speed:s.attack==='charge'?h.speed*(Math.min(h.active,Math.max(0,i-h.windup))-h.active/2):0;s.x=480+d*Math.cos(s.aim);s.y=310+d*Math.sin(s.aim)};place(start);const m=new MorelMotion(s);for(let i=start+1;i<=u;i++){place(i);m.last=s.attack==='charge'&&i>h.windup&&i<=h.windup+h.active?'active':'idle';m.update(boss)}m.pose=morelPose(...track(s));return m}
}
