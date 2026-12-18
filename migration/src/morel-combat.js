import {morelHurtbox} from './keeper-hurtbox.js'
import {hurtGuardian,tickGuardian} from '../art/dungeon-003/guardian/boss-rules.mjs'
export const morelSeeds=[3,120,61,14,135,158]
const rad=Math.PI/180
const ease=t=>t*t*(3-2*t)
const bound=(v,a,b)=>Math.max(a,Math.min(b,v))
export function bindMorel(boss,actor){
 const s=boss.s
 Object.assign(actor,{x:s.x,y:s.y,hp:s.hp,maxHP:s.maxHp,parentId:actor.id,keeperHurtbox:morelHurtbox(boss)})
}
function helper(m,actors,s){
 const h=m.heads.find(h=>h.side===m.side)
 // One stable slot. Never schedule a normal mob death or a loot event.
 const bud=m.bud??={type:'keeper',id:actors.length,morelBud:true,spec:{radius:12,hp:3},count:0}
 if(!actors.includes(bud))actors.push(bud)
 Object.assign(bud,{x:bound(s.x+h.x+62*m.side,76,884),y:bound(s.y+h.y+54,111,450),hp:3,maxHP:3,
  ttl:180,hidden:false,fx:{},magic:undefined,age:0,flash:0,phase:'idle',contactWait:0})
}
function approach(boss,p){
 const {s,variant:v}=boss,dx=p.x-s.x,dy=p.y-s.y+32,d=Math.hypot(dx,dy)
 if(d>1)s.aim=Math.atan2(dy,dx)
 if(d<31)return
 boss.moving=true
 s.x=bound(s.x+dx/d*v.speed,90,870);s.y=bound(s.y+dy/d*v.speed,130,463)
}
// Wind, recovery, interval. Each sequence fits inside one weak-cap window.
export const fans=[2,3,3,4,3,4]
const rhythms={2:[43,26,84],3:[36,18,60],4:[29,15,47]}
const bends=[[0,12],[-14,0,14],[0,11,-11,0],[-18,-6,6,18],[0,14,-14],[12,-12,12,-12]]
export function lockMorel(boss,p,kind,side,second=false,index=0){
 const {s,morel:m,variant:{rank}}=boss,h=m.heads.find(h=>h.side===side)
 const shot=kind==='triple',high=kind==='overhead'
 const [wind,recovery]=shot?rhythms[fans[rank]]:high?[88,52]:second?[62,41]:[76,51]
 const x=shot?h.mx:s.x+side*16,y=shot?h.my:s.y-12
 const angle=Math.atan2(p.y-(shot?30:0)-y,p.x-x)+(shot?bends[rank][index]*side*rad:0)
 const spread=rank===2?[-32,-16,0,16,32]:rank===4?[-30,-10,10,30]:[-22,0,22]
 m.cue={kind,side,angle,x,y,wind,recovery,elapsed:0,second,index,
  rays:shot?spread.map(d=>angle+d*rad):[]}
 s.attack=kind;s.aim=angle;s.state='windup';s.ticks=wind
}
// Each mushroom has its own birth tick. The exact same footprint is used
// by collision and drawing. The last mushroom is planted on the wall.
export function sproutLine(q,angle=q.angle){
 const dx=Math.cos(angle),dy=Math.sin(angle)
 const exit=(x,d,lo,hi)=>Math.abs(d)<1e-8?Infinity:((d>0?hi:lo)-x)/d
 const end=Math.min(exit(q.x,dx,60,900),exit(q.y,dy,84,485))
 const nodes=[]
 const n=Math.max(1,Math.ceil((end-20)/21))
 for(let i=0;i<=n;i++){
  const d=end<21?end:20+(end-20)*i/n
  nodes.push({x:q.x+d*dx,y:q.y+d*dy,birth:Math.round(d/4),r:q.kind==='overhead'?23:19})
  if(end<21)break
 }
 return {nodes,age:0,hit:false,until:nodes.at(-1).birth+36}
}
export function growWave(m,q){
 const offsets=q.kind==='overhead'?[-15,0,15]:[0]
 for(const d of offsets)m.waves.push(sproutLine(q,q.angle+d*rad))
}
export function sproutRadius(t,r){
 if(t<=0||t>=36)return 0
 return r*ease(Math.min(1,t/9,(36-t)/15))
}
export function waveTick(m,game,p){
 for(const w of m.waves){
  w.age++
  if(w.hit)continue
  for(const node of w.nodes){
   const t=w.age-node.birth,r=sproutRadius(t,node.r)
   if(t<6||t>28||Math.hypot(p.x-node.x,p.y-node.y)>r)continue
   game.guardHit(.5,p.x-node.x,p.y-node.y)
   w.hit=true;break
  }
 }
 if(m.waves.length)m.waves=m.waves.filter(w=>w.age<w.until)
}
export function morelShots(q){
 return q.rays.map(a=>({x:q.x,y:q.y+30,a,speed:145,radius:5,remaining:990,damage:.5,spore:true,morel:true}))
}
function strike(boss,game,p){
 const {s,morel:m}=boss,q=m.cue
 if(q.elapsed===q.wind){
  s.state='active';s.ticks=1
  if(q.kind==='triple')game.snapshot().arrows.push(...morelShots(q).slice(0,Math.max(0,48-game.snapshot().arrows.length)))
  else growWave(m,q)
 }else if(q.elapsed>q.wind){
  s.state='recover';s.ticks=q.wind+q.recovery-q.elapsed
 }else s.ticks=q.wind-q.elapsed
}
function schedule(m,rank){
 m.side=rank===5&&m.cycle%2?1:-1
 m.step=0
 m.plan=[]
 for(const side of [m.side,-m.side]){
  if(rank===1)m.plan.push(['turn',30,side])
  if(rank===5&&side===m.side)m.plan.push(['blink',32,side])
  m.plan.push(['open',39,side],['window',192,side],['close',18,side],['wave',0,side])
 }
 m.plan.push(['rest',85,-m.side])
}
export function tickMorel(boss,game){
 const {s,morel:m,variant:{rank}}=boss,{actors,p,arrows,health}=game.snapshot(),body=actors[0]
 if(health.dead||s.defeated)return
 boss.age++;m.age++;boss.moving=false;boss.flash=Math.max(0,boss.flash-1)
 if(body.hp<s.hp){hurtGuardian(s,s.hp-body.hp);boss.flash=6}
 if(!s.hp){
  arrows.length=0;m.waves.length=0
  if(m.bud)m.bud.hp=0
  m.open*=.84;m.cue=null;m.blink=false
  tickGuardian(s,p);m.update(boss);return
 }
 if(s.hp<=s.maxHp/2)s.phase=2
 if(m.bud?.hp>0&&--m.bud.ttl<=0)m.bud.hp=0
 const gap=Math.hypot(s.x-p.x,s.y-p.y)
 if(gap>55)m.touch=false
 if(gap<39&&!m.touch){game.guardHit(.5,p.x-s.x,p.y-s.y);m.touch=true}
 if(!m.plan)schedule(m,rank)
 if(m.cue&&++m.cue.elapsed>=m.cue.wind+m.cue.recovery){
  const q=m.cue;m.cue=null
  if(q.kind!=='triple'){
   if(!q.second&&(s.phase===2||rank===5))lockMorel(boss,p,'wave',rank===5?-q.side:q.side,true)
   else {m.step++;m.time=0}
  }
 }
 const [name,length,side]=m.plan[m.step],t=m.time??0
 m.stage=name;m.side=side;m.blink=false
 if(!m.cue){s.state='idle';s.attack=null;s.ticks=length-t}
 if(name==='turn'){
  if(!t){
   m.startAngle=m.angle
   const flank=Math.atan2(p.y-s.y,p.x-s.x)+side*Math.PI/2
   m.shift={x:Math.cos(flank)*boss.variant.speed,y:Math.sin(flank)*boss.variant.speed}
   if(s.x+m.shift.x*length<90||s.x+m.shift.x*length>870||s.y+m.shift.y*length<130||s.y+m.shift.y*length>463){
    m.shift.x*=-1;m.shift.y*=-1
   }
  }
  s.x=bound(s.x+m.shift.x,90,870);s.y=bound(s.y+m.shift.y,130,463);boss.moving=true
  s.aim=m.startAngle+side*Math.PI/4*ease((t+1)/length)
 }else if(name==='blink')m.blink=t%16>=4&&t%16<11
 else if(name==='open'){
  m.open=ease((t+1)/39)
  if(rank!==1&&!m.cue)s.aim=Math.atan2(p.y-s.y,p.x-s.x)
 }else if(name==='window'){
  m.open=1
  if(!t&&rank===4)helper(m,actors,s)
  const interval=rhythms[fans[rank]][2],index=t/interval
  if(Number.isInteger(index)&&index<fans[rank])lockMorel(boss,p,'triple',-side,index>0,index)
  if(!m.cue||m.cue.elapsed>m.cue.wind+4)approach(boss,p)
 }else if(name==='close'){
  m.open=1-ease((t+1)/18);approach(boss,p)
 }else if(name==='wave'&&!m.cue)lockMorel(boss,p,rank===2?'overhead':'wave',-side)
 else if(name==='rest')approach(boss,p)
 waveTick(m,game,p)
 if(m.cue)strike(boss,game,p)
 m.update(boss);body.x=s.x;body.y=s.y
 m.time=t+1
 if(length&&m.time===length){
  m.step++;m.time=0
  if(m.step===m.plan.length){m.cycle++;m.plan=null}
 }
}
