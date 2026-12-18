import {Feet,octant} from './spore-motion.js'
const sat=x=>Math.max(0,Math.min(1,x))
const ease=x=>sat(x)**2*(3-2*sat(x))
// Time, compression, thrust, wrist lift, shoulder spread, head pitch,
// pore aperture and plate separation. The strike carries into its recoil.
const rest=[0,0,0,0,0,0,0,0]
const end=[2,...rest.slice(1)]
export const curves={
 stomp:[rest,[.22,5,-2,-2,-4,-.04,0,0],[.65,-9,-5,32,8,-.12,0,0],[.84,-11,-6,39,12,-.14,0,0],
 [1,13,6,-3,8,.09,0,0],[1.09,12,6,-3,8,.09,0,0],[1.36,5,3,3,4,.04,0,0],[1.71,-2,0,2,0,0,0,0],end],
 fire:[rest,[.45,5,-3,6,-5,.04,.3,0],[.87,-5,3,12,3,-.08,.94,.13],[1,-4,4,10,4,-.07,1,.14],
 [1.13,-6,-6,15,7,-.14,.85,.16],[1.46,3,-2,4,1,.04,.2,0],end],
 rush:[rest,[.4,6,-6,4,-4,.09,0,0],[.8,11,-11,7,-8,.14,0,0],[1,6,9,10,-10,.16,0,0],
 [1.15,10,12,6,-6,.18,0,0],[1.4,6,1,1,3,.04,0,0],[1.7,-2,-3,4,1,-.04,0,0],end],
 vent:[rest,[.28,7,-4,6,-4,.1,.18,.04],[.76,-5,-6,15,4,-.08,.58,.34],[1,-9,4,22,10,-.1,1,.65],
 [1.4,-5,-5,16,12,-.07,.88,.93],[2,5,0,1,7,.035,.15,1]]
}
function sample(name,u){
 const a=curves[name];let i=1
 while(i<a.length-1&&u>a[i][0])i++
 const l=a[i-1],r=a[i],f=ease((u-l[0])/(r[0]-l[0]))
 return l.map((v,j)=>v+(r[j]-v)*f)
}
export class ShellMotion{
 constructor(s){
  Object.assign(this,{stage:'intro',time:0,length:72,age:0,seq:0,actionId:0,heat:0,
   legs:new Feet(s.x,s.y,23,11),angle:s.aim,row:octant(s.aim),spots:[],rays:[],last:rest})
  this.update({s})
 }
 update(b){
  const s=b.s,a=this.angle,turn=Math.atan2(Math.sin(s.aim-a),Math.cos(s.aim-a))
  this.angle+=Math.max(-.145,Math.min(.145,turn))
  const offset=this.angle-this.row*Math.PI/4
  if(Math.abs(Math.atan2(Math.sin(offset),Math.cos(offset)))>Math.PI*.142)this.row=octant(this.angle)
  const rush=this.stage==='active'&&this.kind==='rush'
  this.legs.step(s.x,s.y,rush)
  // Wind ends one tick short of the contact pose. The feet already bear the load on impact.
  const f=this.time/(this.length+Number(this.stage==='wind')),step=this.legs.blend*Math.sin(this.legs.pace)
  let pose=rest
  if(this.stage==='wind'){
   pose=sample(this.kind,f)
   if(this.second){
    const from=sample(this.kind,this.kind==='vent'?1.4:1)
    pose=pose.map((x,j)=>x+(from[j]-x)*(1-ease(f*1.6)))
   }
  }
  if(this.stage==='active')pose=sample(this.kind,1+(this.kind==='vent'?.4*f:this.kind==='rush'?.09*f:0))
  if(this.stage==='wind'&&this.second&&this.kind==='fire'){
   // Exhale, draw back and re-open the same nozzle for the other bank.
   const pull=Math.sin(Math.PI*f)
   pose[2]-=6*pull;pose[6]*=1-.82*pull
  }
  if(this.stage==='recover')pose=sample(this.kind,(this.kind==='rush'?1.09+.91*f:1+f))
  if(this.stage==='cool')pose=sample('vent',1.4+.6*sat(f*5))
  if(this.stage==='close')pose=sample('vent',2).map(v=>v*(1-ease(f)))
  if(this.stage==='intro')pose=[0,7*(1-ease(f)),0,0,0,0,0,0]
  if(s.hp)this.last=pose
  const death=s.hp?0:sat(1-s.ticks/90),fall=ease(death*1.6)
  if(!s.hp)pose=this.last.map(v=>v*(1-ease(death*3)))
  const [,y,reach,lift,spread,pitch,jaw,open]=pose
  const dx=Math.cos(this.angle),dy=Math.sin(this.angle)
  // The weight stays on the planted feet. The shell lags the shoulder
  // line and settles before the plates close.
  const stun=this.stage==='cool'?ease(this.time/16)*ease((this.length-this.time)/36)*(1-.36*f):0
  const sway=stun*Math.sin(this.time*.10),lag=stun*Math.sin(this.time*.10-.48)
  const sink=y+stun*(3+1.5*Math.cos(this.time*.20))+1.55*Math.sin(this.age*.067)-Math.abs(step)*2.8+fall*29
  const lean=5*sway+dx*(4+reach)+step*2.7+Math.sin(this.age*.49)*(b.flash||0)*.38
  const align=this.kind==='fire'&&this.source&&jaw?ease(jaw*1.12):0
  const mx=lean+dx*30,my=sink-48+dy*6
  this.pose={sway,lag,dx,dy,lean,sink,lift,spread,pitch,jaw,open,step,death,fall,
   mx:align?mx+(this.source.x-s.x-mx)*align:mx,my:align?my+(this.source.y-s.y-my)*align:my}
 }
}
