import {calyx} from './morel-ward.js'
import {accent,mantle} from './duel-ornaments.js'
import {morelPalette} from './morel-palette.js'
import {parts} from './morel-parts.js'
const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x))
const oval=(c,x,y,rx,ry,fill)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()}
const views=['e','se','s','se','e','ne','n','ne']
function stamp(c,a,name,x,y,w,h,angle=0){
 const [u,v,r,b]=parts[name]
 c.save();c.translate(x,y);c.rotate(angle)
 if(w<0)c.scale(-1,1)
 w=Math.abs(w)
 c.drawImage(a,u,v,r,b,-w/2,-h/2,w,h)
 c.restore()
}
// Match two internal anchors of the painted segment. The rounded ends sit
// inside the sockets, even as the stride shortens or a cap crosses the body.
function limb(c,a,id,x,y,X,Y,width){
 const [u,v,w,h]=parts[id],leg=id==='leg'
 const ax=leg?.36:.5,ay=leg?.17:.14
 const dx=leg?.37*width:0,d=Math.hypot(X-x,Y-y)
 const len=Math.max(9,Math.sqrt(Math.max(0,d*d-dx*dx)))
 const H=len/(leg?.63:.72)
 c.save();c.translate(x,y)
 c.rotate(Math.atan2(Y-y,X-x)-Math.atan2(len,dx))
 if(width<0)c.scale(-1,1)
 width=Math.abs(width)
 c.drawImage(a,u,v,w,h,-ax*width,-ay*H,width,H)
 c.restore()
}
// A split in the skin, never a round reticle. The green ligatures are
// present only for the living guard. Vulnerability still belongs to the cap.
function split(c,m,h){
 const shield=m.bud?.hp>0,f=h.plate,live=m.stage==='window'
 c.save();c.translate(h.x,h.y-16);c.rotate(h.rot);c.scale(h.side,1)
 c.globalAlpha*=clamp(f*3)
 // Follow the torn edge with tapered points, from a hairline to an open seam.
 c.lineJoin='round'
 const cleft=(w,color)=>{
  c.beginPath()
  c.moveTo(-17,-6);c.lineTo(-8,-2-w);c.lineTo(-5,-6-w)
  c.lineTo(0,-1-w);c.lineTo(5,-3-w);c.lineTo(9,-12)
  c.lineTo(8,-3-w*.4);c.lineTo(12,-2);c.lineTo(18,-6)
  c.lineTo(11,2+w*.45);c.lineTo(6,1+w*.3);c.lineTo(w,3+w)
  c.lineTo(-3,8);c.lineTo(1,15);c.lineTo(-6,8);c.lineTo(-w-2,3+w)
  c.lineTo(-5,-3+w);c.lineTo(-9,w)
  c.closePath();c.fillStyle=color;c.fill()
 }
 cleft(f*4,'#402415')
 // Two fine branches recede towards the split as the window closes.
 if(live){
  const remaining=1-((m.time||192)-1)/192
  for(const z of [-1,1]){
   c.beginPath();c.moveTo(z*11,-1)
   c.quadraticCurveTo(z*(11+7*remaining),1,z*(12+13*remaining),remaining*9)
   c.lineWidth=3;c.strokeStyle='#4b2d16';c.stroke()
   c.lineWidth=1.5;c.strokeStyle=shield?'#a1ffe2':'#fffabb';c.stroke()
  }
 }
 c.scale(.88,.82)
 cleft(f*3,shield?'#36bf95':live?'#ff8032':'#cf6632')
 if(live){c.scale(.87,.75);cleft(f*(1.6+.42*Math.sin(m.age*.17)),'#fffbd1')}
 if(shield)for(const d of [-7,6]){
  c.beginPath();c.moveTo(d-5,6);c.quadraticCurveTo(d,3,d+4,-8)
  c.lineWidth=5;c.strokeStyle='#17503c';c.stroke()
  c.lineWidth=2;c.strokeStyle='#99ffd2';c.stroke()
 }
 c.restore()
}
export function morelVent(boss){
 const {s,morel:m}=boss,q=m.cue
 if(q?.kind!=='triple')return null
 const h=m.heads.find(h=>h.side===q.side)
 return {h,x:h.mx-s.x,y:h.my-s.y,charge:h.jaw}
}
function cap(c,boss,h,a,view,flip,vent){
 const {morel:m,variant:{rank}}=boss
 const firing=vent?.h===h,charge=firing?vent.charge:0
 const f=clamp(charge*2),tilt=h.rot*(1-f)
 const width=(view==='e'?78:82)+h.plate*2
 // The vent is painted at (0.512,0.856) on the open cap.
 const x=h.x+(firing?(vent.x-h.x-1)*f:0),y=h.y-9+f*3
 const id=['s','se','e','ne','n'][Math.round([2,1,0,1,2,3,4,3][m.row]*(1-f))]
 const dir=id==='s'?1:flip
 c.save();c.translate(x,y);c.rotate(tilt)
 stamp(c,a,'cap-'+id,0,0,dir*width,64)
 if(f>.85){
  // Reveal the inner gills only. Keep the same solid outer contour.
  c.save();c.beginPath();c.ellipse(1,23,17,5.6*charge,0,0,TAU);c.clip()
  stamp(c,a,'vent',0,0,width,64);c.restore()
 }
 if(!m.body.fall){
  const amber=rank===3
  mantle(c,rank,h.side*(amber?17:20),amber?-9+charge*4:-15,h.side,m.age,charge)
 }
 c.restore()
 if(h.plate>.005)split(c,m,h)
 if(firing&&charge>.44){
  const q=m.cue,k=clamp((charge-.44)/.56)
  const X=vent.x,Y=vent.y
  c.save();c.translate(X,Y);c.rotate(tilt);c.globalAlpha*=k
  const fire=c.createRadialGradient(0,0,0,0,0,16)
  fire.addColorStop(0,'#ffec75');fire.addColorStop(1,'#ff802100')
  oval(c,0,0,16,10,fire)
  oval(c,0,0,12*k,2.7*k,'#ff9625')
  oval(c,0,0,10*k,1.35*k,'#fffcad')
  if(q.elapsed<q.wind)for(let i=0;i<5;i++){
   const t=(q.elapsed/23+i*.2)%1
   oval(c,Math.cos(i*5)*(1-t)*21,3+(1-t)*(10+i*2),1.6*t,2.2*t,'#fff6ac')
  }
  c.restore()
 }
}
export function paintMorelBody(c,boss,atlas){
 const {s,morel:m}=boss,{bx,by,sway,fall,twist}=m.body
 const a=morelPalette(atlas,boss.variant.rank),dx=Math.cos(m.angle)
 const view=views[m.row],flip=m.row>=3&&m.row<=5?-1:1
 const feet=m.legs.feet,vent=morelVent(boss)
 const heads=m.heads.slice().sort((a,b)=>(a.side-b.side)*(m.cue?.side??(dx<-.32?-1:1)))
 const roll=sway*.046+twist*.1
 const bodyY=by-31-13*fall
 for(const h of heads){
  const tx=bx+h.side*19,ty=bodyY-14+h.side*roll*18
  const ex=h.x-9*Math.sin(h.rot),ey=h.y+9
  limb(c,atlas,'stem',tx,ty,ex,ey,25)
 }
 const footView=view==='ne'?'n':view
 for(const p of feet){
  const z=p.side,X=p.x-s.x+z*11,Y=p.y-s.y-p.z-10
  // The bend faces out. The same ankle lifts the toes and the lower leg.
  limb(c,atlas,'leg',bx+z*27,bodyY-2,X,Y,-z*32)
 }
 const body=m.blink&&view==='s'?'blink':'body-'+view
 stamp(c,atlas,body,bx,bodyY,flip*(76-7*Math.abs(dx)),57-15*fall,roll)
 for(const p of feet){
  const z=p.side,X=p.x-s.x+z*11,Y=p.y-s.y-p.z
  const dir=footView==='s'||footView==='n'?z:flip
  stamp(c,a,'foot-'+footView,X,Y-11,dir*(footView==='e'?29:34),26,z*p.z*.016)
 }
 for(const h of heads)cap(c,boss,h,a,view,flip,vent)
}
export function paintMorel(c,boss,atlas){
 if(boss.s.defeated)return
 const {s,morel:m}=boss,{bx,by,death}=m.body
 c.save();c.translate(s.x,s.y)
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='high'
 oval(c,0,0,59,11,'#1c10217a')
 c.globalAlpha=1-clamp((death-.72)/.28)
 for(const f of m.legs.feet)oval(c,f.x-s.x+f.side*11,f.y-s.y,18-f.z*.45,3,'#21162470')
 paintMorelBody(c,boss,atlas)
 if(boss.flash&&s.hp){
  const g=c.createRadialGradient(bx,by-39,0,bx,by-39,32)
  g.addColorStop(0,'rgba(255,230,141,'+boss.flash/10+')');g.addColorStop(1,'#ffe68d00')
  oval(c,bx,by-39,32,32,g)
 }
 if(m.bud?.hp>0){
  const b=m.bud,h=m.heads.find(h=>h.side===m.side),x=b.x-s.x,y=b.y-s.y-26
  c.strokeStyle='#76f3cd';c.lineWidth=2;c.beginPath();c.moveTo(h.x,h.y-16);c.quadraticCurveTo(x,y-38,x,y);c.stroke()
  oval(c,x,y+17,15,5,'#130d2177')
  c.save();c.translate(x,y)
  calyx(c,(180-b.ttl)%48/48,clamp((181-b.ttl)/20))
  c.restore()
  for(let i=0;i<3;i++)oval(c,x-7+i*7,y-30,3,3,i<b.hp?'#a1ffe2':'#221d28')
 }
 if(death)for(let i=0;i<14;i++){
  const t=clamp((death-.02*i)*1.8)
  c.globalAlpha=4*t*(1-t)
  stamp(c,morelPalette(atlas,boss.variant.rank),'cap-n',Math.sin(i*7)*(32+51*t),-66-75*t+123*t*t+Math.sin(i)*29,8,6,i+t*4)
 }
 c.restore()
 morelGround(c,boss,true)
}
export function morelSpore(c){
 const g=c.createRadialGradient(0,0,1,0,0,13)
 g.addColorStop(0,'#fff694');g.addColorStop(1,'#b7ee3600')
 oval(c,0,0,13,13,g)
 oval(c,-8,0,5,2,'#cedb5888');oval(c,0,0,6,6,'#392325')
 oval(c,0,0,5,5,'#ffb537');oval(c,-1,-1,3,3,'#fff9c1')
}
export function morelGround(c,boss,rim=false){
 const m=boss.morel,q=m.cue,rank=boss.variant.rank
 if(!rim&&m.stage==='turn'&&m.shift){
  c.save();c.translate(boss.s.x,boss.s.y);c.rotate(Math.atan2(m.shift.y,m.shift.x))
  for(let i=0;i<3;i++){
   const x=58+i*15+m.time%15
   c.beginPath();c.moveTo(x,-11);c.lineTo(x+10,0);c.lineTo(x,11)
   c.strokeStyle=accent[1];c.lineWidth=4;c.stroke()
  }
  c.restore()
 }
 if(rim&&m.stage==='blink'){
  const x=boss.s.x+m.side*67,y=boss.s.y-82
  c.save();c.strokeStyle=accent[5];c.lineWidth=3
  for(const z of [-1,1]){
   c.beginPath();c.arc(x,y,10+m.time%16,z<0?0:Math.PI,z<0?Math.PI:TAU);c.stroke()
  }
  c.restore()
 }
 if(!q||q.elapsed>q.wind+9)return
 const f=clamp(q.elapsed/q.wind),fade=1-clamp((q.elapsed-q.wind)/10)
 const {x,y,r,angle}=q
 c.save();c.globalAlpha=fade*(rim?.92:.4);c.lineJoin='round';c.lineCap='round'
 const triple=q.kind==='triple',over=q.kind==='overhead'
 const color=q.second?'#ff9486':accent[rank]
 if(triple){
  if(rim&&q.elapsed<=q.wind){
   const vent=morelVent(boss)
   const sx=boss.s.x+vent.x,sy=boss.s.y+vent.y
   const other=m.heads.find(h=>h!==vent.h)
   // Near the gills the marks ride the breathing animation. Far marks
   // remain on the locked world rays. Both coincide at the release tick.
   for(const a of q.rays){
    for(let i=0;i<13;i++){
     const d=10+i*15+f*4,k=clamp(1-d/120)
     const px=x+Math.cos(a)*d+(sx-x)*k,py=y+Math.sin(a)*d+(sy-y)*k
     const ox=px-boss.s.x-other.x,oy=py-boss.s.y-other.y+9
     if((ox/43)**2+(oy/34)**2<1)continue
     c.globalAlpha=(1-i*.053)*(.62+.38*f)
     c.save();c.translate(px,py);c.rotate(a)
     oval(c,0,0,4.2,2,'#432523');oval(c,0,0,3.3,1.15,color)
     c.restore()
    }
   }
  }
 }else{
  c.beginPath()
  if(over)c.arc(x,y,r,0,TAU)
  else {c.moveTo(x,y);c.arc(x,y,r,angle-q.half,angle+q.half);c.closePath()}
  if(!rim){
   c.fillStyle=f<1?'#d83e30':'#ffed9f';c.fill()
   if(over){
    oval(c,x,y,20+47*f,12+29*f,'#300f18')
    oval(c,x,y,9+25*f,6+15*f,'#160e16')
   }
  }
  else{
   c.strokeStyle='#472435';c.lineWidth=4;c.stroke()
   c.strokeStyle=color;c.lineWidth=2;c.stroke()
   c.beginPath();c.arc(x,y,Math.max(1,r*f),over?0:angle-q.half,over?TAU:angle+q.half)
   c.strokeStyle='#fff2b4';c.stroke()
   if(f>.74){
    const t=clamp((f-.74)/.26)
    c.save();c.globalAlpha*=t*.88
    const a=angle+q.side*(.73-1.46*t)*q.half
    for(let i=0;i<3;i++){
     const rad=r*(.89-i*.105)
     c.beginPath()
     if(over)c.arc(x,y,rad*(.58+.42*t),0,TAU)
     else c.arc(x,y,rad,a,a+q.side*q.half*(.25-i*.055),q.side<0)
     c.strokeStyle=i===0?'#fff5c3':color;c.lineWidth=(f===1?6:3)-i;c.stroke()
    }
    c.restore()
   }
   if(f===1)for(let i=0;i<14;i++){
    const a=over?i*TAU/14:angle+(i/13-.5)*q.half*2
    oval(c,x+Math.cos(a)*(r+q.elapsed-q.wind),y+Math.sin(a)*(r+q.elapsed-q.wind),3,3,color)
   }
  }
 }
 c.restore()
}
