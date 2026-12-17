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
 Object.assign(bud,{x:bound(s.x+h.x+48*m.side,72,886),y:s.y+h.y+50,hp:3,maxHP:3,
  ttl:180,hidden:false,fx:{},magic:undefined,age:0,flash:0,phase:'idle',contactWait:0})
}
function approach(boss,p){
 const {s,variant:v}=boss,dx=p.x-s.x,dy=p.y-s.y+32,d=Math.hypot(dx,dy)
 if(d>1)s.aim=Math.atan2(dy,dx)
 if(d<66)return
 boss.moving=true
 s.x=bound(s.x+dx/d*v.speed,90,870);s.y=bound(s.y+dy/d*v.speed,130,463)
}
export function lockMorel(boss,p,kind,side,second=false){
 const {s,morel:m}=boss,h=m.heads.find(h=>h.side===side)
 const short=second&&kind==='head',triple=kind==='triple',over=kind==='overhead'
 const wind=triple?60:over?96:short?42:75,recovery=triple?48:short?36:69
 // Arrows move on the ground plane, drawn 30 px above it. Sectors are on the floor.
 const angle=Math.atan2(p.y-(triple?30:0)-h.my,p.x-h.mx)+(triple&&second?15*rad:0)
 const reach=Math.min(108,Math.hypot(p.y-h.my,p.x-h.mx))
 const x=over?h.mx+reach*Math.cos(angle):h.mx,y=over?h.my+reach*Math.sin(angle):h.my
 m.cue={kind,side,angle,x,y,wind,recovery,elapsed:0,second,r:over?52:85,
  rays:[-22,0,22].map(d=>angle+d*rad)}
 s.attack=kind;s.aim=angle;s.state='windup';s.ticks=wind
}
export function morelStrike(q,p){
 const x=p.x-q.x,y=p.y-q.y,d=Math.hypot(x,y)
 return d<=q.r&&(q.kind==='overhead'||x*Math.cos(q.angle)+y*Math.sin(q.angle)>=d*Math.SQRT1_2-1e-8)
}
export function morelShots(q){
 return q.rays.map(a=>({x:q.x,y:q.y+30,a,speed:145,radius:5,remaining:820,damage:.5,spore:true,morel:true}))
}
function strike(boss,game,p){
 const {s,morel:m}=boss,q=m.cue
 if(q.elapsed===q.wind){
  s.state='active';s.ticks=1
  if(q.kind==='triple')game.snapshot().arrows.push(...morelShots(q).slice(0,Math.max(0,48-game.snapshot().arrows.length)))
  else if(morelStrike(q,p))game.guardHit(.5,p.x-q.x,p.y-q.y)
 }else if(q.elapsed>q.wind){
  s.state='recover';s.ticks=q.wind+q.recovery-q.elapsed
 }else s.ticks=q.wind-q.elapsed
}
function schedule(m,rank){
 m.side=rank===5&&m.cycle>0?1:-1
 m.step=0
 m.plan=[]
 for(const side of [m.side,-m.side]){
  if(rank===1)m.plan.push(['turn',30,side])
  if(rank===5&&m.cycle>0&&side===1)m.plan.push(['blink',32,side])
  m.plan.push(['open',39,side],['window',192,side],['close',18,side],['head',0,side])
 }
 m.plan.push(['rest',150,-m.side])
}
export function tickMorel(boss,game){
 const {s,morel:m,variant:{rank}}=boss,{actors,p,arrows,health}=game.snapshot(),body=actors[0]
 if(health.dead||s.defeated)return
 boss.age++;m.age++;boss.moving=false;boss.flash=Math.max(0,boss.flash-1)
 if(body.hp<s.hp){hurtGuardian(s,s.hp-body.hp);boss.flash=6}
 if(!s.hp){
  arrows.length=0
  if(m.bud)m.bud.hp=0
  m.open*=.84;m.cue=null;m.blink=false
  tickGuardian(s,p);m.update(boss);return
 }
 if(s.hp<=s.maxHp/2)s.phase=2
 if(m.bud?.hp>0&&--m.bud.ttl<=0)m.bud.hp=0
 if(Math.hypot(s.x-p.x,s.y-p.y)<39)game.guardHit(.5,p.x-s.x,p.y-s.y)
 if(!m.plan)schedule(m,rank)
 if(m.cue&&++m.cue.elapsed>=m.cue.wind+m.cue.recovery){
  const q=m.cue;m.cue=null
  if(q.kind!=='triple'){
   if(!q.second&&s.phase===2)lockMorel(boss,p,'head',q.side,true)
   else {m.step++;m.time=0}
  }
 }
 const [name,length,side]=m.plan[m.step],t=m.time??0
 m.stage=name;m.side=side;m.blink=false
 if(!m.cue){s.state='idle';s.attack=null;s.ticks=length-t}
 if(name==='turn'){
  if(!t)m.startAngle=m.angle
  s.aim=m.startAngle+side*Math.PI/4*ease((t+1)/length)
 }else if(name==='blink')m.blink=t%16>=4&&t%16<11
 else if(name==='open'){
  m.open=ease((t+1)/39)
  // Two full 108-tick volleys fit by starting the first windup during opening.
  if(rank===3&&t===15)lockMorel(boss,p,'triple',-side)
  if(rank!==1&&!m.cue)s.aim=Math.atan2(p.y-s.y,p.x-s.x)
 }else if(name==='window'){
  m.open=1
  if(!t&&rank===4)helper(m,actors,s)
  if(t===(rank===3?84:0))lockMorel(boss,p,'triple',-side,rank===3)
  if(!m.cue)approach(boss,p)
 }else if(name==='close'){
  m.open=1-ease((t+1)/18);approach(boss,p)
 }else if(name==='head'&&!m.cue)lockMorel(boss,p,rank===2?'overhead':'head',-side)
 else if(name==='rest'&&t>=30&&t<130)approach(boss,p)
 if(m.cue)strike(boss,game,p)
 m.update(boss);body.x=s.x;body.y=s.y
 m.time=t+1
 if(length&&m.time===length){
  m.step++;m.time=0
  if(m.step===m.plan.length){m.cycle++;m.plan=null}
 }
}
