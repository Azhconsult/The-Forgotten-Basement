import {dungeon} from "../src/dungeon-core.ts"
import {buildFootprints} from "../src/dungeon-footprints.js"
import {create} from '../.generated/combat.js'
import {Campaign} from '../src/campaign.ts'
import {applyStyle} from '../src/loadouts.ts'
import {createCanvas} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
// End-to-end sample: only key presses, a flask and the normal E prompt. No damage injection.
function route(r){
 const queue=[[84]],seen=new Set([84])
 for(const path of queue){
  const u=path.at(-1)
  if(u===r.map.boss)return path
  for(const v of r.map.rooms[u].doors){
   if(seen.has(v)||r.layout.rooms[r.layout.cellOwner[v]].cells.length>1)continue
   seen.add(v);queue.push([...path,v])
  }
 }
}
export function drive(seed=28,style=0,bestiary=false){
 const tape=[[],[]]
 for(const k of [seed,(seed+0x9e3779b9)>>>0]){const map=dungeon(k,1,0);if(!route({map,layout:buildFootprints(map,k,{composite:true})}))return}
 const game=create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 const c=new Campaign(game,seed,'prison'),log=[]
 applyStyle(game,style,'human')
 let ticks=0
 for(let depth=1;depth<=2;depth++){
  const r=c.current,path=route(r)
  if(!path)return
  if(r.guardian.variant.rank||depth===1&&r.guardian.variant.id!==0)return
  if(bestiary)r.testing={pace:1,unlimited:false}
  r.talent.style=style
  r.leave=()=>{if(depth===1)assert(c.advance());else c.tally()}
  for(const [j,id] of path.entries()){
   if(id!==r.room.id)return
   const dest=path[j+1]
   if(dest&&r.room.type==='treasure'&&r.room.doors.length===1)return
   let events=[]
   const waypoints=[]
   if(r.space.puzzle){
    const c=[480,296],start=game.snapshot().p
    const pads=r.traps.tiles.filter(t=>t.kind==='plate').slice(0,r.traps.required)
    const island=pad=>[pad.x<480?300:660,pad.y<296?244:348]
    if(start.x<200||start.x>760)waypoints.push(island(r.traps.tiles.find(t=>t.kind==='plate'&&(t.x<480)===(start.x<480))))
    for(const pad of pads)waypoints.push(c,island(pad),[pad.x,pad.y],island(pad))
   }
   const keys=(x,y,aim=false)=>{
    events.push([x,y,aim])
    for(const [k,on] of [['a',x<0],['d',x>0],['w',y<0],['s',y>0]])game.key(aim?({a:'arrowleft',d:'arrowright',w:'arrowup',s:'arrowdown'})[k]:k,on)
   }
   for(let t=0;t<4200;t++){
    const {p,actors,health}=game.snapshot()
    if(health.dead)return
    if(health.hp<=2.5&&t%40===0){events.push('drink');game.action('drink')}
    if(!r.room.cleared){
     if(r.traps.puzzle){
      let [x,y]=waypoints[0]
      if(Math.hypot(x-p.x,y-p.y)<5){
       if(r.traps.clock>5){keys(0,0);tape[depth-1].push(events);events=[];r.step();ticks++;continue}
       waypoints.shift();[x,y]=waypoints[0]
      }
      keys(Math.abs(x-p.x)<1?0:x-p.x,Math.abs(y-p.y)<1?0:y-p.y)
     }
     const dist=a=>Math.hypot(a.x-p.x,a.y-p.y)
     const a=actors.filter(a=>a.hp>0).sort((a,b)=>dist(a)-dist(b))[0]
     if(!dest&&actors[0].hp>0){
      const s=r.guardian.s,arrows=game.snapshot().arrows
      const choices=[]
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
       const scale=105/(Math.hypot(dx,dy)||1)
       let risk=0,aim
       for(const dt of [.15,.34,.58]){
        const x=Math.min(880,Math.max(80,p.x+dx*scale*dt)),y=Math.min(475,Math.max(115,p.y+dy*scale*dt))
        const dist=(a,b)=>Math.hypot(x-a,y-b)
        const d=dist(s.x,s.y)
        risk+=Math.abs(d-219)*.24+Math.max(0,164-d)*2
        if(s.attack==='roots'&&s.state==='windup'){
         for(const q of s.targets)risk+=Math.max(0,84-dist(q.x,q.y))*5
        }
        if(s.attack==='charge'&&['windup','active'].includes(s.state)){
         for(let j=40;j<=220;j+=40)risk+=Math.max(0,63-dist(s.x+j*Math.cos(s.aim),s.y+j*Math.sin(s.aim)))*3
        }
        for(const a of arrows)risk+=Math.max(0,38-dist(a.x+a.speed*dt*Math.cos(a.a),a.y+a.speed*dt*Math.sin(a.a)))*12
        for(const a of actors.slice(1))if(a.hp>0)risk+=Math.max(0,85-dist(a.x,a.y))*4
        const a=actors.filter(a=>a.hp>0).sort((a,b)=>dist(a.x,a.y)-dist(b.x,b.y))[0]
        const angle=Math.atan2(a.y-y+8,a.x-x)
        aim=Math.round(angle*4/Math.PI)*Math.PI/4
        risk+=Math.abs(Math.sin(angle-aim))*Math.hypot(a.x-x,a.y-y)*.6
       }
       choices.push({risk,dx,dy,aim})
      }
      const {dx,dy,aim}=choices.sort((a,b)=>a.risk-b.risk)[0]
      keys(dx,dy);keys(Math.round(Math.cos(aim)),Math.round(Math.sin(aim)),true)
     }else
     if(a){
      const x=a.x-p.x,y=a.y-p.y+5,d=Math.hypot(x,y),dir=Math.round(Math.atan2(y,x)*4/Math.PI)*Math.PI/4
      const u=Math.round(Math.cos(dir)),v=Math.round(Math.sin(dir))
      keys(u,v,true)
      const off=v*x-u*y
      let dx=0,dy=0
      if(d<145){dx=-u;dy=-v}
      else if(d>269){dx=u;dy=v}
      if(Math.abs(off)>10){dx+=v*Math.sign(off);dy-=u*Math.sign(off)}
      if(p.x<105&&dx<0||p.x>855&&dx>0){dx=0;dy=p.y>285?-1:1}
      if(p.y<145&&dy<0||p.y>445&&dy>0){dy=0;dx=p.x>480?-1:1}
      keys(dx,dy)
     }
    }else{
     keys(0,0,true)
     const port=r.space.ports.find(q=>q.to===dest)
     if(!port&&dest)return
     if(port&&port.state!=='open')return
     const x=port?port.axis==='x'?port.plane:port.center:650,y=port?port.axis==='y'?port.plane:port.center:270
     if(!dest&&Math.hypot(x-p.x,y-p.y)<35&&game.canTravel()){
      game.clearInput();r.use();r.use();break
     }
     keys(port?.axis==='x'||Math.abs(x-p.x)>1?x-p.x:0,port?.axis==='y'||Math.abs(y-p.y)>1?y-p.y:0)
    }
    tape[depth-1].push(events);events=[];r.step();ticks++
    if(r.room.id!==id)break
   }
   log.push([depth,id,game.snapshot().health.hp,ticks])
  }
  if(!r.guardian.s.defeated||c.victories.length!==depth)return
 }
 return {seed,style,log,bosses:c.victories,ticks,tape}
}
if(import.meta.main){
 const {tape,...summary}=drive()
 assert.equal(summary.bosses.length,2)
 console.log(summary)
}
