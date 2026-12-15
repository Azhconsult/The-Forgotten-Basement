const SpiderArt=(()=>{
 const atlas=Atlas.load(SPIDER_META,SPIDER_PNG)
 function pose(w){
  if(w.phase==='dead')return 9+Math.min(3,Math.floor(w.age/.135))
  if(w.phase==='recovery'&&w.age<.14)return 7
  if(w.flash>0)return 8
  if(w.phase==='windup')return w.age<.32?5:6
  if(w.moving)return 1+Math.floor(w.walk*1.6)%4
  return w.age%1.2<.58?0:5
 }
 function draw(c,w,s,debug){
  const x=Math.round(w.x),y=Math.round(w.y)
  c.save();c.imageSmoothingEnabled=false
  c.fillStyle='#160f1288';c.beginPath();c.ellipse(x,y-2,24,8,0,0,2*Math.PI);c.fill()
  if(w.flash>0&&w.hp)c.filter='brightness(1.6)'
  atlas.draw(c,w.phase==='chase'?w.facing??WolfArt.indexFor(w.angle):WolfArt.indexFor(w.angle),pose(w),x,y)
  c.filter='none'
  if(debug&&w.hp){c.fillStyle='#21101a';c.fillRect(x-21,y-73,42,6);c.fillStyle='#ebad6d';c.fillRect(x-20,y-72,40*w.hp/s.hp,4)}
  c.restore()
 }
 function silk(c,z,progress,warning){
  const r=z.radius,tau=Math.PI*2
  c.save();c.translate(Math.round(z.x),Math.round(z.y))
  c.fillStyle=warning?'#e984452b':'#b99bd73d'
  c.strokeStyle=warning?'#ffae65':'#cbb6df';c.lineWidth=1.5
  c.beginPath();c.arc(0,0,r,0,tau);c.fill();c.stroke()
  if(warning){
   c.lineWidth=4;c.strokeStyle='#ffdd98';c.beginPath();c.arc(0,0,r-4,-Math.PI/2,tau*progress-Math.PI/2);c.stroke()
   c.lineWidth=1;c.strokeStyle='#ffdb92';c.beginPath()
   for(let i=0;i<8;i++){const a=i*tau/8;c.moveTo(Math.cos(a)*(r-12),Math.sin(a)*(r-12));c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
   c.stroke()
  }else{
   c.globalAlpha=Math.min(1,progress*5);c.lineWidth=1.2;c.strokeStyle='#f0daffce'
   c.beginPath()
   for(let i=0;i<10;i++){
    const a=i*tau/10+.15,b=a+tau/10,m=(a+b)/2
    c.moveTo(0,0);c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
    for(const k of [.23,.45,.69,.95]){
     const d=k*r
     c.moveTo(Math.cos(a)*d,Math.sin(a)*d)
     c.quadraticCurveTo(Math.cos(m)*d*.71,Math.sin(m)*d*.71,Math.cos(b)*d,Math.sin(b)*d)
    }
   }
   c.stroke()
  }
  c.restore()
 }
 function ground(c,room){
  for(const z of room.zones)silk(c,z,(z.until-room.time)/z.duration,false)
  for(const w of room.actors)if(w.mark)silk(c,w.mark,w.age/w.spec.windup,true)
 }
 return {draw,pose,ground,ready:atlas.ready,sprite:atlas.draw}
})()
// R-009 P05. Lab distances in C07 units, 105 px/s. No contact or direct-damage attack.
Encounters.define('EN04',{hp:2,speed:63,windup:.95,recovery:1.25,reach:210,radius:21,
 zoneRadius:53,duration:1.5,slow:.2,contactDamage:0},({w,s,dt,d,a,hero,world})=>{
 if(w.phase==='chase'){
  if(d>1e-6)Encounters.turn(w,a)
  if(d>s.reach+1e-6){Encounters.move(w,Math.min(s.speed*dt,d-s.reach));return}
  if(world.time<w.id*.29)return
  w.mark={x:hero.x,y:hero.y,radius:s.zoneRadius}
  Encounters.transition(w,'windup')
 }else if(w.phase==='windup'&&w.age+1e-9>=s.windup){
  world.zones.push({...w.mark,owner:w.id,slow:s.slow,duration:s.duration,until:world.time+s.duration})
  w.mark=null;w.attacks++;Encounters.transition(w,'recovery')
 }else if(w.phase==='recovery'&&w.age+1e-9>=s.recovery)Encounters.transition(w,'chase')
},SpiderArt)
Encounters.register('spider','Вересковый паук',[['EN04',765,285]])
Encounters.register('brood','Выводок',[['EN04',220,212],['EN04',740,220],['EN04',470,462]])
Encounters.register('mixed','Лесная опушка',[['EN04',760,285],['EN02',206,216],['EN02',287,396]])
