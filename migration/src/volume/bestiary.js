import {rig,foot,hinge,sides,tau,pitch} from './mesh.js'
import {sampleMotion} from '../bestiary/motion.js'
const ink=0x291827,ivory=0xffe6ab,gold=0xffb232,wood=0x83432c,iron=0x55516a
const colors=[[],[0xe74337,0xf5a323,0x446ff2,0x8ccc28],[0x938588,0xc45c28,0x877785],
 [0xe25b31,0xb84931,0xc0ad27],[0xe2bb85,0xb0cc27,0xd66c39,0xf8d78e],
 [0xa05d35,0xdc5422,0xecce99,0x87645b],[0xcc863c,0xccbeb2,0x93bd32],
 [0x73c82d,0x23bab0,0xb6eb2d,0x4bdd82],[0x4a6179,0xc64138,0x967140],
 [0xeaba7c,0xcc6b49,0x80415c,0xf6d88c,0xefce89],[0x8a8555,0xa58455,0x67735f],
 [0x7d4775,0x5d5495,0x82419c],[0xe6744c,0xb44270,0x32cbb0,0xe89c7a]]
function eyes(a,h,z,dx,r,c=gold){
 for(const i of sides){
  a('bead',ink,i*dx,h,z,r*1.35,r*1.42,r)
  a('bead',c,i*dx,h+.15*r,z+.35*r,r,r*1.04,r)
  a('small',0xfffbd9,i*dx-r*.21,h+.55*r,z+1.14*r,r*.41)
 }
}
function cap(a,h,z,w,c){
 a('bead',ivory,0,h-2,z,w,.29*w,w*.84)
 a('cap',c,0,h+2,z,w*1.05,w*.57,w*.9)
 for(let j=0;j<7;j++){
  const t=j*2.4,r=j?.68:0
  a('small',ivory,Math.cos(t)*r*w,h+2+w*(j?.34:.55),z+Math.sin(t)*r*w*.86,w*(j?.115:.17),w*.07,w*.11)
 }
}
function larva(batch,w,m,col){
 const g=w.motion.crawl,js=g.joints
 for(let i=js.length-1;i>=0;i--){
  const j=js[i],front=js[i-1]||j,back=js[i+1]||j
  const yaw=Math.atan2(front.x-back.x,(front.y-back.y)/pitch)
  const r=j.width*.43,h=j.height*.41
  if(j.bury>h*1.6)continue
  const {part:a,link:l}=rig(batch.write,j.x,h+j.lift-j.bury,j.y,yaw,r/12,w.flash>0?.51:0)
  batch.shade(j.x,j.y,r*1.5)
  a('bead',i?col:0x79402c,0,0,0,12,12,9.3)
  a('band',i?wood:ink,0,0,-3,11.9,7,11.9,Math.PI/2)
  if(i){
   if(w.spec.skill==='spikes')l(ivory,[0,8,0],[0,20,-7],5,5,'point')
   else a('small',ivory,0,11,0,3.8,1.3,2.4)
   for(const k of sides){
    a('small',wood,k*11,2,0,1.7)
    a('small',0x6f3c28,k*8,-7,Math.sin(j.drive*3)*2,3.2,3,4)
   }
  }else{
   eyes(a,3,6,6,3.7)
   a('bead',ink,0,-2,8,5,4,3)
   for(const k of sides)l(ivory,[6*k,-2,7],[3*k,-7,13+4*m.arc],2,2,'point')
  }
 }
}
function legs(B,state,w,n,phase,arc,base,skin){
 const {root,part:a,link:l}=B
 for(const i of sides)for(let j=0;j<n;j++){
  const b=j/(n-1)-.5
  const hip=[i*7,base,9*b],swing=(phase+(j+(i>0?1:0))*.5)%1
  const x=i*(n===4?33-17*Math.abs(b):18),z=b*(n===4?47:32)
  const tip=arc>.02?[x*.79,6+8*arc,z*.87]:foot(state,'leg'+i+'_'+j,root,x,z,swing,10,7,1)
  const k=hinge(hip,tip,[i*.46,1,b*.6],n===4?22:14)
  l(skin,hip,k,3.2);a('small',skin,...k,3.3)
  l(ink,k,tip,3,2.8,'point')
  l(skin,k,k.map((v,t)=>.57*v+.43*tip[t]),2.4,2.4)
  a('small',ink,...tip,1.5)
 }
}
export function enemy(batch,w,state){
 if(w.hidden||!w.hp&&w.age>.63)return
 const m=sampleMotion(w),s=w.spec,f=s.family,v=Number(w.type.at(-1)),col=colors[f][v]
 const t=state.clock,step=(w.motion?.step||0)/tau,wind=w.phase==='windup'?Math.min(1,w.age/w.wind):0
 const strike=w.phase==='active'?Math.max(0,1-w.age/s.active):0
 if(s.skill==='dig'&&w.phase==='active'){
  for(const [i,p] of (w.motion?.crawl?.earth||[w]).entries()){
   const {part:a}=rig(batch.write,p.x,0,p.y,i,1-i*.1)
   a('rock',wood,0,1,0,9,4,6)
  }
  return
 }
 if(f===9&&w.motion?.crawl&&w.hp)return larva(batch,w,m,col)
 const size=s.size/66*m.fade*(w.rising>0?Math.max(.15,1-w.rising/.4):1)
 if(size<.01)return
 const yaw=Math.PI/2-(w.motion?.turn??w.angle)
 const B=rig(batch.write,w.x+m.ax,m.lift,w.y+m.ay,yaw,size,w.flash>.01?.55:0)
 const {part:a,link:l}=B
 const h=14+m.breath-4*wind+2*strike
 batch.shade(w.x,w.y,(s.radius+12)*(1-.28*m.arc)*m.fade)
 if(f===1||f===11){
  const bat=f===11
  a('bead',bat?col:ink,0,11,-4,12,12,16)
  a('bead',bat?col:ink,0,12,9,12,10,11)
  if(!bat)cap(a,20,1,17,col)
  eyes(a,13,16,6.5,4,bat?gold:col)
  const beat=m.wing?Math.sin(m.flap):-.72
  for(const i of sides){
   if(bat){
    l(col,[i*6,18,8],[i*12,32,6],6,6,'point')
    l(ivory,[i*4,9,18],[i*4,4,19],1.6,1.6,'point')
   }else for(let j=0;j<3;j++){
    const k=[i*(13+j),7,9-j*8]
    l(ink,[i*4,12,2],k,1.9);l(ink,k,[i*18,-2,14-j*11+3*strike],1.8,1.7,'point')
   }
   const wrist=[i*(22+4*Math.cos(m.flap)),24+beat*10,-3]
   const tip=[i*(bat?44:34),25+20*beat,-15-7*Math.cos(m.flap)]
   l(bat?ink:0xead8b1,[i*5,18,-4],wrist,bat?3:1.6)
   l(bat?ink:ivory,wrist,tip,1.5)
   for(let j=0;j<(bat?3:2);j++){
    const end=[tip[0]-i*j*8,tip[1]-j*4,tip[2]-j*6]
    l(bat?col:0xcaddef,[i*6,16,-7-j*3],end,bat?6:5,1.75,'bead')
   }
  }
 }else if(f===5||f===8){
  legs(B,state,w,f===5?4:3,step,m.arc,h,wood)
  a('bead',ink,0,h,1,14,10,18)
  a('bead',col,0,h+5,-9,16,14,16)
  for(const i of sides){
   a('bead',wood,i*6,h,10,8,8,8)
   l(ivory,[i*5,h-2,15],[i*4,h-8,20+strike*6],2.6,2.6,'point')
   if(f===8)a('bead',col,i*8,h+7,2,8,9,17)
   else a('small',gold,i*10,h+5,13,2.1)
  }
  if(f===8)l(gold,[0,h+4,12],[0,h+12,27],4,3,'point')
  if(s.skill==='brood')for(let j=0;j<6;j++)a('small',ivory,8*Math.cos(j),h+17,-9+8*Math.sin(j),4.4)
  else for(let j=0;j<3;j++)a('box',f===5?0xd89853:gold,0,h+18,-15+6*j,7-j,1.6,1.6)
  eyes(a,h+4,16,4.4,3.1)
 }else if(f===2){
  a('bead',col,0,h,0,13,12,21);a('bead',col,0,h+1,15,12,11,13)
  a('small',0xee9281,0,h,28,3.5);eyes(a,h+5,22,6,2.6,0xff5029)
  for(const i of sides){
   a('bead',0xea9980,i*10,h+10,11,6,6,3)
   for(const j of sides){
    const hip=[i*8,h,j*12],p=foot(state,'paw'+i+j,B.root,i*9,j*12,(step+(i*j<0?.5:0))%1,10,5,2)
    const knee=hinge(hip,p,[i*.25,0,j],9)
    l(col,hip,knee,4);l(wood,knee,p,2.6);a('small',0xe99978,...p,3,2,4)
   }
  }
  let end=[0,h,-15]
  for(let j=1;j<=6;j++){
   const to=[j*1.6*Math.sin(t*5-j*.7),4+Math.max(0,6-j*2),-15-j*5]
   l(0xe29074,end,to,2.6-j*.29);end=to
  }
  if(v===2)cap(a,h+14,-5,11,0xdf862b)
 }else if(f===3||f===10){
  for(const i of sides){
   const p=foot(state,'boot'+i,B.root,i*8,0,(step+(i>0?.5:0))%1,11,5,3)
   l(wood,[i*6,17,0],p,5);a('bead',wood,...p,6,4,8)
   const hand=[i*17,13+wind*20,6+strike*19+Math.sin(step*tau)*i*5]
   l(f===3?ivory:col,[i*9,25,0],hand,4.5);a('small',wood,...hand,5)
   if(i>0&&f===10){
    const tip=[21,hand[1]+24-21*strike,hand[2]+8+17*strike]
    l(wood,hand,tip,2.3);a('rock',v===2?iron:wood,...tip,v===2?9:6,9,6)
   }
  }
  a('coat',f===3?ivory:wood,0,h+8,0,14,15,11)
  if(f===3)cap(a,h+21,0,25,col)
  else{a('bead',col,0,h+23,2,14);a('band',iron,0,h+14,2,16,17,16)}
  eyes(a,h+(f===3?12:25),11,5,3)
  if(s.skill==='guard')a('tube',iron,-8,17,16,15,3,16,1.44)
 }else{
  const blob=f===7,core=f===12,nest=f===6
  const jump=blob?3*Math.sin(step*tau):0
  a('bead',col,0,h+1+jump,0,21-jump,16+jump,20+wind*4)
  for(let i=0;i<9;i++){
   const ang=i*tau/9,r=18+(core?Math.sin(t*5+i)*4:0)
   a('bead',i%3===0?ivory:col,Math.cos(ang)*r,5+2*Math.cos(t*6+i),Math.sin(ang)*r,6,5,6)
   if(nest)a('band',wood,0,8+i*2.7,0,21-i*.83,12,21-i*.83,.13*Math.sin(i),0,.12*Math.cos(i))
   else if(!blob||v===1)a('small',i%2?ivory:col,Math.sin(ang)*12,h+14+Math.sin(i+t)*3,Math.cos(ang)*12,3+2*wind)
  }
  if(nest)a('bead',ink,0,31,0,11,3,11)
  else eyes(a,h+6+jump,18,8,3.5,core?0x65ffe3:gold)
 }
}
