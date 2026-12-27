import {rig,hinge,sides,tau,pitch} from './mesh.js'
import {sample,track} from '../spore-motion.js'
const up=Math.sqrt(1-pitch*pitch)
const amber=0xffbd31,ivory=0xffe6a3,ink=0x291629,red=0xe83e1f
const ranks=[0,0x4ca6de,0xcf3549,0xf6a428,0x26bc7f,0x9e53cc]
function canopy(a,x,y,z,r,color,rot,spines,spots){
 const morel=r===36
 a('bead',ivory,x,y-7,z+5,r*.95,r*.21,r*.87,-.33,0,rot)
 a(morel?'morel':'cap',color,x,y+3,z,r,r*(morel?1:.79),r*.89,-.28,0,rot)
 if(r>25){
  a('band',0x773c2a,x,y-9,z+5,r*.99,6,r*.88,-.33,0,rot)
  for(let i=-4;i<=4;i++)a('bead',ivory,x+i*r*.17,y-13,z+15,r*.065,4,r*.47,-.28,i*.17)
 }
 for(let j=0;j<10;j++){
  const t=j*2.4,rho=j===0?0:j%2?.76:.48
  const dx=r*Math.cos(t)*rho,dz=r*Math.sin(t)*rho*.89
  const h=r*(morel?(j===0?.9:j%2?.18:.48):(j===0?.78:j%2?.36:.61))
  a('bead',spots,x+dx*Math.cos(rot)-h*Math.sin(rot),y+3+h*Math.cos(rot)+dx*Math.sin(rot)+dz*.22,z+dz-h*.19,r*.14,r*.06,r*.15,.8*Math.sin(t)*rho,0,rot-Math.cos(t)*rho)
 }
 if(spines){
  a('band',amber,x,y+11,z,r,r*.32,r*.9)
  for(let i=0;i<9;i++){
   const k=i*tau/9
   a('point',amber,x+r*.93*Math.sin(k),y+18,z+r*.81*Math.cos(k),5,14,5,1.05,k)
  }
 }
}
// All impact clocks, heading, raised feet and vulnerable head positions belong to RC8.
export function bossBody(batch,b){
 if(!b?.s.hp||b.s.defeated)return false
 const m=b.morel||b.shell||b.keeper||b.spore
 if(!m)return false
 const {s,variant}=b,rank=ranks[variant.rank],dx=Math.cos(m.angle),dy=Math.sin(m.angle)
 const {part:a,link:l}=rig(batch.write,s.x,0,s.y,0,1,b.flash>2?.48:0)
 const body=b.morel?0xaf8157:b.shell?0x6a2a27:b.keeper?0x905738:0xd497a9
 const top=rank||(b.morel?0xb4bd24:b.shell?0xba2718:b.keeper?0xf56b20:0x9d37b8)
 const rock=b.shell||b.keeper
 const [,lean,sink,roll,reach,lift,second,raise,spread]=b.spore?sample(...track(s,b.recovery)):b.keeper?m.pose:Array(10).fill(0)
 const x=b.morel?m.body.bx:b.shell?m.pose.lean:lean*dx
 const y=b.morel?(32-m.body.by)/up:b.shell?(46-m.pose.sink)/up:61-sink+Math.sin(b.age*.08)*2.5
 batch.shade(s.x,s.y,74,25)
 for(const f of m.legs.feet){
  const A=[x+f.side*18,y-9,0],P=[f.x-s.x+(b.morel?f.side*11:0),f.z+8,(f.y-s.y)/pitch]
  const K=hinge(A,P,[f.side,.2,.26],26)
  l(body,A,K,11);l(body,K,P,10)
  a(rock?'rock':'bead',body,...P,18,12,16)
  for(let j=-1;j<2;j++)a('bead',rock?0x925439:ivory,P[0]+j*8,P[1]-1,P[2]+10,5.5,6,9)
  if(b.morel)canopy(a,P[0],P[1]+6,P[2],13,top,0,false,ivory)
 }
 a(rock?'rock':'bead',body,x,y,0,37,32,31,0,0,roll)
 if(b.morel){
  for(const h of m.heads){
   const H=[h.x,(9-h.y)/up,0]
   const A=[x+h.side*14,y+3,0],K=[(A[0]+H[0])*.5-h.side*6,(A[1]+H[1])*.5,3]
   l(ivory,A,K,13);l(ivory,K,H,12);a('bead',ivory,...K,12)
   canopy(a,...H,36,top,h.rot,false,ivory)
   if(h.plate>.01)for(const i of sides)a('crystal',0x783626,h.x+i*h.plate*10,H[1]+16,22,6,11,5,0,0,-i*.45)
   if(h.jaw>.05)a('bead',0xffaf29,h.mx-s.x,(-h.my+s.y+8)/up,10,14*h.jaw,5*h.jaw,7)
  }
  for(const i of sides)for(let k=0;k<4;k++){
   const r=[x+i*(6+k*4),y+16,27],v=[x+i*(10+k*6),y+2-k*3,34]
   l(0xe4b57a,r,v,6)
   l(0xc39560,v,[x+i*(5+k*6),y-21,34+4*Math.sin(b.age*.07+k)],6,5,'point')
  }
 }else{
  const open=b.shell?m.pose.open:0
  for(const i of sides){
   const main=i===(dx>0?1:-1)
   const fw=main?reach:second,high=main?lift:raise
   const hand=[x+i*(47+(b.shell?m.pose.spread:spread))+dx*fw,Math.max(14,b.shell?32+m.pose.lift:32+high-sink*.32),dy*fw+8]
   const A=[x+i*23,y,0],K=hinge(A,hand,[i,.4,-.5],28)
   l(body,A,K,13);l(body,K,hand,12)
   a(rock?'rock':'bead',body,...K,17,17,17)
   a('band',amber,hand[0],hand[1]+8,hand[2],20,28,19)
   a(rock?'rock':'bead',body,...hand,20,19,19)
   for(let j=-1;j<2;j++)a('box',body,hand[0]+j*9,hand[1]-4,hand[2]+12,5,9,7)
   if(b.shell)a('rock',body,x+i*(15+open*12),y-17,21,17,19,12)
  }
  if(open>.01)a('bead',0xffce44,x,y-17,24,16*open,13*open,11)
  const Y=y+30
  canopy(a,x,Y,0,b.shell?56:48,top,b.shell?m.pose.pitch:roll,!!b.spore,b.shell?0xff8222:amber)
  for(const i of sides){
   const X=x+dx*29+i*10,Z=dy*23+15
   a('bead',ink,X,y+12,Z,11,11,10)
   a('bead',amber,X,y+13,Z+4,7,8,7)
   a('small',ivory,X-1,y+16,Z+9,3)
  }
  if(b.shell)for(let j=0;j<m.heat*4;j++)a('crystal',j%2?red:amber,x+Math.sin(j*4)*33,Y+26+Math.sin(b.age*.15+j)*7,Math.cos(j*4)*26,5,12,6)
 }
 return true
}
