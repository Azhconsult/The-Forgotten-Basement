const ArcherArt=actorArt(ARCHER_META,ARCHER_PNG,w=>{
 if(w.phase==='windup')return w.age<.25?5:6
 if(w.phase==='recovery'&&w.age<.15)return 7
 return basicPose(w)
})
function sees(blocks,x,y,tx,ty,margin=0){
 return !blocks.some(b=>segmentDistance(b.x,b.y,x,y,tx,ty)<=b.radius+margin)
}
Encounters.define('EN03',{hp:2.5,speed:57.75,radius:19,windup:.6,recovery:.9,
 reach:344,retreat:136,damage:1,arrowSpeed:248,range:540},({w,s,dt,d,a,world})=>{
 if(w.phase==='chase'){
  if(d>1e-6)Encounters.turn(w,a)
  const clear=sees(world.blocks,w.x,w.y,w.x+Math.cos(a)*d,w.y+Math.sin(a)*d,3)
  if(d<s.retreat&&clear){
   Encounters.move(w,-dt*s.speed)
   if(w.moving&&w.age<.7)return
  }else if(d>s.reach+1e-6||!clear){
   Encounters.move(w,dt*s.speed);return
  }
  Encounters.transition(w,'windup')
 }else if(w.phase==='windup'&&w.age+1e-9>=s.windup){
  w.attacks++
  world.arrows.push({x:w.x,y:w.y,a:w.angle,speed:s.arrowSpeed,remaining:s.range,damage:s.damage})
  Encounters.transition(w,'recovery')
 }else if(w.phase==='recovery'&&w.age+1e-9>=s.recovery)Encounters.transition(w,'chase')
},ArcherArt)
Encounters.register('archer','Мародёр-лучник',[['EN03',780,285]])
Encounters.register('ambush','RC03 · Лесная засада',[['EN03',780,275],['EN04',220,198],['EN02',205,380]])
const ArrowArt=(()=>{
 const image=new Image();image.src='data:image/png;'+'base64,'+ARROW_PNG
 function advance(room,dt,hero,hit,dead){
  const {arrows,sparks}=room
  for(let i=sparks.length-1;i>=0;i--)if((sparks[i].age+=dt)>.22)sparks.splice(i,1)
  for(let i=arrows.length-1;i>=0;i--){
   const a=arrows[i],ux=Math.cos(a.a),uy=Math.sin(a.a),n=Math.min(a.remaining,dt*a.speed)
   const x=a.x,y=a.y;a.x+=n*ux;a.y+=n*uy;a.remaining-=n
   const blocked=!sees(room.blocks,x,y,a.x,a.y,3)||a.x<60||a.x>900||a.y<84||a.y>485
   const struck=!blocked&&!dead&&segmentDistance(hero.x,hero.y,x,y,a.x,a.y)<=17
   if(struck)hit(ux,uy,a.damage)
   if(blocked||struck||a.remaining<1e-6){
    arrows.splice(i,1);sparks.push({x:a.x,y:a.y,age:0})
   }
  }
 }
 function guide(c,room){
  for(const w of room.actors)if(w.type==='EN03'&&w.phase==='windup'){
   c.save();c.translate(w.x,w.y-30);c.rotate(w.angle)
   c.strokeStyle='#ffae69';c.lineWidth=2;c.setLineDash([6,6])
   c.beginPath();c.moveTo(20,0);c.lineTo(chargeLength(w,room.blocks),0);c.stroke();c.restore()
  }
 }
 function draw(c,room){
  c.save();c.imageSmoothingEnabled=false
  for(const a of room.arrows){
   c.save();c.translate(a.x,a.y-30);c.rotate(a.a)
   if(image.complete)c.drawImage(image,-24,-7,30,14)
   c.restore()
  }
  for(const z of room.sparks){
   const f=z.age/.22
   c.globalAlpha=1-f;c.fillStyle='#ffbc70'
   for(let i=0;i<8;i++){const a=i*Math.PI/4;c.fillRect(z.x+Math.cos(a)*f*23,z.y-30+Math.sin(a)*f*23,3,3)}
  }
  c.restore()
 }
 return {advance,draw,guide}
})()
