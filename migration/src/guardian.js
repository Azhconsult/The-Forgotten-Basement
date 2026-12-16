import {newGuardian,hurtGuardian,tickGuardian,ATTACKS,direction} from '../art/dungeon-003/guardian/boss-rules.mjs'
import base from '../art/dungeon-003/guardian/root-guardian-atlas.json' with {type:'json'}
import motion from '../art/dungeon-003/guardian/motion/manifest.json' with {type:'json'}
const bounds={left:90,right:870,top:130,bottom:463}
export class Guardian{
 s=newGuardian(480,295,138)
 age=0
 flash=0
 moving=false
 tick(game){
  const s=this.s,{actors,p,health}=game.snapshot()
  if(health.dead||s.defeated)return
  this.age++;this.flash=Math.max(0,this.flash-1)
  const target=actors[0]
  if(target&&target.hp<s.hp){hurtGuardian(s,s.hp-target.hp);this.flash=6}
  this.moving=false
  if(s.state==='idle'&&this.age>36&&Math.hypot(s.x-p.x,s.y-p.y)>94){
   this.moving=true;s.aim=Math.atan2(p.y-s.y,p.x-s.x)
   s.x+=Math.cos(s.aim)*1.3;s.y+=Math.sin(s.aim)*1.3
  }
  for(const e of tickGuardian(s,p,bounds)){
   if(e.type==='damage')game.guardHit(e.halfHearts/2,p.x-s.x,p.y-s.y)
  }
  if(target){target.x=s.x;target.y=s.y}
 }
 art(c,images,layer){
  const s=this.s,t=s.ticks,a=ATTACKS[s.attack],angle=s.aim
  c.save()
  if(layer==='ground'){
   c.drawImage(images.seal,302,145,356,290)
   for(const x of [180,780]){
    c.fillStyle='#ffae381a';c.beginPath();c.arc(x,268,90,0,Math.PI*2);c.fill()
   }
   if(s.state==='windup'||s.state==='active'||s.state==='recover'&&t>a.recover-10){
    c.fillStyle=s.state==='windup'?'#ff542942':'#ffaf4699';c.strokeStyle='#ffbc63';c.lineWidth=3
    if(s.attack==='charge'){
     // Follow the same clamped path and round hit radius as tickGuardian.
     let x=s.x,y=s.y
     c.beginPath();c.moveTo(x,y)
     for(let i=0;i<(s.state==='windup'?a.active:s.state==='active'?t:0);i++){
      x=Math.max(bounds.left,Math.min(bounds.right,x+a.speed*Math.cos(angle)))
      y=Math.max(bounds.top,Math.min(bounds.bottom,y+a.speed*Math.sin(angle)))
      c.lineTo(x,y)
     }
     c.lineCap=c.lineJoin='round'
     c.lineWidth=a.radius*2;c.strokeStyle=c.fillStyle;c.stroke()
     c.beginPath();c.arc(x,y,a.radius,0,Math.PI*2)
     c.lineWidth=3;c.strokeStyle='#ffbc63';c.stroke()
    }else for(const q of s.attack==='roots'?s.targets:[s]){
     const arc=a.halfAngle??Math.PI
     c.beginPath();if(a.halfAngle)c.moveTo(q.x,q.y)
     c.arc(q.x,q.y,a.radius,angle-arc,angle+arc);c.closePath();c.fill();c.stroke()
     if(s.attack==='roots'&&s.state!=='windup')c.drawImage(images.root,q.x-42,q.y-64,84,86)
    }
   }
   if(s.defeated)c.drawImage(images.portal,595,208,110,110)
  }else if(layer==='body'){
   const step=Math.floor(this.age/7)%4
   let pose=this.moving?['strideA','idle','strideB','idle'][step]:'idle'
   if(s.state==='windup')pose=t>a.windup*.7?'idle':s.attack==='charge'?'rush':'windup'
   if(s.state==='phaseShift')pose='windup'
   if(s.state==='active'||s.state==='recover'&&t>a.recover-19)pose=s.attack==='charge'?'rush':'slam'
   if(this.flash>3&&s.hp&&s.state==='recover'&&t<a.recover-19)pose='hurt'
   if(s.state==='dying')pose=t>68?'hurt':t>40?'slam':'fallen'
   if(s.defeated)pose='fallen'
   const id=pose+'-'+direction(angle),f=base.frames[id]?.frame
   const frame=f?[f.x,f.y,256,256]:motion.frames[id]
   if(s.defeated)c.globalAlpha=.55
   const lift=this.moving?-Math.round(3*Math.abs(Math.sin(this.age*Math.PI/14))):
    s.state==='windup'?Math.round(5*t/a.windup)-5:
    s.state==='dying'?Math.round(6*Math.sin(Math.PI*t/90)):
    pose==='idle'?Math.round(2*Math.sin(this.age*.086)):0
   c.drawImage(f?images.guardian:images.motion,...frame,s.x-80,s.y-140+lift,160,160)
   if(s.state==='dying')for(let i=0;i<20;i++){
    c.fillStyle=i%2?'#fabe4a':'#9a804a'
    c.fillRect(s.x+Math.sin(i*9)*(90-t),s.y-30-(90-t)*(i%4)*.43,4,4)
   }
  }else if(!s.defeated){
   c.fillStyle='#140f0dec';c.fillRect(300,62,360,39)
   c.fillStyle=this.flash>3?'#fff4cd':s.phase===2?'#e46837':'#cf9e49';c.fillRect(306,88,348*s.hp/s.maxHp,7)
   if(s.state==='windup'){
    c.fillStyle='#ffbf5b'
    c.fillRect(306,97,348*(1-t/a.windup),3)
   }
   c.font='bold 16px Georgia';c.fillStyle='#fff0c1';c.textAlign='center'
   c.fillText(s.state==='phaseShift'?'Печать расколота!':'Корневой Страж'+(s.phase===2?' · II':''),480,81)
  }
  c.restore()
 }
}
