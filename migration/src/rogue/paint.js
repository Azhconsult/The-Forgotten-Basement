import {parts} from './parts.js'
import {pose} from './motion.js'
const widths=[1,.98,.85,.94,1]
const ink='#351c19'
export function stamp(c,img,key,x,y,w,h,angle=0,ox=.5,oy=.5){
 const [u,v,a,b]=parts[key]
 c.save();c.translate(x,y);if(angle)c.rotate(angle)
 if(w<0){c.scale(-1,1);w=-w}
 c.drawImage(img,u,v,a,b,-ox*w,-oy*h,w,h);c.restore()
}
export function shadow(c,x,y,w,h,color='#37201c59'){
 c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function cord(c,a,b,width,color){
 c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineCap='round'
 c.lineWidth=width;c.strokeStyle=ink;c.stroke()
 c.lineWidth=width-2.6;c.strokeStyle=color;c.stroke()
}
function part(c,img,key,a,b,w,extra){
 const dx=b[0]-a[0],dy=b[1]-a[1]
 stamp(c,img,key,(a[0]+b[0])/2,(a[1]+b[1])/2,w,Math.hypot(dx,dy)+extra,-Math.atan2(dx,dy))
}
export function blade(c,img,index,x,y,angle,size=36){
 stamp(c,img,'blade'+index,x,y,size,size*.423,angle)
}
export function drawRogue(c,img,m,p,attack,gear={},action={}){
 const q=pose(m,p,attack,action)
 const {head,hips,center,legs,arms,dir,tilt,fx,fy,blow,reach,fall}=q
 const view=Math.min(dir,8-dir),mirror=dir>=1&&dir<=3?-1:1
 const walkView=Math.min(p.dir,8-p.dir),walkSign=p.dir>=1&&p.dir<=3?-1:1
 c.save();c.translate(p.x,p.y-q.seat*10)
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 if(fall){c.translate(13*fall,0);c.rotate(-1.36*fall);c.translate(0,8*fall)}
 const arm=h=>{
  const {wrist,elbow,shoulder,z,use}=h
  part(c,img,'arm',shoulder,elbow,10.8,7.4)
  part(c,img,gear.arms?'steel':'leather',elbow,wrist,10,5.6)
  if(gear.pads??gear.torso)stamp(c,img,'shoulder',shoulder[0],shoulder[1],z*15,14,z*.27+tilt)
  const holding=use&&attack&&!attack.released&&attack.spec?.shape==='knife'
  if(holding){
   const a=Math.atan2(fy,fx)-mirror*q.wind*1.36
   blade(c,img,action.blade||0,wrist[0]+Math.cos(a)*7,wrist[1]+Math.sin(a)*7,a,24)
  }
  stamp(c,img,use&&reach>.42?'hand':'fist',...wrist,-z*10.4,11.4,z*.17+tilt)
  if(z===1&&action.food)stamp(c,img,'apple',wrist[0]-3,wrist[1]-6,11,12,-.22)
 }
 function cloak(){
  c.save();c.translate(center[0]-fx*5,center[1]-10);c.rotate(tilt)
  const d=-fx*(14+Math.sin(m.clock*.18)*m.walk*4)
  c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(-11,14,d-15,28)
  c.bezierCurveTo(d-5,33,d+4,27,d+13,30);c.lineTo(10,0);c.closePath()
  c.fillStyle='#9f3026';c.fill();c.strokeStyle=ink;c.lineWidth=1.6;c.stroke()
  c.beginPath();c.moveTo(-6,3);c.lineTo(d-9,26);c.lineTo(d+2,24);c.fillStyle='#cc4732';c.fill()
  c.restore()
 }
 if(gear.back&&fy>=0)cloak()
 for(const {z,knee,toe,tilt:angle} of legs){
  const hip=[hips[0]+z*fy*6,hips[1]-z*fx*2]
  cord(c,hip,knee,11,'#48405a')
  if(q.seat>0)shadow(c,knee[0],knee[1],5.9*q.seat,5.7*q.seat,'#594e64')
  cord(c,knee,[toe[0],toe[1]-6],9.5,'#583b33')
  const i=gear.feet?(walkView===1?2:walkView===3?4:walkView):walkView===3?4:walkView
  stamp(c,img,(gear.feet?'iron':'boot')+i,toe[0],toe[1]+1,walkSign*(i===2?16.8:i===1?14:11.5),14.7,angle,.5,.95)
 }
 for(const h of arms)if(!h.front)arm(h)
 stamp(c,img,(gear.torso?'armor':'torso')+view,...center,mirror*widths[view]*27.8,32,tilt)
 if(gear.belt&&!attack)blade(c,img,0,center[0]+(fy>=0?-1:1)*9,center[1]+13,1.22,17)
 if(gear.mantle){
  c.save();c.translate(...center);c.rotate(tilt)
  c.beginPath();c.moveTo(-14,-3);c.quadraticCurveTo(-15,-18,0,-15)
  c.quadraticCurveTo(15,-18,14,-3);c.lineTo(0,4);c.closePath()
  c.fillStyle='#50406e';c.fill();c.strokeStyle='#e7b565';c.lineWidth=1.5;c.stroke()
  shadow(c,0,0,3,3,'#e7b565');shadow(c,0,0,1.8,1.8,'#75e4c4');c.restore()
 }
 if(gear.back&&fy<0)cloak()
 const hood=gear.head==='hood'
 stamp(c,img,(hood?'hood':'head')+view,...head,mirror*widths[view]*(hood?43:41),hood?40:38,tilt*.52)
 if(gear.head==='crown')stamp(c,img,'crown',head[0],head[1]-15,mirror*25,16,tilt*.5)
 if(view<=2){
  if(gear.face){
   c.beginPath();c.ellipse(head[0]+fx*8,head[1]+11,view===2?7:13,5.8,tilt,0,Math.PI*2)
   c.fillStyle='#44324b';c.fill();c.lineWidth=1.3;c.strokeStyle=ink;c.stroke()
  }
  if(gear.eyes){
   const x=head[0]+mirror*(view===0?5:view===1?1:11)
   shadow(c,x,head[1]+5,5,5,'#5daacd82');c.strokeStyle='#ffcb56';c.lineWidth=1.4;c.stroke()
  }
 }
 for(const h of arms)if(h.front)arm(h)
 c.restore()
 return q
}
