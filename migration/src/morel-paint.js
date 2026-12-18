import {calyx} from './morel-ward.js'
import {accent,mantle} from './duel-ornaments.js'
import {capPalette} from './cap-palette.js'
const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x))
const oval=(c,x,y,rx,ry,fill)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()}
export function paintMorel(c,boss,atlas){
 if(boss.s.defeated)return
 const {s,morel:m}=boss,{bx,by,sway,fall,death}=m.body
 const a=capPalette(atlas,boss.variant.rank),dx=Math.cos(m.angle),dy=Math.sin(m.angle)
 const side=Math.abs(dx),back=clamp((.02-dy)*2.1),profile=clamp((side-.74)*4.3)
 const tile=(i,x,y,ax,ay,sx=1,sy=sx,rot=0,img=a)=>{
  c.save();c.translate(x,y);c.rotate(rot);c.scale(sx*.53,sy*.53)
  c.drawImage(img,(i%4)*320,Math.floor(i/4)*320,320,320,-ax,-ay,320,320);c.restore()
 }
 c.save();c.translate(s.x,s.y)
 oval(c,0,0,59,11,'#1c10217a')
 c.globalAlpha=1-clamp((death-.72)/.28)
 const feet=m.legs.feet
 const order=dx<0?feet:[feet[1],feet[0]]
 const root=f=>{
  const z=f.side,rx=f.x-s.x-z*9,ry=f.y-s.y-f.z
  const shoulder=bx+z*(38-8*side)
  const angle=Math.atan2(ry-10+36-by,rx-shoulder)-Math.PI/2
  tile(z<0?8:9,shoulder,-36+by,155+z*72,232,1,1-.23*fall,angle*.32+z*.04*sway)
  oval(c,f.x-s.x,f.y-s.y,19,3,'#21162470')
  tile(z<0?10:11,f.x-s.x,f.y-s.y-f.z,z<0?95:222,299,1-side*.13,1,z*f.z*.018)
 }
 const heads=m.heads.slice().sort((a,b)=>m.cue ? (a.side-b.side)*m.cue.side : (a.side-b.side)*(dx<-.32?-1:1))
 for(const h of heads){
  const tx=bx+h.side*16,ty=by-47
  const ex=h.x-h.side*10,ey=h.y+21
  c.lineCap='round';c.beginPath();c.moveTo(tx,ty)
  c.quadraticCurveTo(tx+(ex-tx)*.44,ty+(ey-ty)*.72,ex,ey)
  for(const [w,color] of [[22,'#382517'],[16,'#c29c72'],[10,'#edc99a']]){
   c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
 }
 root(order[0])
 tile(6,bx,by-34,155,236,1-side*.12,1-.38*fall,sway*.046+m.body.twist*.1)
 root(order[1])
 if(back<1){
  c.save();c.globalAlpha*=1-back
  tile(7,bx+dx*21,by-37,157,225,1-side*.43,m.blink?.12:1-fall*.86,dx*.08+sway*.04,atlas)
  c.restore()
 }
 for(const h of heads){
  const sign=h.side,k=h.plate
  const scale=1+sign*dx*.066+k*.028
  const cap=i=>tile(i,h.x,h.y,sign<0?91:221,145,scale*(1-side*.055),scale*(1-.07*h.jaw),h.rot)
  if(back<1&&profile<1)cap(sign<0?1:0)
  if(back<1&&profile>0){c.save();c.globalAlpha*=profile;cap(sign<0?2:4);c.restore()}
  if(back>0){c.save();c.globalAlpha*=back;cap(sign<0?3:5);c.restore()}
  if(!fall)mantle(c,boss.variant.rank,h.x+sign*24,h.y-26,sign,m.age,h.jaw)
  if(h.jaw>.005){
   const f=h.jaw,x=h.mx-s.x,y=h.my-s.y
   oval(c,x,y,10*f+1,7*f+.3,'#392218')
   oval(c,x,y+1,8*f,5*f,'#994328')
   if(m.cue?.kind==='triple')oval(c,x,y,5*f,5*f,'#fff789')
  }
 }
 for(const h of heads)if(h.plate>.005){
  const f=h.plate,x=h.x,y=h.y-19
  const shield=m.bud?.hp>0
  c.save();c.translate(x,y);c.rotate(h.rot)
  oval(c,0,0,15*f,13*f,'#40241e')
  oval(c,0,0,12*f,10*f,shield?'#36bf95':'#ff8451')
  oval(c,0,0,6*f*(1+.1*Math.sin(m.age*.17)),7*f,'#fff5b9')
  for(const side of [-1,1])tile(12,side*(3+11*f),0,84,48,.42*f,1.08*f,side*f*.28)
  if(m.stage==='window'){
   c.lineWidth=1.6;c.strokeStyle=shield?'#96ffe1':'#fff4bd';c.beginPath()
   c.arc(0,0,16,-Math.PI/2,TAU*(1-(m.time||192)/192)-Math.PI/2);c.stroke()
  }
  c.restore()
 }
 if(boss.flash&&s.hp)oval(c,bx,by-46,23,15,'rgba(255,230,141,'+boss.flash/16+')')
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
  tile(12,Math.sin(i*7)*(32+51*t),-66-75*t+123*t*t+Math.sin(i)*29,84,48,.36)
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
   c.translate(x,y)
   for(const a of q.rays){
    c.save();c.rotate(a)
    const plate=boss.morel.heads.find(h=>h.plate>.1)
    for(let i=0;i<12;i++){
     const d=15+i*15+f*10
     if(plate&&Math.hypot(x+Math.cos(a)*d-boss.s.x-plate.x,y+Math.sin(a)*d-boss.s.y-plate.y+19)<29)continue
     c.globalAlpha=(1-i*.060)*(.6+.4*f)
     oval(c,d,0,3.8,2.9,'#432523');oval(c,d,0,2.8,2,color)
    }
    c.restore()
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
    const h=m.heads.find(h=>h.side===q.side)
    const mx=boss.s.x+h.x,my=boss.s.y+h.y+15
    const a=angle+q.side*(.5-clamp((f-.74)/.26))*q.half*1.5
    const tx=over?x:x+Math.cos(a)*r*.83,ty=over?y:y+Math.sin(a)*r*.83
    c.save();c.globalAlpha*=clamp((f-.74)*4)*.85
    c.beginPath()
    if(over){c.moveTo(mx,my);c.quadraticCurveTo(mx+(tx-mx)*.58,my-9,tx,ty)}
    else{
     c.arc(x,y,r*.83,a,a+q.side*q.half*.44,q.side<0)
     c.quadraticCurveTo(mx+(tx-mx)*.55,my, mx,my)
    }
    c.strokeStyle=color;c.lineWidth=f===1?8:3;c.stroke()
    c.strokeStyle='#fff5c3';c.lineWidth=1.5;c.stroke();c.restore()
   }
   if(f===1)for(let i=0;i<14;i++){
    const a=over?i*TAU/14:angle+(i/13-.5)*q.half*2
    oval(c,x+Math.cos(a)*(r+q.elapsed-q.wind),y+Math.sin(a)*(r+q.elapsed-q.wind),3,3,color)
   }
  }
 }
 c.restore()
}
