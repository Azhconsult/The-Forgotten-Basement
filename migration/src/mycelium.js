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
 if(!w.hp&&w.age>.34)return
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
