import {Feet} from './spore-motion.js'
import {hurtGuardian,tickGuardian} from '../art/dungeon-003/guardian/boss-rules.mjs'
export const shellSeeds=[8,43,185,157,450,34]
const rad=Math.PI/180
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const cycle=['stomp','rush','fire','rush']
const chains={2:['rush','stomp','rush','fire'],3:['fire','rush','stomp','rush'],4:['stomp','rush','rush','fire']}
const timing={stomp:[104,1,60,180],fire:[72,1,60,180],rush:[90,48,56,228],vent:[120,36,180,480]}
export const rushWidth=52
export const rushStep=6.25
export function bindShell(b,actor){
 const s=b.s,gate=()=>b.shell.stage==='cool'?1:.55
 Object.assign(actor,{x:s.x,y:s.y,hp:s.hp,maxHP:s.maxHp,keeperHurtbox:{
  rx:52,ry:57,offsetY:-60,gate,
  zones:()=>[{x:s.x,y:s.y-60+b.shell.pose.sink*.5,rx:52,ry:57,k:gate()}]
 }})
}
const enter=(m,stage,length)=>Object.assign(m,{stage,time:0,length})
const aim=(s,p)=>Math.atan2(p.y-s.y,p.x-s.x)
function move(b,a){
 const {s}=b
 s.x=clamp(s.x+1.48*Math.cos(a),90,870);s.y=clamp(s.y+1.48*Math.sin(a),130,463)
 b.moving=true;s.aim=a
}
function runner(b,actors){
 const {s,shell:m}=b
 const w=m.runner??={type:'keeper',id:actors.length,morelBud:true,shellRunner:true,spec:{radius:12,hp:3},count:0}
 if(!actors.includes(w))actors.push(w)
 const x=s.x+(s.x>480?-138:138),y=s.y+(s.y>295?-48:48)
 Object.assign(w,{x,y,hp:3,maxHP:3,ttl:480,hidden:false,fx:{},magic:undefined,age:0,flash:0,phase:'idle',contactWait:0,rising:.55})
 m.bud={angle:aim(w,s),legs:new Feet(x,y,7,6)}
}
function deliver(m,s){
 const w=m.runner
 if(!w?.hp)return
 if(m.heat>=4){w.hp=0;return}
 if(--w.ttl<=0){w.hp=0;return}
 if(w.rising>0){w.rising=Math.max(0,w.rising-1/60);return}
 const a=m.bud.angle=aim(w,s)
 const hop=1.38+.28*Math.sin(w.ttl*.44)
 w.x+=hop*Math.cos(a);w.y+=hop*Math.sin(a)
 m.bud.legs.step(w.x,w.y)
 if(Math.hypot(w.x-s.x,w.y-s.y)<30){
  w.hp=0;m.delivered=m.age;m.heat=Math.min(3,m.heat+1)
 }
}
// A target is sampled once per ignition. Walking out of the embers works
// even after 12 ticks of reaction. Repeated casts never follow the hero.
export const kindle=46
export const poolLife=168
// Each hot spot gets a full ignition cue, even in the last volley.
export const vents=[[0,54],[0,54],[0,54],[0,39,78],[0,30,60,90],[0,24,48,72,96]]
const banks=[[12,36],[7,23,39],[5,15,25,35,45],[4,14,24,34,44],[4,12,20,28,36,44],[3,10,17,24,31,38,45]]
function ignition(m,p){
 m.spots.push({x:p.x,y:p.y,age:0,ttl:poolLife+kindle})
}
export function armShell(b,p,kind,second=false){
 const {shell:m,s,variant:{rank}}=b
 const [wind,active,recovery,cd]=timing[kind]
 if(!second||kind==='vent')m.actionId++
 m.wind=kind==='vent'&&rank===2?144:second&&kind==='fire'?42:wind
 Object.assign(m,{kind,active,recovery,cd,second,hit:false,rays:[],travel:0})
 enter(m,'wind',m.wind)
 if(kind==='vent'){
  if(m.runner)m.runner.hp=0
  m.radius=rank===2?222:186
  m.dir=aim(s,p)+(s.phase===2?-1:1)*(second?-1:1)*(rank===5?48:24)*rad
  // The next vent starts while the last fires of the first one fade.
 }else if(kind==='fire'){
  if(!second){
   const a=aim(s,p)
   m.source={x:s.x+37*Math.cos(a),y:s.y-52+13*Math.sin(a)}
   m.dir=Math.atan2(p.y-30-m.source.y,p.x-m.source.x)
  }
  m.rays=(rank===3?second?[12,24,36,48,60]:[-60,-48,-36,-24,-12]:[-60,-40,-20,0,20,40,60]).map(x=>m.dir+x*rad)
 }else{
  m.dir=aim(s,p)
  const dx=Math.cos(m.dir),dy=Math.sin(m.dir)
  m.radius=m.heat>=3?78:68
  m.distance=Math.min(active*rushStep,dx?(dx>0?870-s.x:90-s.x)/dx:Infinity,dy?(dy>0?463-s.y:130-s.y)/dy:Infinity)
 }
 s.aim=m.dir;s.attack=kind
}
function next(b,p){
 const {s,shell:m,variant:{rank}}=b,chain=chains[rank]??cycle
 // Freeze the entire attack, including the second burst, through phase changes.
 if(!['wind','active'].includes(m.stage)&&s.hp<=s.maxHp*.5)s.phase=2
 switch(m.stage){
 case 'intro':return enter(m,'move',30)
 case 'move':return armShell(b,p,chain[m.seq])
 case 'wind':return enter(m,'active',m.active)
 case 'active':
  if(m.kind==='vent'){
   if(rank===5&&!m.second)return armShell(b,p,'vent',true)
   return enter(m,'cool',180)
  }
  if(m.kind==='fire'&&rank===3&&!m.second)return armShell(b,p,'fire',true)
  return enter(m,'recover',m.recovery)
 case 'recover':
  if(m.heat===4){
   if(rank===1){
    const paths=[-1,1].map(side=>aim(s,p)+side*Math.PI/2)
    m.path=paths.find(a=>s.x+97*Math.cos(a)>90&&s.x+97*Math.cos(a)<870&&s.y+97*Math.sin(a)>130&&s.y+97*Math.sin(a)<463)??aim(s,{x:480,y:295})
    m.node={x:s.x+65*1.48*Math.cos(m.path),y:s.y+65*1.48*Math.sin(m.path)}
    return enter(m,'route',83)
   }
   return armShell(b,p,'vent')
  }
  m.seq++
  return enter(m,'move',Math.max(1,m.cd-m.active-m.recovery-timing[chain[m.seq]][0]))
 case 'route':return armShell(b,p,'vent')
 case 'cool':m.heat=m.seq=0;return enter(m,'close',24)
 case 'close':return enter(m,'move',42)
 }
}
export function inVent(x,y,a,r){
 const d=Math.hypot(x,y)
 return d<=r+1e-8&&x*Math.cos(a)+y*Math.sin(a)>=d*Math.cos(75*rad)-1e-8
}
export function ventFront(m,time=m.time){
 return 28+(m.radius-28)*Math.min(1,time/m.active)
}
function launch(arrows,x,y,a,speed){
 if(arrows.length>=48)return
 arrows.push({x,y,a,speed,radius:6,remaining:990,damage:.5,spore:true,shell:true})
}
// Echoes belong to this stomp only. Time zero is the impact, and subsequent
// pulses share its direction and heat, even while the arms are recovering.
function ring(b,arrows,count,offset=0,x=b.s.x,r=38){
 const {s,shell:m}=b
 for(let i=0;i<count;i++){
  const a=m.dir+(i+offset)*Math.PI*2/count
  launch(arrows,x+r*Math.cos(a),s.y+r*Math.sin(a),a,143)
 }
 m.lastPulse=m.age
}
function pulse(b,arrows,t){
 const {s,shell:m,variant:{rank}}=b
 const hot=m.radius===78
 const emit=(n,k=0,x,r)=>ring(b,arrows,n,k+(hot?.5:0),x,r)
 switch(rank){
 case 1:
  if(t===0||t===28)emit(hot?12:10,t?.5:0)
  break
 case 3:
  if(t%7===0&&t<=35)emit(4,t/42*(s.phase===2?-1:1))
  break
 case 4:
  // Two independent vents under the fists. Their inner rays cross.
  if(t===0)for(const z of [-1,1])emit(hot?12:10,z*.25,s.x+z*m.separation,14)
  break
 case 5:
  if(t%22===0&&t<=44)emit(hot?10:8,t/66)
  break
 default:
  if(t===0)emit((hot?18:14)+(rank===2?2:0))
 }
}
function activeTick(b,p,game,actors,arrows){
 const {s,shell:m,variant:{rank}}=b
 const x=p.x-s.x,y=p.y-s.y,dx=Math.cos(m.dir),dy=Math.sin(m.dir)
 let struck=false
 if(m.kind==='stomp'){
  struck=Math.hypot(x,y)<=m.radius
  m.separation=63-14*Math.abs(dx)
  pulse(b,arrows,0)
 }
 if(m.kind==='fire')for(const a of m.rays)launch(arrows,m.source.x,m.source.y+30,a,164)
 if(m.kind==='rush'){
  const d=Math.min(rushStep,m.distance-m.travel),t=clamp(x*dx+y*dy,0,d)
  struck=Math.hypot(x-dx*t,y-dy*t)<=rushWidth
  m.travel+=d;s.x+=d*dx;s.y+=d*dy;b.moving=true
  if(banks[rank].includes(m.time)){
   for(const z of [-1,1])launch(arrows,s.x-dx*22,s.y-dy*22,m.dir+z*Math.PI/2,143)
  }
  if(m.distance-m.travel<1e-6){
   m.length=m.time+1
   m.recoil=Math.hypot(p.x-s.x,p.y-s.y)<55?Math.min(m.travel,43):0
  }
 }
 if(m.kind==='vent'){
  const front=ventFront(m,m.time+1)
  struck=inVent(x,y,m.dir,front+12)&&Math.hypot(x,y)>=front-24
 }
 if(struck&&!m.hit){
  game.guardHit(m.kind==='vent'?(rank===2?1.5:1):.5,x,y);m.hit=true
 }
 if(m.time+1===m.length&&m.kind!=='vent'&&m.credited!==m.actionId&&!(rank===3&&m.kind==='fire'&&!m.second)){
  m.credited=m.actionId;m.heat=Math.min(4,m.heat+1)
  if(rank===4&&m.heat===2)runner(b,actors)
 }
}
export function tickShell(b,game){
 const {s,shell:m}=b,{actors,p,arrows,health}=game.snapshot(),body=actors[0]
 if(health.dead||s.defeated)return
 b.age++;m.age++;b.moving=false;b.flash=Math.max(0,b.flash-1)
 if(body.hp<s.hp){hurtGuardian(s,s.hp-body.hp);b.flash=6}
 if(!s.hp){
  arrows.length=0;m.spots=[];m.stage='death'
  if(m.runner)m.runner.hp=0
  tickGuardian(s,p);m.update(b);return
 }
 if(m.time===m.length)next(b,p)
 deliver(m,s)
 // A courier that reaches the shell primes a single extra ring. The
 // existing delivery flare has 21 ticks to expand before it releases.
 if(m.age-m.delivered===21)ring(b,arrows,12)
 s.state=({wind:'windup',recover:'recover',active:'active'})[m.stage]||'idle'
 if(s.state==='idle')s.attack=null
 if(m.stage==='move'){
  s.aim=aim(s,p)
  if(Math.hypot(p.x-s.x,p.y-s.y)>69)move(b,s.aim)
 }
 if(m.stage==='route'&&m.time>=18)move(b,m.path)
 if(m.stage==='recover'&&m.kind==='rush'&&m.recoil&&m.time<36){
  // If the charge ends on the hero, unload the armour onto the back foot.
  const d=m.recoil*Math.sin(Math.PI*(m.time+.5)/36)*Math.sin(Math.PI/72)
  s.x-=d*Math.cos(m.dir);s.y-=d*Math.sin(m.dir);b.moving=true
 }
 if(m.stage==='active')activeTick(b,p,game,actors,arrows)
 if(m.stage==='recover'&&m.kind==='stomp')pulse(b,arrows,m.time+1)
 const d=Math.hypot(p.x-s.x,p.y-s.y)
 if(d>48)m.touch=false
 if(!m.touch&&!['cool','intro','recover'].includes(m.stage)&&s.state!=='active'&&d<42){
  game.guardHit(.5,p.x-s.x,p.y-s.y);m.touch=true
 }
 if(m.kind==='vent'&&m.stage==='wind'&&vents[b.variant.rank].includes(m.time))ignition(m,p)
 for(const spot of m.spots){
  spot.age++
  if(spot.age>kindle&&spot.ttl>12&&Math.hypot((p.x-spot.x)/42,(p.y-spot.y)/31)<=1)game.guardHit(.5,p.x-spot.x,p.y-spot.y)
  spot.ttl--
 }
 m.spots=m.spots.filter(v=>v.ttl>0)
 s.ticks=m.length-++m.time;m.update(b)
 body.x=s.x;body.y=s.y
}
