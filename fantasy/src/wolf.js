// EN02 · V5.6.1 approved timings + V5.6.3 contact radius. No render clock.
Encounters.define('EN02',{
 hp:2,speed:89.25,windup:.35,recovery:.8,reach:47,halfAngle:Math.PI/3,damage:1,
 contactDamage:.5,contactRadius:42,contactCooldown:.85,radius:23
},({w,s,dt,d,a,strike})=>{
 if(w.phase==='chase'){
  if(d>1e-6)Encounters.turn(w,a)
  if(d<=s.reach-5+1e-6){
   Encounters.transition(w,'windup')
   w.attackKind=w.attacks%2===0?'bite':'paw'
  }else Encounters.move(w,Math.min(s.speed*dt,Math.max(0,d-(s.reach-5))))
 }else if(w.phase==='windup'&&w.age+1e-9>=s.windup){
  w.attacks++;Encounters.transition(w,'recovery')
  if(d<=s.reach&&Math.abs(Encounters.diff(a,w.angle))<=s.halfAngle){w.bites++;strike()}
 }else if(w.phase==='recovery'&&w.age+1e-9>=s.recovery)Encounters.transition(w,'chase')
},WolfArt)
Encounters.register('duel','Серый волк',[['EN02',730,290]])
Encounters.register('pack','RC01 · Стая',[[180,195],[770,215],[230,390],[700,400]].map(([x,y])=>['EN02',x,y]))
