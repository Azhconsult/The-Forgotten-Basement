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
// Two small currents wind around the boots. A full-size mount would hide
// the floor anchor, which is also the point used to pick up items.
function wisps(c,q,t){
 c.save();c.globalAlpha=q.air
 for(const {toe,z} of q.legs){
  const [x,y]=toe
  const g=c.createRadialGradient(x,y-2,0,x,y-2,13)
  g.addColorStop(0,'#96ffe39f');g.addColorStop(1,'#52daba00')
  shadow(c,x,y-2,13,13,g)
  for(let i=0;i<3;i++){
   const k=(i/3+t/40+(z===1?.15:0))%1
   const x1=x+Math.sin(k*5+t*.04+z)*6-z*3,y1=y+k*13
   c.globalAlpha=q.air*(1-k)
   c.strokeStyle=i===1?'#e4ffdc':'#70ffe0';c.lineCap='round';c.lineWidth=1.65-k
   c.beginPath();c.moveTo(x1,y1-4);c.quadraticCurveTo(x1-z*2,y1-2,x1+z,y1+1);c.stroke()
  }
  c.globalAlpha=q.air
 }
 c.restore()
}
export function drawRogue(c,img,m,p,attack,gear={},action={}){
 const q=pose(m,p,attack,action)
 const {head,hips,center,legs,arms,dir,tilt,fx,fy,blow,reach,fall}=q
 const view=Math.min(dir,8-dir),mirror=dir>=1&&dir<=3?-1:1
 const walkView=Math.min(q.walkDir,8-q.walkDir),walkSign=q.walkDir>=1&&q.walkDir<=3?-1:1
 c.save();c.translate(p.x,p.y-q.seat*10-q.altitude)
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
 if(q.air)wisps(c,q,m.clock)
 for(const {hip,knee,toe,tilt:angle} of legs){
  // The upper leg overlaps the integrated boot cuff. The sole stays fixed.
  cord(c,hip,knee,10.4,'#463042')
  const i=walkView
  stamp(c,img,(gear.feet?'iron':'boot')+i,toe[0],toe[1],walkSign*[11,13.4,15.2,12.6,11][i],
   20,angle,[.5,.4,.35,.45,.5][i],.965)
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
