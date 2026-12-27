import {shotColors} from './duel-fx.js'
import {calyx,ward} from './morel-ward.js'
import {sproutRadius} from './morel-combat.js'
import {mantle} from './duel-ornaments.js'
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
  const q=m.cue,t=q.elapsed-q.wind
  const pulse=t>=0&&t<=q.hold?1-.6*(t%6)/6:1
  const k=clamp((charge-.44)/.56)*pulse
  const X=vent.x,Y=vent.y
  c.save();c.translate(X,Y);c.rotate(tilt);c.globalAlpha*=k
  const fire=c.createRadialGradient(0,0,0,0,0,16)
  const tint=shotColors[rank]||'#ff9625'
  fire.addColorStop(0,tint);fire.addColorStop(1,tint+'00')
  oval(c,0,0,16,10,fire)
  oval(c,0,0,12*k,2.7*k,tint)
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
export function paintMorel(c,boss,atlas,onlyBud=false){
 if(boss.s.defeated)return
 const {s,morel:m}=boss,{bx,by,death}=m.body
 c.save();c.translate(s.x,s.y)
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='high'
 oval(c,0,0,59,11,'#1c10217a')
 c.globalAlpha=1-clamp((death-.72)/.28)
 for(const f of m.legs.feet)oval(c,f.x-s.x+f.side*11,f.y-s.y,18-f.z*.45,3,'#21162470')
 if(!onlyBud)paintMorelBody(c,boss,atlas)
 if(boss.flash&&s.hp){
  const g=c.createRadialGradient(bx,by-39,0,bx,by-39,32)
  g.addColorStop(0,'rgba(255,230,141,'+boss.flash/10+')');g.addColorStop(1,'#ffe68d00')
  oval(c,bx,by-39,32,32,g)
 }
 if(m.bud?.hp>0){
  const b=m.bud,h=m.heads.find(h=>h.side===m.side),x=b.x-s.x,y=b.y-s.y-26
  ward(c,h,x,y,m.age,b.hp)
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

}
// No projected path. Only the earth and mushrooms that have actually risen.
export function morelGround(c,boss,atlas){
 const m=boss.morel
 if(!m.waves.length)return
 const a=morelPalette(atlas,boss.variant.rank)
 c.save();c.imageSmoothingEnabled=true
 for(const w of m.waves){
  for(const [i,n] of w.nodes.entries()){
   const t=w.age-n.birth,r=sproutRadius(t,n.r)
   if(!r)continue
   const z=i%2?1:-1
   c.save();c.translate(n.x,n.y)
   // A tuft rises from a split in the earth. Vary its height and bias
   // along the wave so successive stalks never read as identical markers.
   const h=r*(1.22+.06*Math.sin(i*8.6))
   oval(c,0,0,r*.98,r*.47,'#2916229a')
   for(let j=-2;j<=2;j++){
    const u=j*.36
    oval(c,u*r,Math.sin(j*5+i)*r*.18,r*.24,r*.2,j%2?'#77402a':'#472720')
   }
   if(t>=6&&t<=28)oval(c,0,-1,r*.64,r*.12,'#ffc450')
   stamp(c,atlas,'stem',z*r*.11,-h*.35,r*.44,h*.84,z*.21)
   stamp(c,a,'cap-s',z*r*.2,-h*.8,1.22*r,r*.94,z*.16)
   if(i%3!==1){
    stamp(c,atlas,'stem',-z*r*.51,-r*.22,r*.23,r*.57,-z*.24)
    stamp(c,a,'cap-se',-z*r*.56,-r*.58,r*.7,r*.55,-z*.22)
   }
   if(t<16)for(let k=0;k<4;k++){
    const u=t/16
    oval(c,(k-1.5)*u*15,-Math.sin(Math.PI*u)*(9+4*k),2.6*(1-u),2.6*(1-u),k%2?'#ffde78':'#573422')
   }
   c.restore()
  }
 }
 c.restore()
}
