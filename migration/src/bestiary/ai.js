import {advanceMotion} from './motion.js'
import {species} from './catalog.js'
import {paintCreature,paintGround} from './paint.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const point=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r})
const angle=(w,p)=>Math.atan2(p.y-w.y,p.x-w.x)
const at=p=>({x:p.x,y:p.y})
const dash={orbit:297,flock:360,venom:331,rush:468,bite:207,lunge:306,trail:332,ram:316,chain:299,dive:353,sleep:408}
const areas={slam:71,guard:76,burst:53,split:63,scatter:61,jump:55,dig:52,reach:71,bomb:59,lob:49,cloud:65,web:57}
const melee={club:[82,.86],sweep:[136,1.31]}
const release=new Set(['lob','bomb','web','cloud'])
const launch=new Set(['dig','jump','leap'])
const children={burst:'cen043',brood:'cen053',split:'cen073',chain:'cen093',scatter:'cen123',cocoon:'cen053',hive:'cen010'}
export function installBestiary(E,T,images,space,sprout){
 let hazards=[],pending=0,reserve=6,freeAt=0,nextFlock=0
 function silk(world,p){
  if(p.clearLow)return 0
  if(world.zones.some(z=>z.cen&&world.time<z.until&&dist(z,p)<=z.radius))return world.time<freeAt?1:.65
  return 0
 }
 const change=E.transition
 const reset=()=>{hazards=[];pending=0;reserve=6;freeAt=0;nextFlock=0}
 const clear=(q,world,r)=>{
  const g=space(),nav=g?.plan?.architecture?.nav
  return g?.zones?.some(z=>q.x>=z.left&&q.x<=z.right&&q.y>=z.top&&q.y<=z.bottom)&&
   (!nav||nav.reached(q))&&world.blocks.every(b=>dist(b,q)>r+b.radius)&&
   !g.plan?.blocks.some(b=>b.art==='pit'&&dist(b,q)<47)
 }
 function land(target,w,world,r){
  if(clear(target,world,r))return target
  const nav=space()?.plan?.architecture?.nav
  if(nav){
   const k=nav.near(target,7)
   if(k>=0&&clear(nav.point(k),world,r))return nav.point(k)
  }
  for(const n of [24,48,72,100])for(let i=0;i<12;i++){
   const q=point(target,i*Math.PI/6,n)
   if(clear(q,world,r))return q
  }
  return at(w)
 }
 function spawn(w,world,count){
  const type=children[w.spec.skill]
  for(let i=0;i<count&&reserve&&world.actors.length<14;i++){
   const q=land(point(w,i*2*Math.PI/count+.55,44),w,world,12)
   sprout(world,type,q.x,q.y)
   const child=world.actors.at(-1)
   child.parent=w.id;child.rising=.39;reserve--
  }
 }
 function hazard(world,q,r,kind,duration,delay=0){
  if(hazards.length>=16)return
  const start=world.time+delay
  hazards.push({...at(q),r,kind,start,until:start+duration,next:start})
 }
 function die(w,world){
  const s=w.spec
  if(!s.cen)return
  w.link=null
  for(const a of world.actors)if(a.link===w)a.link=null
  if(!s.spawn||s.skill==='hive'||s.skill==='cocoon'||!reserve)return
  pending++;w.splitting=true
  world.schedule(null,.51,()=>{
   pending--;w.splitting=false
   if(s.skill==='burst')hazard(world,w,57,'burst',.22)
   spawn(w,world,s.spawn)
  })
 }
 function shielded(w,world){
  return world.actors.some(v=>v.link===w&&v.hp>0&&v.phase==='active'&&dist(v,w)<256&&T.clear(world.blocks,v,w,2))
 }
 function damage(w,n,hero,world){
  if(!w.spec?.cen)return n
  const k=w.spec.skill
  if((k==='guard'||k==='ram')&&w.phase!=='recovery'&&Math.abs(E.diff(w.angle,angle(w,hero)))<.97){
   w.blocked=.16;w.counter=true;n*=.4
  }
  if(shielded(w,world))n*=.62
  return n
 }
 function tick(world,hero,hit,dead){
  if(dead)return
  for(const z of world.zones)if(z.cen&&!z.caught&&!hero.clearLow&&dist(z,hero)<=z.radius){
   z.caught=true
   if(world.time>=freeAt+.48)freeAt=world.time+.16
  }
  for(const w of world.actors)if(w.hp>0&&w.spec.skill==='chain'&&world.time>=(w.sampleAt??0)){
   w.sampleAt=world.time+.06
   w.trail??=[];w.trail.unshift(at(w))
   if(w.trail.length>24)w.trail.pop()
  }
  for(let i=hazards.length-1;i>=0;i--){
   const z=hazards[i]
   if(world.time>=z.until){hazards.splice(i,1);continue}
   if(world.time>=z.next&&dist(z,hero)<z.r){
    z.next=world.time+.73
    const a=angle(z,hero);hit(Math.cos(a),Math.sin(a),.5)
   }
  }
 }
 function shot(world,w,a){
  if(world.arrows.length<32)world.arrows.push({x:w.x,y:w.y,a,speed:178,remaining:395,damage:.5,spore:true})
 }
 function attack({w,s,world,d,a,dt,hero,strike}){
  const k=s.skill,t=w.age,sign=w.id%2?-1:1,clock=world.time
  if(w.rising>0){w.rising-=dt;return}
  if(w.blocked>0)w.blocked-=dt
  if(w.phase==='recovery'){
   if(t<s.rest){
    if(t<s.rest*.58&&['bite','bolt','venom','orbit','flock','dive','sleep'].includes(k)){
     w.angle=a+Math.PI;E.move(w,s.speed*dt*1.22)
    }
    return
   }
   change(w,'chase');return
  }
  if(w.phase==='emerge'){
   if(t>.31){if(d<=52)strike();if(w.type==='cen022')shot(world,w,a);change(w,'recovery')}
   return
  }
  if(w.phase==='chase'){
   E.turn(w,a)
   if(k==='hive'||k==='cocoon'){
    if((w.waves||0)>=2||!reserve||world.actors.some(v=>v.hp>0&&v.parent===w.id)){w.exhausted=!reserve||w.waves>=2;return}
   }else if(k==='brood'){
    w.angle=a+(d<138?Math.PI:d<261?sign*1.42:0)
    E.move(w,s.speed*dt);return
   }else if(k==='sleep'&&!w.awake&&d>220&&clock<4.2)return
   else if(k==='link'){
    const candidates=world.actors.filter(v=>v!==w&&v.hp>0&&v.spec.skill!=='link'&&!v.spec.child&&v.parent===undefined&&!shielded(v,world))
    w.ally=candidates.sort((u,v)=>dist(w,u)-dist(w,v))[0]??null
    if(w.ally&&dist(w,w.ally)>148){w.angle=angle(w,w.ally);E.move(w,s.speed*dt);return}
   }
   const swarm=k==='flock',nest=k==='hive'||k==='cocoon'
   if(swarm){
    const peers=world.actors.filter(v=>v.hp>0&&v.type===w.type)
    const i=peers.indexOf(w),lead=peers[0]
    const rank=Math.ceil(i/2),side=i%2?1:-1
    const heading=angle(lead,hero)+Math.sin(clock*2.7)*.23
    const q=point(lead,heading+Math.PI+side*(.83+.18*Math.sin(clock*3)),rank*51)
    // Keep a moving wedge. Release an individual only on its attack beat.
    const holding=t<1.04+i*.16||clock<nextFlock||d>185
    if(i&&holding&&dist(w,q)<340&&t<2.8){
     w.angle=angle(w,q)
     E.move(w,Math.min(dist(w,q),dt*(s.speed+Math.min(89,dist(w,q)*1.3))))
     return
    }
    if(!i&&d<160&&holding){
     w.angle=heading+1.27
     E.move(w,s.speed*dt);return
    }
   }
   if(k==='sleep')w.awake=true
   const warm=k==='orbit'?.96:swarm?1.04+(w.id%6)*.16:k==='leap'?.55+w.id*.21:.37+(w.id%4)*.14
   const ready=nest||k==='cloud'||k==='link'&&w.ally||d<=s.range&&(!swarm||clock>=nextFlock)
   if(!ready||t<warm&&!w.counter){
    let speed=s.speed
    if(k==='orbit'&&d<192){w.angle=a+sign*(1.55+(124-d)*.011);speed*=1.24}
    else if(k==='dive'||k==='chain')w.angle+=.48*Math.sin(clock*6+w.id)
    else if(['bolt','fan','web','lob','bomb','echo'].includes(k)&&d<s.range*.72)w.angle+=sign*(d<112?2.45:1.55)
    else if(s.family===7||k==='rush'||s.family===12)speed*=Math.sin(clock*7+w.id)>.1?1.46:.35
    else if(d<43)speed=0
    if(speed)E.move(w,speed*dt)
    return
   }
   w.angle=k==='orbit'?a+sign*Math.min(.48,24/Math.max(1,d)):a
   if(swarm)nextFlock=clock+.24
   w.origin=at(w)
   w.goal=land(k==='leap'?point(hero,a+sign*1.28,19):at(hero),w,world,s.radius)
   if(k==='web')w.goal=at(hero)
   w.reach=0
   if(dash[k])for(let n=1;n<=Math.ceil(60*s.active);n++){
    const length=dash[k]*Math.min(n/60,s.active)
    if(!clear(point(w,w.angle,length),world,s.radius-1))break
    w.reach=length
   }
   w.wind=w.counter&&k==='guard'?.37:s.wind
   w.counter=false;w.hit=false;w.travelled=0;w.emitted=0;w.attacks++
   if(k==='spikes')w.spikes=[61,124,187].map(r=>point(w,w.angle,r)).filter(q=>clear(q,world,6))
   change(w,'windup');return
  }
  if(w.phase==='windup'){
   if(t<w.wind)return
   change(w,'active');w.origin=at(w)
   if(k==='bolt'||k==='fan')for(const v of k==='fan'?[-.32,0,.32]:[0])shot(world,w,w.angle+v)
   // Secondary attacks are tied to the existing release frame.
   if(k==='venom'||k==='trail'||k==='reach'||k==='spikes')shot(world,w,w.angle)
   if(k==='cloud')for(const turn of [-.24,.24])shot(world,w,w.angle+turn)
   if(k==='link'){
    if(w.ally?.hp>0&&!shielded(w.ally,world)&&T.clear(world.blocks,w,w.ally,2))w.link=w.ally
    else if(!w.ally)shot(world,w,w.angle)
    w.ally=null
   }
   if(k==='hive'||k==='cocoon'){spawn(w,world,2);w.waves=(w.waves||0)+1}
   if(melee[k]&&d<melee[k][0]&&Math.abs(E.diff(a,w.angle))<melee[k][1])strike()
   if(['slam','guard','burst','split','scatter','reach'].includes(k)&&d<areas[k])strike()
   return
  }
  const progress=Math.min(1,t/s.active)
  if(dash[k]){
   const step=Math.max(0,w.reach*(progress+Math.sin(Math.PI*progress)*.22)-w.travelled)
   const q=point(w,w.angle,step)
   if(!clear(q,world,s.radius-1)){change(w,'recovery');return}
   E.move(w,step);w.travelled+=step
   if(!w.hit&&dist(hero,w)<s.radius+20){w.hit=true;strike()}
   if((k==='venom'||k==='trail')&&progress>=(w.emitted+1)/3){
    hazard(world,w,24,'acid',1.68,.27);w.emitted++
   }
  }else if(launch.has(k)){
   const u=progress*progress*(3-2*progress)
   w.x=w.origin.x+(w.goal.x-w.origin.x)*u;w.y=w.origin.y+(w.goal.y-w.origin.y)*u
   if(u===1){
    if(k==='dig'){change(w,'emerge');return}
    if(dist(w,hero)<areas.jump)strike()
   }
  }else if(k==='echo'){
   if(!w.hit&&Math.abs(d-progress*277)<12&&Math.abs(E.diff(a,w.angle+.84))>.49){strike();w.hit=true}
  }else if(k==='spikes'){
   while(w.emitted<w.spikes.length&&t>=w.emitted*.18)hazard(world,w.spikes[w.emitted++],30,'spike',.26)
  }else if(k==='link'&&w.link&&(!shielded(w.link,world)||w.link.hp<=0))w.link=null
  if(progress<1)return
  if(release.has(k)){
   if(k==='web'){
    if(world.zones.length<6)world.zones.push({...w.goal,owner:w.id,cen:true,radius:areas.web,slow:.65,duration:3.1,until:clock+3.1})
   }else hazard(world,w.goal,areas[k],k,k==='bomb'?.23:2)
  }
  w.link=null
  change(w,'recovery')
 }
 for(const s of Object.values(species))E.define(s.id,{...s,cen:true,damage:.5,contactDamage:0,contactCooldown:.65},attack,{
  draw:(c,w)=>paintCreature(c,w,images.cen,images.wings)
 })
 return {reset,tick,die,damage,silk,advanceMotion,busy:()=>pending>0||hazards.length>0,ground:(c,world)=>paintGround(c,world,hazards,images.cen)}
}
