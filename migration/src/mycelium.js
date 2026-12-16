// Compiled into the combat closure by extract.py. Atlas indices in prison-082/manifest.json.
function prisonStamp(c,index,x,y,size,atlas=images.mycelium){
 c.drawImage(atlas,index%4*64,Math.floor(index/4)*64,64,64,Math.round(x-size/2),Math.round(y-size/2),size,size)
}
function spores(world,w,start,count,step,speed){
 for(let i=0;i<count&&world.arrows.length<48;i++)
  world.arrows.push({x:w.x,y:w.y,a:start+i*step,speed,remaining:480,damage:.5,spore:true})
}
const fungusArt={draw(c,w){
 const charged=w.phase==='windup',burst=w.type==='puff'
 if(!w.hp)return crumble(c,w)
 c.save()
 if(!w.hp)c.globalAlpha=1-w.age/.34
 const lift=w.moving?Math.abs(Math.sin(w.walk*.12))*5:2*Math.sin(w.age*5)
 c.fillStyle='#24182470';c.beginPath();c.ellipse(w.x,w.y,22,7,0,0,Math.PI*2);c.fill()
 prisonStamp(c,(burst?10:8)+Number(charged),w.x,w.y-24-lift,charged?78:68)
 if(charged&&!burst)prisonStamp(c,12,w.x+Math.cos(w.angle)*27,w.y-24+Math.sin(w.angle)*27,17+12*w.age)
 c.restore()
}}
for(const burst of [false,true])Encounters.define(burst?'puff':'cap',{
 hp:burst?3:2,radius:burst?25:23,speed:burst?59:54,contactRadius:30,contactDamage:.5,contactCooldown:1
},({w,s,world,d,a,dt})=>{
 if(w.phase==='chase'){
  Encounters.turn(w,a)
  if(d>(burst?55:285)){Encounters.move(w,dt*s.speed);return}
  w.angle=a;Encounters.transition(w,'windup')
 }else if(w.phase==='windup'&&w.age>=.85){
  if(burst)world.damage(w,w.hp)
  else{spores(world,w,w.angle,1,0,174);Encounters.transition(w,'recovery')}
 }else if(w.phase==='recovery'&&w.age>=1.35)Encounters.transition(w,'chase')
},fungusArt)

// Keep stable target indices across splits. Reuse exhausted slots only on a new room.
function scaleActor(w,depth){
 const level=depth-1
 if(!level||w.type==='keeper')return
 w.hp=Math.ceil(w.hp*(1+.18*level)*2)/2
 w.spec={...w.spec,hp:w.hp,speed:w.spec.speed*(1+.075*level)}
}
function sprout(world,type,x,y){
 if(world.actors.length>=48)return
 const spec=Encounters.types.get(type).spec
 const w={id:world.actors.length,type,spec,hp:spec.hp,x:Math.max(90,Math.min(x,dungeonMaxX())),y:Math.max(122,Math.min(y,dungeonMaxY())),
  phase:'chase',age:0,walk:0,angle:0,flash:0,count:0,fx:{},contactWait:.85,moving:false,attackKind:'bite',attacks:0,bites:0,contacts:0,rising:.55}
 scaleActor(w,dungeonSpace?.depth??1)
 Terrain.correct(w,world.blocks,w.spec.radius);world.actors.push(w)
}
function crumble(c,w){
 if(w.age>.62)return
 const t=w.age/.62
 c.save();c.globalAlpha=1-t*t
 if(w.type==='cap'||w.type==='puff'||w.type==='runner'||w.type==='nest')
  prisonStamp(c,14,w.x,w.y-24,54+Math.round(22*t),images.monsters)
 for(let i=0;i<9;i++){
  const a=i*2.4,r=t*(20+i*3)
  c.fillStyle=['#ffd86b','#d36524','#8d517d'][i%3]
  c.fillRect(w.x+Math.cos(a)*r,w.y-10+Math.sin(a)*r*.42-Math.sin(t*Math.PI)*(20+i*3),5,5)
 }
 c.restore()
}
const animatedMob={draw(c,w){
 if(!w.hp)return crumble(c,w)
 const fly=w.type==='gnat'||w.type==='bird',clock=WolfLab.room.time
 const size=({gnat:36,bird:58,rat:48,runner:48,nest:78,jailer:77})[w.type]
 const index=({gnat:9+Math.floor(clock*10)%2,bird:6,rat:11,runner:13,nest:12,jailer:15})[w.type]
 const lift=w.rising?0:fly?14+5*Math.sin(clock*8):3*Math.abs(Math.sin(w.walk*1.6))
 c.save();c.fillStyle='#160f1955';c.beginPath();c.ellipse(w.x,w.y,size*.3,6,0,0,Math.PI*2);c.fill()
 if(w.type==='runner'&&w.rising){
  const k=1-w.rising/.55
  prisonStamp(c,k<.7?12:13,w.x,w.y-16*k,Math.round(18+30*k),images.monsters)
 }else{
  prisonStamp(c,index,w.x,w.y-size*.38-lift,size,images.monsters)
 }
 if(w.phase==='windup')prisonStamp(c,12,w.x+Math.cos(w.angle)*22,w.y-27+Math.sin(w.angle)*22,16+18*w.age)
 c.restore()
}}
for(const [type,hp,speed,radius] of [['gnat',1,76,11],['bird',2,96,17],['runner',1.5,73,15],['rat',1.5,84,15],['nest',3,29,25],['jailer',4,48,23]]){
 Encounters.define(type,{hp,speed,radius,contactRadius:radius+9,contactDamage:.5,contactCooldown:1},
 ({w,s,d,a,dt,world})=>{
  if(w.rising>0){w.rising-=dt;return}
  if(type==='jailer'||type==='bird'){
   if(w.phase==='windup'){
    if(w.age>=.9){
     spores(world,w,w.angle-.25,3,.25,160);Encounters.transition(w,'recovery')
    }
    return
   }
   if(w.phase==='recovery'){if(w.age>1.6)Encounters.transition(w,'chase');return}
   if(d<240&&w.age>.7){w.angle=a;Encounters.transition(w,'windup');return}
  }
  const drift=type==='gnat'||type==='bird'?1.1*Math.sin(world.time*5+w.id*3):type==='rat'?.46*Math.sin(w.age*8):0
  Encounters.turn(w,a+drift)
  Encounters.move(w,dt*s.speed*(type==='rat'&&w.age%2<.35?1.5:1))
 },animatedMob)
}
