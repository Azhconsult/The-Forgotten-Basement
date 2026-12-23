// Fixed first-floor itineraries. Real input, normal drops and door crossings.
// Report a stalled controller separately from death or a long boss fight.
import {createCanvas} from '@napi-rs/canvas'
import {create} from '../.generated/combat.js'
import {Campaign} from '../src/campaign.ts'
import {applyStyle} from '../src/loadouts.ts'
import {decide} from './campaign-balance.mjs'
import {arrivalAt} from '../src/dungeon-footprints.js'
import {centerOf} from '../src/casemates/theme.ts'

function run(seed,region){
 const g=create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 const r=new Campaign(g,seed,region).current
 applyStyle(g,7,'human');r.talent.style=7
 const record={seed,region,boss:r.guardian.variant.name,rooms:[],purchases:0}
 const hp=()=>g.snapshot().health.hp
 const keys=(x,y,aim=false)=>{
  for(const [k,on] of [['a',x<0],['d',x>0],['w',y<0],['s',y>0]])g.key(aim?({a:'arrowleft',d:'arrowright',w:'arrowup',s:'arrowdown'})[k]:k,on)
 }
 let ticks=0
 function step(){
  if(hp()<=2.5&&ticks%40===0)g.action('drink')
  r.step();ticks++
  if(g.snapshot().health.dead)throw Error('death')
 }
 function walk(x,y,tolerance=9,cross=false){
  const id=r.room.id
  g.clearInput()
  for(let t=0;t<1200;t++){
   const {p}=g.snapshot()
   if(r.room.id!==id||(!cross&&Math.hypot(p.x-x,p.y-y)<tolerance)){g.clearInput();return}
   const nav=r.space.plan?.architecture?.nav
   const dest=nav&&!cross&&Math.hypot(p.x-x,p.y-y)>32?nav.waypoint(p,{x,y}):{x,y}
   keys((cross||Math.abs(dest.x-p.x)>2)?dest.x-p.x:0,(cross||Math.abs(dest.y-p.y)>2)?dest.y-p.y:0)
   step()
  }
  throw Error('walk timeout '+x+','+y)
 }
 function fight(){
  if(r.traps.puzzle){
   const {p}=g.snapshot(),pads=r.traps.tiles.filter(t=>t.kind==='plate')
   function safe(x,y){
    walk(x,y,5)
    while(r.traps.clock>5&&!r.room.cleared)step()
   }
   const island=q=>[q.x<480?300:660,q.y<296?244:348]
   if(p.x>760)safe(...island(pads.find(q=>q.x>480)))
   for(const pad of pads){
    safe(480,296);safe(...island(pad));walk(pad.x,pad.y,6)
    if(!r.room.cleared)safe(...island(pad))
   }
  }
  for(let t=0;!r.room.cleared&&t<5400;t++){
   const {actors,p}=g.snapshot(),nav=r.space.plan?.architecture?.nav
   const dist=a=>Math.hypot(a.x-p.x,a.y-p.y)
   const a=actors.filter(a=>a.hp>0).sort((a,b)=>dist(a)-dist(b))[0]
   if(a){
    const x=a.x-p.x,y=a.y-p.y+5,d=Math.hypot(x,y),dir=Math.round(Math.atan2(y,x)*4/Math.PI)*Math.PI/4
    const u=Math.round(Math.cos(dir)),v=Math.round(Math.sin(dir))
    keys(u,v,true)
    const off=v*x-u*y
    let dx=d<145?-u:0,dy=d<145?-v:0
    if(Math.abs(off)>10){dx+=v*Math.sign(off);dy-=u*Math.sign(off)}
    if(d>230||t%400>220){
     const q=nav?nav.waypoint(p,a):a
     dx=Math.abs(q.x-p.x)>3?q.x-p.x:0;dy=Math.abs(q.y-p.y)>3?q.y-p.y:0
    }
    if(nav&&!nav.reached({x:p.x+Math.sign(dx)*8,y:p.y+Math.sign(dy)*8}))dx=dy=0
    keys(dx,dy)
   }
   step()
  }
  if(!r.room.cleared)throw Error('room timeout')
  g.clearInput()
 }
 try{
  const path=seed===4?[85,72,59,58]:[85,84,83,82,...(region==='prison'?[81]:[]),80]
  for(const to of path){
   record.rooms.push(r.space.id)
   if(!r.room.cleared)fight()
   if(r.room.type==='fight'){
    const c=centerOf(r.space)
    walk(c.x,c.y)
    const box=r.drops.list(r.space.id).find(d=>d.id==='clear'&&d.kind==='chest')
    if(box&&r.drops.keys){
     r.use()
     for(let i=0;i<48;i++)step()
     for(const q of [...r.drops.list(r.space.id)])if(q.id.startsWith('clear/'))walk(q.x,q.y)
    }
   }
   const stock=r.special.stock.get(r.room.id)??[]
   const offer=stock.find(o=>!o.sold&&o.price<=r.drops.coins)
   if(offer){
    walk(offer.x,offer.y)
    if(offer.sold&&offer.price)record.purchases++
   }
   const port=r.space.ports.find(q=>q.to===to)
   if(!port||port.state!=='open')throw Error('no open port '+to)
   const q=arrivalAt(r.space,port)
   walk(q.x,q.y)
   walk(port.axis==='x'?port.plane:port.center,port.axis==='y'?port.plane:port.center,0,true)
  }
  if(r.room.type!=='boss')throw Error('missed boss')
  record.rooms.push(r.room.id)
  Object.assign(record,{entryHP:hp(),items:[...g.inventory().owned],keys:r.drops.keys,bombs:r.drops.bombs,coins:r.drops.coins,entryTicks:ticks})
  while(!r.guardian.s.defeated&&ticks-record.entryTicks<10800){
   if((ticks-record.entryTicks)%8===0)decide(g,r)
   step()
  }
  record.result=r.guardian.s.defeated?'win':'boss timeout'
 }catch(e){
  if(!/^(death|walk timeout|room timeout|no open port|missed boss)/.test(e.message))throw e
  record.result=e.message
  record.at=[r.room.id,Math.round(g.snapshot().p.x),Math.round(g.snapshot().p.y)]
 }
 if(record.entryTicks)Object.assign(record,{bossTicks:ticks-record.entryTicks,bossHP:+r.guardian.s.hp.toFixed(2)})
 return {...record,hp:hp(),ticks}
}
for(const region of ['prison','garden'])for(const seed of [4,111])console.log(JSON.stringify(run(seed,region)))
