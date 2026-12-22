import {applyStyle} from '../src/loadouts.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {create} from '../.generated/combat.js'
import {Campaign} from '../src/campaign.ts'
import {gameHeroes} from '../src/c09/game.js'
import {fresh} from '../src/guild.ts'
import {resolution} from '../src/graphics.ts'
import {boundary} from '../src/casemates/cliffs.ts'
import {inPit} from '../src/casemates/navigation.ts'
import {templates} from '../src/casemates/templates.ts'

function visit(seed,mode){
 const g=create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 const r=new Campaign(g,seed,'prison').current
 r.inspect(mode)
 return r
}
test('RENDER-001 · exact frame aspect, DPR and memory caps',()=>{
 for(const mode of ['auto','economy','fine','ultra'])for(const width of [320,960,1111,1600,3840])for(const dpr of [.9,1,1.25,2,4]){
  const o=resolution(width,dpr,mode)
  assert.equal(o.width*9,o.height*16)
  assert(o.width>=960&&o.width<={auto:1920,economy:960,fine:2400,ultra:2880}[mode])
  assert(Math.abs(o.width/960-o.scale)<1e-10)
 }
 assert.equal(resolution(1200,1,'auto').width,1200)
 assert.equal(resolution(960,2,'auto').width,1920)
})
test('ROOM-GEN-002 · one outline for overlapping or adjacent pits, hole preserved',()=>{
 const line=[0,20,60].map(x=>({x,y:0,w:40,h:40}))
 assert.equal(boundary(line).length,4)
 const ring=[{x:0,y:0,w:100,h:20},{x:0,y:80,w:100,h:20},{x:0,y:0,w:20,h:100},{x:80,y:0,w:20,h:100}]
 assert.equal(boundary(ring).reduce((s,e)=>s+e.n,0),640)
 assert.equal(inPit({x:50,y:50},ring),false)
})
const seeds={trench:0,watch:0,sluice:0,gallery:1,narrows:2,bastion:6,reliquary:10,fork:13,switchback:27,channels:83}
for(const name in templates)test('ROOM-GEN-002 · '+name+' · walkable component, spawns and exit after last kill',()=>{
 const r=visit(seeds[name],'plan-'+name),g=r.space,{architecture:a,tiles,blocks}=g.plan
 const {nav,pits}=a
 assert.equal(a.name,name)
 assert(nav.valid(g))
 for(let i=0;i<nav.mask.length;i++)if(nav.mask[i]===2){
  const q=nav.point(i)
  assert(!inPit(q,pits,15))
  for(const b of blocks)assert(Math.hypot(q.x-b.x,q.y-b.y)>b.radius+15)
  for(const b of tiles)assert(Math.hypot(q.x-b.x,q.y-b.y)>43)
 }
 const actors=r.game.snapshot().actors
 assert(actors.length>0&&actors.every(w=>nav.reached(w)))
 if(a.island){
  assert(!nav.reached(a.island))
  Object.assign(actors[0],a.island)
  r.step()
  assert(nav.reached(actors[0]))
 }
 // Exercise the real death and gate logic with controlled explosive damage.
 for(let i=0;i<720&&!r.room.cleared;i++){
  for(const w of r.game.snapshot().actors)if(w.hp>0)r.game.blast(w.x,w.y)
  r.step()
 }
 assert(r.room.cleared)
 assert(r.space.ports.some(p=>p.state==='open'))
})
test('ROOM-GEN-002 · fall returns to mainland and only flight unlocks the island chest',()=>{
 const r=visit(10,'explore'),g=r.game,{island,nav}=r.space.plan.architecture
 const {p,health}=g.snapshot(),hp=health.hp
 const box=r.drops.list(r.space.id).find(d=>d.id==='island')
 const key=island.x>p.x?'d':'a'
 g.key(key,true)
 for(let i=0;i<140&&g.snapshot().health.hp===hp;i++)r.step()
 g.key(key,false)
 assert.equal(g.snapshot().health.hp,hp-.5)
 assert(nav.reached(p))
 const models=gameHeroes({},{s:{...fresh(),fit:'human',model:16}},{},g)
 g.setDoll(models.dungeon(g))
 models.flight(island)
 for(let i=0;i<30;i++)r.step()
 assert(p.clearLow)
 g.key(key,true)
 for(let i=0;i<150&&Math.abs(island.x-p.x)>4;i++)r.step()
 g.key(key,false)
 assert(Math.hypot(p.x-island.x,p.y-island.y)<54)
 models.flight(island)
 for(let i=0;i<36;i++)r.step()
 r.use();assert(!box.opening)
 models.flight(island)
 for(let i=0;i<30;i++)r.step()
 r.use()
 for(let i=0;i<28;i++)r.step()
 assert(box.opened)
 r.enter(r.map.rooms[84]);r.step()
 assert(!p.clearLow)
})

// Fight in an ordinary generated room using movement, eight-way aim and a flask.
// Periodically close the distance via a safe node to break cover stalemates.
for(const name in templates)test('ROOM-GEN-002 · rogue vs '+name+' · inputs only',()=>{
 const r=visit(seeds[name],'plan-'+name),g=r.game,{nav}=r.space.plan.architecture
 applyStyle(g,0,'human')
 const keys=(x,y,aim=false)=>{
  for(const [k,on] of [['a',x<0],['d',x>0],['w',y<0],['s',y>0]])g.key(aim?({a:'arrowleft',d:'arrowright',w:'arrowup',s:'arrowdown'})[k]:k,on)
 }
 let t=0
 for(;t<5400&&!r.room.cleared;t++){
  const {p,actors,health}=g.snapshot()
  if(health.dead)break
  if(health.hp<=2.5&&t%40===0)g.action('drink')
  const dist=a=>Math.hypot(a.x-p.x,a.y-p.y)
  const a=actors.filter(a=>a.hp>0).sort((a,b)=>dist(a)-dist(b))[0]
  if(a){
   const x=a.x-p.x,y=a.y-p.y+5,d=Math.hypot(x,y),dir=Math.round(Math.atan2(y,x)*4/Math.PI)*Math.PI/4
   const u=Math.round(Math.cos(dir)),v=Math.round(Math.sin(dir))
   keys(u,v,true)
   const off=v*x-u*y
   let dx=0,dy=0
   if(d<145){dx=-u;dy=-v}
   if(Math.abs(off)>10){dx+=v*Math.sign(off);dy-=u*Math.sign(off)}
   if(d>230||t%400>220){
    const q=nav.waypoint(p,a)
    dx=Math.abs(q.x-p.x)>3?q.x-p.x:0;dy=Math.abs(q.y-p.y)>3?q.y-p.y:0
   }
   if(!nav.reached({x:p.x+Math.sign(dx)*8,y:p.y+Math.sign(dy)*8})){
    if(nav.reached({x:p.x+Math.sign(dx)*8,y:p.y}))dy=0
    else if(nav.reached({x:p.x,y:p.y+Math.sign(dy)*8}))dx=0
    else dx=dy=0
   }
   keys(dx,dy)
  }else keys(0,0)
  r.step()
 }
 assert(r.room.cleared&&!g.snapshot().health.dead)
 assert(r.space.ports.some(p=>p.state==='open'))
 assert(!r.drops.list(r.space.id).some(d=>d.id==='island'&&d.opened))
})
