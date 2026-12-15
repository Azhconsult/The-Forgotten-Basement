// Actor poses use the same timeline for gallery and game.
function actorArt(meta,png,pose){
 const atlas=Atlas.load(meta,png)
 function draw(c,w,s,debug){
  c.save();c.imageSmoothingEnabled=false
  c.fillStyle='#160f1288';c.beginPath();c.ellipse(w.x,w.y-3,s.radius,9,0,0,Math.PI*2);c.fill()
  if(w.flash>0&&w.hp)c.filter='brightness(1.45)'
  const i=w.phase==='chase'?w.facing??WolfArt.indexFor(w.angle):WolfArt.indexFor(w.angle)
  atlas.draw(c,i,pose(w),w.x,w.y)
  c.filter='none'
  if(debug&&w.hp){c.fillStyle='#21101a';c.fillRect(w.x-21,w.y-90,42,6);c.fillStyle='#ef9864';c.fillRect(w.x-20,w.y-89,40*w.hp/s.hp,4)}
  c.restore()
 }
 return {draw,pose,sprite:atlas.draw,ready:atlas.ready}
}
function basicPose(w){
 if(w.phase==='dead')return 8+Math.min(3,Math.floor(w.age/.155))
 if(w.flash>0)return 8
 if(w.moving)return Math.floor(w.walk*1.65)%4
 return w.age%1.5<1?4:0
}
const BoarArt=actorArt(BOAR_META,BOAR_PNG,w=>{
 if(w.phase==='charge')return [7,2,6,0][Math.floor(w.age*15)%4]
 if(w.phase==='windup')return w.age<.42?5:6
 return basicPose(w)
})
function segmentDistance(x,y,x1,y1,x2,y2){
 const dx=x2-x1,dy=y2-y1
 const t=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy||1)))
 return Math.hypot(x-x1-t*dx,y-y1-t*dy)
}
function chargeLength(w,blocks){
 const dx=Math.cos(w.angle),dy=Math.sin(w.angle)
 let n=w.spec.range
 if(Math.abs(dx)>1e-8)n=Math.min(n,((dx>0?880:80)-w.x)/dx)
 if(Math.abs(dy)>1e-8)n=Math.min(n,((dy>0?475:115)-w.y)/dy)
 for(const b of blocks){
  const x=b.x-w.x,y=b.y-w.y,u=x*dx+y*dy,q=(b.radius+w.spec.radius)**2-(x*dy-y*dx)**2
  if(q>=0&&u>0)n=Math.min(n,Math.max(0,u-Math.sqrt(q)))
 }
 return n
}
function drawCharge(c,w){
 if(w.phase!=='windup'||w.type!=='EN01')return
 c.save();c.translate(w.x,w.y);c.rotate(w.angle)
 c.fillStyle='#e36c4136';c.strokeStyle='#ffae70';c.lineWidth=2
 const radius=w.spec.hitRadius
 c.fillRect(0,-radius,w.left,2*radius);c.strokeRect(0,-radius,w.left,2*radius)
 c.fillStyle='#ffc38c';c.fillRect(0,-radius,w.left*w.age/w.spec.windup,4)
 for(let i=32;i<w.left;i+=44){
  c.beginPath();c.moveTo(i-9,-8);c.lineTo(i,0);c.lineTo(i-9,8);c.stroke()
 }
 c.restore()
}
Encounters.define('EN01',{hp:3,speed:78.75,radius:25,windup:.75,recovery:1.1,damage:1,
 reach:302,range:354,chargeSpeed:435,hitRadius:32,contactCooldown:.85},
 ({w,s,dt,d,a,strike,world,hero})=>{
  if(w.phase==='chase'){
   if(d>1e-6)Encounters.turn(w,a)
   if(d>s.reach+1e-6){Encounters.move(w,Math.min(d-s.reach,s.speed*dt));return}
   if(world.actors.some(o=>o!==w&&o.type==='EN01'&&['charge','windup'].includes(o.phase)))return
   w.left=chargeLength(w,world.blocks);w.struck=false
   Encounters.transition(w,'windup')
  }else if(w.phase==='windup'&&w.age+1e-9>=s.windup){
   w.attacks++;Encounters.transition(w,'charge')
  }else if(w.phase==='charge'){
   const x=w.x,y=w.y,n=Math.min(w.left,s.chargeSpeed*dt,chargeLength(w,world.blocks))
   Encounters.move(w,n);w.left-=n
   if(!w.struck&&segmentDistance(hero.x,hero.y,x,y,w.x,w.y)<=s.hitRadius){
    w.struck=true;strike()
   }
   if(w.left<1e-6||n<s.chargeSpeed*dt-1e-6)Encounters.transition(w,'recovery')
  }else if(w.phase==='recovery'&&w.age+1e-9>=s.recovery)Encounters.transition(w,'chase')
 },BoarArt)
Encounters.register('boar','Вересковый кабан',[['EN01',770,285]])
Encounters.register('trail','RC02 · Кабанья тропа',[['EN01',170,215],['EN01',775,370],['EN02',710,170]])
