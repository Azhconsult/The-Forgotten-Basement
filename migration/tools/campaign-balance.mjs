// Repeatable input-only stress test. Full starting health, no drops, no forced damage or healing.
import {createCanvas} from '@napi-rs/canvas'
import {create} from '../.generated/combat.js'
import {Campaign} from '../src/campaign.ts'
import {styles,applyStyle} from '../src/loadouts.ts'
import {selectBoss} from '../src/boss-pool.js'

const directions=Array.from({length:8},(_,i)=>[Math.round(Math.cos(i*Math.PI/4)),Math.round(Math.sin(i*Math.PI/4))])
function press(g,x,y,arrow){
 const keys=arrow?['arrowright','arrowdown','arrowleft','arrowup']:['d','s','a','w']
 const signs=[x,y,-x,-y]
 keys.forEach((key,i)=>g.key(key,signs[i]>0))
}
export function decide(g,r){
 const {actors,p,arrows}=g.snapshot(),s=r.guardian.s
 const distance=w=>Math.hypot(w.x-p.x,w.y-p.y)
 const danger=actors.filter(w=>w.hp>0).sort((a,b)=>distance(a)-distance(b))
 if(!danger.length)return
 const target=danger[0],dx=target.x-p.x,dy=target.y-p.y
 const aim=Math.round(Math.atan2(dy,dx)*4/Math.PI+8)%8
 press(g,...directions[aim],true)
 let best=-Infinity,move=[0,0]
 for(const [x,y] of [[0,0],...directions]){
  const n=Math.hypot(x,y)||1
  const u=Math.max(80,Math.min(880,p.x+48*x/n)),v=Math.max(115,Math.min(475,p.y+48*y/n))
  const d=(w)=>Math.hypot(w.x-u,w.y-v)
  const offset=Math.abs((target.y-v)*Math.cos(aim*Math.PI/4)-(target.x-u)*Math.sin(aim*Math.PI/4))
  let score=-Math.abs(d(target)-195)*.35-offset*.75-.04*Math.hypot(u-480,v-280)
  for(const w of danger)score-=Math.max(0,100-d(w))*5
  for(const a of arrows)for(const dt of [.2,.45])score-=Math.max(0,42-Math.hypot(p.x+dt*x/n*102-a.x-dt*a.speed*Math.cos(a.a),p.y+dt*y/n*102-a.y-dt*a.speed*Math.sin(a.a)))*4
  if(s.state==='windup'||s.state==='active'){
   if(s.attack==='roots')for(const q of s.targets)score-=Math.max(0,70-d(q))*6
   if(s.attack==='charge'){
    const a=Math.cos(s.aim),b=Math.sin(s.aim),t=Math.max(0,Math.min(192,(u-s.x)*a+(v-s.y)*b))
    score-=Math.max(0,70-Math.hypot(u-s.x-t*a,v-s.y-t*b))*6
   }else if(s.attack!=='roots')score-=Math.max(0,170-d(s))*5
  }
  if(score>best){best=score;move=[x,y]}
 }
 press(g,...move,false)
}
if(import.meta.main){
const g=create({},()=>createCanvas(1,1),{})
console.log('region,id,seed,class,ticks,hp,bossHP,shots,hits,result')
for(const region of ['prison','garden'])for(let id=0;id<5;id++){
 let seed=1
 while(selectBoss(seed,region,1).id!==id||selectBoss(seed,region,1).rank!==0)seed++
 for(let i=0;i<styles.length;i++){
  const r=new Campaign(g,seed,region).current
  applyStyle(g,i,'human');r.talent.style=i
  r.startGuardianDemo()
  let ticks=0
  while(!r.guardian.s.defeated&&!g.snapshot().health.dead&&ticks<7200){
   if(ticks%8===0)decide(g,r)
   r.step();ticks++
  }
  const {health,shots,hits}=g.snapshot()
  console.log([region,id,seed,styles[i][0],ticks,health.hp,r.guardian.s.hp.toFixed(2),shots,hits,health.dead?'death':r.guardian.s.defeated?'win':'timeout'].join(','))
 }
}
}
