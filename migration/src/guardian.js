import {newGuardian,hurtGuardian,tickGuardian,ATTACKS,direction} from '../art/dungeon-003/guardian/boss-rules.mjs'
const bounds={left:90,right:870,top:130,bottom:463}
export class Guardian{
 route=undefined
 s=newGuardian(480,295,138)
 age=0
 flash=0
 moving=false
 tick(game){
  const s=this.s,{actors,p,health}=game.snapshot()
  if(s.defeated){this.age++;return}
  if(health.dead)return
  this.age++;this.flash=Math.max(0,this.flash-1)
  const target=actors[0]
  if(target&&target.hp<s.hp){hurtGuardian(s,s.hp-target.hp);this.flash=6}
  if(s.hp>0&&Math.hypot(s.x-p.x,s.y-p.y)<52)game.guardHit(.5,p.x-s.x,p.y-s.y)
  this.moving=false
  if(s.state==='idle'&&this.age>36&&Math.hypot(s.x-p.x,s.y-p.y)>94){
   this.moving=true;s.aim=Math.atan2(p.y-s.y,p.x-s.x)
   s.x+=Math.cos(s.aim)*1.3;s.y+=Math.sin(s.aim)*1.3
  }
  for(const e of tickGuardian(s,p,bounds)){
   if(e.type==='attack'&&s.attack==='roots'&&this.route){
    for(const q of s.targets.slice(1)){
     const live=actors.filter(w=>w.hp>0).length
     if(live<5)game.summon(this.route.region==='garden'?'gnat':'runner',q.x,q.y)
    }
   }
   if(e.type==='attack'&&s.attack==='slam'){
    const {arrows}=game.snapshot()
    for(let i=0;i<8;i++)arrows.push({x:s.x,y:s.y,a:s.aim+(i+.5)*Math.PI/4,speed:122,remaining:395,damage:.5,spore:true})
   }
   if(e.type==='damage')game.guardHit(e.halfHearts/2,p.x-s.x,p.y-s.y)
  }
  if(!s.hp){
   game.snapshot().arrows.length=0
   for(const w of actors.slice(1))if(w.hp>0){w.hp=0;w.age=0;w.phase='dead'}
  }
  if(target){target.x=s.x;target.y=s.y}
 }
 art(c,images,layer){
  const s=this.s,t=s.ticks,a=ATTACKS[s.attack],angle=s.aim
  c.save()
  if(layer==='ground'){
   if(s.state==='windup'||s.state==='active'||s.state==='recover'&&t>a.recover-10){
    const preparing=s.state==='windup',power=preparing?1-t/a.windup:1
    const cloud=(x,y,r,arc=Math.PI,n=32)=>{
     const g=c.createRadialGradient(x,y,0,x,y,r)
     g.addColorStop(0,'#ffb13426');g.addColorStop(.82,preparing?'#ff5a2066':'#ffb13e99');g.addColorStop(1,'#ff8b301a')
     c.fillStyle=g;c.beginPath();c.moveTo(x,y);c.arc(x,y,r,angle-arc,angle+arc);c.closePath();c.fill()
     for(let i=0;i<n;i++){
      const theta=angle-arc+2*arc*i/n,rad=r*(i%2?.97:.49+.39*Math.sin(i*12+this.age*.06))
      const size=2+Math.floor(3*power)
      c.fillStyle=i%3?'#ffc547dc':'#ffe6a2'
      c.fillRect(Math.round(x+Math.cos(theta)*rad),Math.round(y+Math.sin(theta)*rad),size,size)
     }
    }
    if(s.attack==='charge'){
     let x=s.x,y=s.y
     const steps=preparing?a.active:s.state==='active'?t:0
     for(let i=0;i<=steps;i++){
      if(i%5===0||i===steps)cloud(x,y,a.radius,Math.PI,12)
      x=Math.max(bounds.left,Math.min(bounds.right,x+a.speed*Math.cos(angle)))
      y=Math.max(bounds.top,Math.min(bounds.bottom,y+a.speed*Math.sin(angle)))
     }
    }else for(const q of s.attack==='roots'?s.targets:[s]){
     cloud(q.x,q.y,a.radius,a.halfAngle)
     if(s.attack==='roots'&&!preparing&&!this.route)c.drawImage(images.mycelium,0,64,64,64,q.x-42,q.y-64,84,84)
    }
   }
   if(s.defeated)c.drawImage(images.treasury,Math.floor(this.age/9)%4*64,64,64,64,585,169,130,130)
  }else if(layer==='body'){
   const step=Math.floor(this.age/7)%4
   let pose=this.moving?['strideA','idle','strideB','idle'][step]:'idle'
   if(s.state==='windup')pose=t>a.windup*.7?'idle':s.attack==='charge'?'rush':'windup'
   if(s.state==='phaseShift')pose='windup'
   if(s.state==='active'||s.state==='recover'&&t>a.recover-19)pose=s.attack==='charge'?'rush':'slam'
   if(this.flash>3&&s.hp&&s.state==='recover'&&t<a.recover-19)pose='hurt'
   if(s.state==='dying')pose=t>68?'hurt':t>40?'slam':'fallen'
   if(s.defeated)pose='fallen'
   const dir=direction(angle),col={s:0,sw:1,se:1,w:2,e:2,nw:3,ne:3,n:4}[dir]
   const row=pose==='windup'||pose==='rush'?1:pose==='slam'||pose==='hurt'?2:0
   const frame=pose==='fallen'?15:col===4?12+row:row*4+col
   if(s.defeated)c.globalAlpha=.55
   const lift=this.moving?-Math.round(3*Math.abs(Math.sin(this.age*Math.PI/14))):
    s.state==='windup'?Math.round(5*t/a.windup)-5:
    s.state==='dying'?Math.round(6*Math.sin(Math.PI*t/90)):
    pose==='idle'?Math.round(2*Math.sin(this.age*.086)):0
   c.save();c.translate(Math.round(s.x),Math.round(s.y)+lift)
   if(dir.includes('e'))c.scale(-1,1)
   c.drawImage(images.fungusBoss,frame%4*64,Math.floor(frame/4)*64,64,64,-75,-136,150,150)
   c.restore()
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
   c.fillText(s.state==='phaseShift'?'Печать расколота!':'Страж грибницы'+(s.phase===2?' · II':''),480,81)
  }
  c.restore()
 }
}
