import {bindShell} from './burning-shell.js'
import {bindMorel} from './morel-combat.js'
import {panel,RunHud} from './hud091.ts'
import {FloorTalent} from './loadouts.ts'
import {FloorTraps} from './traps.ts'
import {Guardian} from './guardian.js'
import {Special} from './special.ts'
import {Debris} from './breakables.ts'
import {Bombs,inBlast} from './bombs.ts'
import {Drops,stream,drawDrops,drawDrop,lock,icon} from './drops.ts'
import {projectFloor} from './dungeon-walk.js'
import {inPit} from './casemates/navigation.ts'
import {arrange} from './casemates/layouts.ts'
import {themeFor,centerOf} from './casemates/theme.ts'
import {framing,viewOptions} from './view.ts'
import {dungeon,passages,type DungeonRoom as Room,type DungeonMap as MapData} from './dungeon-core.ts'
import type {Combat,Arrival,DungeonGeometry,EncounterFormation,Snapshot} from './core'
import {buildFootprints,ensureFootprint,footprintOf,geometryFor,arrivalAt,portId} from './dungeon-footprints.js'
import {buildObstacles} from './dungeon-obstacles.js'
import {encounterFor} from './dungeon-encounters.js'
import {copyRun,type RunState} from './profile.ts'
const marks:Record<string,string[]>={
 boss:['01110','11111','10101','01110','01010'],
 shop:['01111','10100','01110','00101','11110'],
 treasure:['01110','10001','11111','10101','11111'],
 trial:['10001','01010','00100','01010','10001'],
 altar:['00100','01110','11011','01110','00100'],
 SECRET:['01110','10001','00110','00000','00100'],
 SUPER_SECRET:['10101','01110','11111','01110','10101'],
 ULTRA_SECRET:['10001','10101','11111','01110','00100']
}
const fights=['pack','trail','ambush'] as const
const labels:Record<string,string>={start:'Вход',fight:'Бой',trial:'Испытание',boss:'Врата босса',shop:'Лавка',treasure:'Сокровищница',red:'Алый ход',ULTRA_SECRET:'Алый алтарь',SECRET:'Тайник',SUPER_SECRET:'Дальний тайник',curse:'Проклятие',pact:'Сделка',altar:'Алтарь',choice:'Выбор',exchange:'Обмен'}
export type DoorState='wall'|'open'|'shut'
export const exits=[[-13,480,115],[1,880,285],[13,480,475],[-1,80,285]] as const
export class Expedition{
 hud=new RunHud()
 map:MapData
 layout:ReturnType<typeof buildFootprints>
 room:Room
 space!:DungeonGeometry
 game:Combat
 seed:number
 talent=new FloorTalent()
 traps=new FloorTraps()
 hazardRooms=new Set<number>()
 debris=new Debris()
 bombs=new Bombs()
 plant(){
  const {p,health}=this.game.snapshot(),g=this.space
  if(this.fall||health.dead||this.ended||!this.game.canTravel())return false
  return this.bombs.place(p,this.game.aimDir(),q=>(!g.zones||projectFloor(q,g)===q)&&q.x>=80&&q.x<=g.width-80&&q.y>=115&&q.y<=g.height-65,()=>this.drops.bombs>0&&!!this.drops.bombs--)
 }
 private explode(q:{x:number,y:number}){
  this.game.blast(q.x,q.y)
  this.debris.blast(this.space,this.drops,q);this.game.pruneBlocks()
  for(const e of this.space.segments){
   if(e.state!=='wall'||!this.map.main.includes(e.cell))continue
   const [d]=exits[e.side]
   const port={x:e.ox+[480,920,480,40][e.side],y:e.oy+[40,285,500,285][e.side]}
   if(inBlast(q,port)&&this.reveal(e.cell,d,'secret',true))this.breaches.push({...port,age:0})
  }
 }
 special=new Special()
 drops=new Drops()
 clears=0
 ended=false
 art?:import('./casemates/art').CasematesArt
 private prepared=new WeakSet<DungeonGeometry['ports'][number]>()
 // Build the next backdrop only when approaching its open doorway. Generating
 // all neighbours in idle slots can stall the first steps in an unrelated room.
 private warmDoors(){
  const g=this.space,art=this.art
  if(!art?.ready||!g.theme||!this.room.cleared||typeof requestIdleCallback==='undefined')return
  const p=this.game.snapshot().p
  for(const port of g.ports){
   if(port.state!=='open'||this.prepared.has(port))continue
   if(Math.hypot(p[port.axis]-port.inner,p[port.cross]-port.center)>175)continue
   this.prepared.add(port)
   requestIdleCallback(()=>{
    if(this.space!==g||port.state!=='open')return
    const here=this.game.snapshot().p
    if(Math.hypot(here[port.axis]-port.inner,here[port.cross]-port.center)>195){
     this.prepared.delete(port)
     return
    }
    const dest=port.to,shape=footprintOf(this.layout,dest)
    const battle=shape.members.some((id:number)=>{
     const r=this.map.rooms[id]
     return (r.type==='fight'||r.type==='boss')&&!r.cleared
    })
    const target=geometryFor(this.layout,this.map,dest,(a:number,b:number)=>!battle&&this.lockId(a,b)===undefined)
    const neighbor=Object.assign(target,this.route,{theme:g.theme,hazard:this.hazardRooms.has(shape.id)}) as DungeonGeometry
    neighbor.plan=arrange(neighbor)
    art.background(neighbor,true)
   },{timeout:220})
  }
 }
 // Test switches are scoped to one preview campaign and never written to the profile.
 private swarmRoom?:number
 testing?:{pace:number,unlimited:boolean}
 private safeGround={x:480,y:285}
 private fall?:{x:number,y:number,ticks:number}
 private updatePit(from:{x:number,y:number}){
  const g=this.space,{p,health}=this.game.snapshot()
  if(health.dead)return
  const arch=g.plan?.architecture
  if(p.clearLow&&!this.fall)return
  let edge
  if(arch&&!this.fall){
   // Test the swept foot point as well as the endpoint to catch boosted dashes.
   const n=Math.max(1,Math.ceil(Math.hypot(p.x-from.x,p.y-from.y)/6))
   for(let i=1;i<=n;i++){
    const q={x:from.x+(p.x-from.x)*i/n,y:from.y+(p.y-from.y)*i/n}
    if(inPit(q,arch.pits)){edge=q;break}
   }
   if(!edge&&!inPit(p,arch.pits,30)&&projectFloor(p,g)===p&&arch.nav.near(p)>=0)this.safeGround={x:p.x,y:p.y}
   if(!edge)return
  }
  const pit=edge??this.debris.blocks(g).find(b=>b.art==='pit'&&Math.hypot((p.x-b.x)*.91,p.y-b.y)<46)
  if(!this.fall){
   if(!pit){
    if(g.zones&&projectFloor(p,g)===p)this.safeGround={x:p.x,y:p.y}
    return
   }
   if(!edge&&Math.hypot((p.x-pit.x)*.91,p.y-pit.y)>21)return
   this.fall={x:pit.x,y:pit.y,ticks:20}
   this.game.clearInput()
  }
  const f=this.fall
  p.x=f.x;p.y=f.y;g.fallTicks=--f.ticks
  if(f.ticks===0){
   Object.assign(p,this.safeGround)
   this.game.guardHit(.5,p.x-f.x,p.y-f.y)
   this.fall=undefined
  }
 }
 private travelLock=0
 private animTime=0
 private breaches:{x:number,y:number,age:number}[]=[]
 private distances=new Map<number,number>()
 route?:{region:'prison'|'garden',depth:number}
 constructor(game:Combat,seed:number,singleCell=false,health?:Snapshot['health'],route?:{region:'prison'|'garden',depth:number}){
  this.route=route;if(route)this.guardian.configure(route,seed,true)
  this.game=game;this.seed=seed>>>0
  this.map=dungeon(this.seed,1,0)
  // Decide before secret breaches can add new links. Never gate a through route.
  if(route)this.pedestal=Object.values(this.map.rooms).find(r=>r.type==='treasure'&&r.doors.length>1)?.id
  this.layout=buildFootprints(this.map,this.seed,{singleCell,composite:!!themeFor(route)})
  this.room=this.map.rooms[84]
  if(route){
   const rooms=Object.values(this.layout.rooms).filter(q=>this.map.rooms[q.anchor].type==='fight')
   rooms.sort((a,b)=>Number(!!(b as DungeonGeometry).puzzle)-Number(!!(a as DungeonGeometry).puzzle)||this.map.rooms[a.anchor].seed-this.map.rooms[b.anchor].seed)
   const candidates=rooms.filter(q=>!(q as DungeonGeometry).puzzle)
   if(route.region==='prison'&&route.depth===1&&candidates.length>1)
    this.swarmRoom=candidates[(this.seed>>>4)%candidates.length].id
   for(const q of rooms.slice(0,themeFor(route)?.dangerRooms??(1+Math.floor(route.depth/3))))this.hazardRooms.add(q.id)
  }
  this.distances.set(this.layout.cellOwner[84],0)
  for(const [id,d] of this.distances){
   const g=geometryFor(this.layout,this.map,this.layout.rooms[id].anchor) as DungeonGeometry
   for(const port of g.ports){const to=this.layout.cellOwner[port.to];if(!this.distances.has(to))this.distances.set(to,d+1)}
  }
  if(!route||route.depth===1)game.newRun(this.seed,health)
  if(route&&route.depth===1)game.settings.rate=3.15
  if(route&&route.depth>1)game.nextFloor(this.seed)
  this.enter(this.room)
  this.hud.prime(game)
 }
 largeMap=false
 diagnostic=false
 guardian=new Guardian()
 cashOut=()=>0
 exitEarly=()=>{}
 leave=()=>{}
 trial=0
 waitWave=0
 confirming=false
 private wave(n:number){
  const g=this.space,{x,y,dir}=this.game.snapshot().p,bs=this.debris.blocks(g)
  const avoid=[...bs.filter(b=>b.state!=='destroyed'),{x,y,radius:145}]
  const formation=encounterFor({...g,seed:g.seed^n},1,avoid,n===1?4:6,this.testing?'mixed':'').formation as EncounterFormation
  if(n===1&&g.theme)this.traps.reset(g,bs,true)
  this.trial=n
  this.room.cleared=false;this.refreshGeometry()
  this.game.enter('pack',0,false,{x,y,dir},false,this.space,formation)
  this.game.bindBlocks(bs,b=>this.debris.strike(this.space,this.drops,b))
 }
 // Isolated offline review using the ordinary generator, renderer and encounter pipeline.
 startPrisonReview(index:number){
  const m=this.map
  if(index===6)return this.startGuardianDemo()
  if(index===5){this.reveal(84,13,'secret',true);this.enter(m.rooms[m.secret],{x:480,y:165,dir:0});return}
  if(index===2){this.enter(m.rooms[98],{x:104,y:285,dir:6});return}
  if(index===3||index===4){
   const room=Object.values(m.rooms).find(r=>r.type===(index===3?'treasure':'shop'))!
   this.unlocked.add(room.id);this.enter(room,{x:480,y:380,dir:4})
  }
 }
 lastChamber=false
 inspect(kind:string){
  const explore=kind==='explore'
  if(explore)kind='plan-reliquary'
  this.diagnostic=true
  this.drops.bombs=12;this.drops.keys=10;this.drops.receive('inspection',75)
  const m=this.map
  if(kind.startsWith('gate')){
   const dest=m.rooms[m.boss],from=dest.doors[0],shape=footprintOf(this.layout,from)
   // Inspect only the post-clear state in the isolated review route.
   for(const id of shape.members)m.rooms[id].cleared=true
   this.unlocked.add(shape.anchor)
   this.enter(m.rooms[from])
   const gate=this.space.ports.find(q=>q.to===dest.id)!
   Object.assign(this.game.snapshot().p,{[gate.axis]:gate.inner-gate.sign*90,[gate.cross]:gate.center,dir:(gate.side*2+4)%8})
   return
  }
  const shape=Object.values(this.layout.rooms).find(s=>{
   const type=m.rooms[s.anchor].type
   if(kind.startsWith('plan-')&&type==='fight'){
    return arrange({...geometryFor(this.layout,m,s.anchor),...this.route,hazard:this.hazardRooms.has(s.id)} as DungeonGeometry).architecture?.name===kind.slice(5)
   }
   if(kind.startsWith('prop-')&&type==='fight'){
    const plan=arrange({...geometryFor(this.layout,m,s.anchor),hazard:this.hazardRooms.has(s.id)} as DungeonGeometry)
    return plan.blocks.some(b=>b.art===kind.slice(5))||plan.tiles.some(t=>t.kind===kind.slice(5))
   }
   if(kind==='hazard')return !!(s as DungeonGeometry).puzzle
   if(kind==='fight'||kind.startsWith('cen')||kind.startsWith('pack-'))return type==='fight'&&s.cells.length===1&&!(s as DungeonGeometry).puzzle
   if(kind==='long'||kind==='double'||kind==='bend'||kind==='quad')return (s as Partial<DungeonGeometry>).form===kind
   return type===kind
  })
  if(!shape)throw Error('Missing inspection room '+kind)
  if(kind==='SECRET'||kind==='SUPER_SECRET'){
   const from=m.near(shape.anchor).find(i=>m.main.includes(i))!
   this.reveal(from,shape.anchor-from,'secret',true)
  }
  if(kind==='treasure')this.unlocked.add(shape.anchor)
  if(explore)for(const id of shape.members)m.rooms[id].cleared=true
  this.enter(m.rooms[shape.anchor],undefined,false,kind)
 }
 private inspectionPoint(kind:string){
  const g=this.space,plan=g.plan
  if(plan?.architecture)return centerOf(g)
  if(g.puzzle)return {x:480,y:296}
  if(kind==='boss')return {x:110,y:285}
  if(['trial','treasure','shop'].includes(kind))return {x:480,y:385}
  const obj=plan?.blocks.find(b=>b.art===kind.slice(5))??plan?.tiles.find(t=>t.kind===kind.slice(5))
  const z=g.zones?.find(q=>obj&&obj.x>=q.left&&obj.x<=q.right&&obj.y>=q.top&&obj.y<=q.bottom)??g.zones?.[0]
  return {x:(z?.x??0)+480,y:(z?.y??0)+285}
 }
 startGuardianDemo(){this.enter(this.map.rooms[this.map.boss],{x:110,y:285,dir:6})}
 private enter(r:Room,arrival?:Arrival,keepWalking=false,inspection?:string){
  const m=this.map,g=this.game,shape=footprintOf(this.layout,r.id)
  this.confirming=false
  this.bombs.active.length=0;this.breaches.length=0
  this.room=m.rooms[shape.anchor]
  const arena=this.room.type==='boss'&&!this.layout.legacyFixture
  const battle=arena?!this.guardian.s.defeated:shape.members.some((id:number)=>!m.rooms[id].cleared&&(m.rooms[id].type==='fight'||this.layout.legacyFixture&&m.rooms[id].type==='trial'))
  for(const id of shape.members){
   const cell=m.rooms[id]
   cell.discovered=cell.visited=true;cell.cleared=!battle
   if(cell.type==='red'&&m.near(id).includes(m.ultra))m.link(cell,m.rooms[m.ultra])
   for(const to of cell.doors)m.rooms[to].discovered=true
  }
  this.ended=this.layout.legacyFixture&&this.room.type==='boss'
  this.refreshGeometry()
  const main=this.room
  g.guardArt(arena?this.guardian.art.bind(this.guardian):undefined)
  const spawn=inspection?this.inspectionPoint(inspection):undefined
  let formation:EncounterFormation|undefined
  if(battle&&!this.space.puzzle&&!this.space.legacyFixture){
   if(arena)formation=[['keeper',480,295]]
   else{
    // F8 starts inside the room. Reserve that point only for placement,
    // leaving the actual collision map and regular campaign untouched.
    const blocks=buildObstacles(this.space)
    const avoid=spawn?[...blocks,{...spawn,radius:66}]:blocks
    const mode=inspection?.startsWith('cen')||inspection?.startsWith('pack-')?inspection:
     this.space.id===this.swarmRoom?'pack-swarm':'mixed'
    formation=encounterFor(this.space,this.distances.get(this.space.id)??1,avoid,undefined,this.testing?mode:'').formation as EncounterFormation
   }
  }
  g.enter(battle&&!this.space.puzzle?fights[main.seed%3]:'quiet',Math.floor(main.seed/3)%3,main.type==='treasure'&&!main.rewardClaimed,arrival,keepWalking,this.space,formation)
  if(arena&&battle&&this.talent.consume(7))g.action('shield')
  if(arena&&battle&&this.guardian.shell)bindShell(this.guardian,g.snapshot().actors[0])
  else if(arena&&battle&&this.guardian.morel)bindMorel(this.guardian,g.snapshot().actors[0])
  else if(arena&&battle)Object.assign(g.snapshot().actors[0],{hp:this.guardian.s.maxHp,maxHP:this.guardian.s.maxHp,keeperHurtbox:!!this.guardian.keeper})
  if(!this.space.legacyFixture)g.bindBlocks(this.debris.blocks(this.space),b=>this.debris.strike(this.space,this.drops,b))
  this.traps.reset(this.space,this.debris.blocks(this.space),battle&&(this.hazardRooms.has(this.space.id)||!!this.space.plan?.tiles.length))
  if(this.space.puzzle&&!battle){
   this.traps.reset(this.space,[],true);this.traps.disabled=true
  }
  this.fall=undefined
  const {p}=g.snapshot()
  if(spawn)Object.assign(p,spawn)
  const island=this.space.plan?.architecture?.island
  if(island&&!this.drops.list(this.space.id).some(d=>d.id==='island')){
   this.drops.add(this.space.id,'island','chest',1,this.space.seed^0x15a1,island).locked=false
  }
  this.safeGround={x:p.x,y:p.y}
  this.drops.message=""
  if(!this.space.legacyFixture)this.special.enter(main,this.drops,g)
  this.travelLock=arrival?(this.space.theme?4:15):0
 }
 private pedestal?:number
 private get sealed(){return this.pedestal===this.room.id&&!this.room.rewardClaimed}
 unlocked=new Set<number>()
 private lockId(from:number,to:number){
  if(this.layout.legacyFixture)return
  for(const id of [from,to])if(id!==this.pedestal&&this.map.rooms[id]?.type==='treasure'&&!this.unlocked.has(id))return id
 }
 private unlock(){
  if(!this.room.cleared||!this.game.canTravel())return false
  const p=this.game.snapshot().p
  for(const port of this.space.ports){
   const id=this.lockId(port.from,port.to)
   if(id===undefined||Math.hypot(p[port.axis]-port.inner,p[port.cross]-port.center)>54)continue
   if(!this.talent.consume(0)){
    if(!this.drops.keys)return false
    this.drops.keys--
   }
   this.unlocked.add(id);this.refreshGeometry();return true
  }
  return false
 }
 private portCache=new Map<number,DungeonGeometry>()
 refreshGeometry(){
  this.portCache.clear()
  this.space=geometryFor(this.layout,this.map,this.room.id,(from:number,to:number)=>this.lockId(from,to)===undefined&&!this.ended&&passages({map:this.map,room:this.map.rooms[from]}).canLeave(to))
  if(this.route)Object.assign(this.space,this.route)
  const theme=themeFor(this.route)
  if(theme){
   Object.assign(this.space,{theme:theme.key,hazard:this.hazardRooms.has(this.space.id)})
   this.space.plan=arrange(this.space)
  }
 }
 step=()=>{
  if(this.ended)return
  this.animTime++
  for(let i=this.breaches.length-1;i>=0;i--)if(++this.breaches[i].age>26)this.breaches.splice(i,1)
  if(this.space.gateTicks)this.space.gateTicks--
  this.hud.track(this.game)
  if(this.route&&this.game.snapshot().health.dead){this.game.step();return}
  if(this.confirming){const p=this.game.snapshot().p;if(Math.hypot(p.x-(this.room.type==='boss'?650:480),p.y-270)>60)this.confirming=false}
  if(this.travelLock>0)this.travelLock--
  if(this.space.theme){
   this.space.pace=1.4*(this.testing?.pace??1)
   if(this.testing?.unlimited)this.game.fillMana()
  }
  const start=this.game.snapshot().p,from={x:start.x,y:start.y}
  const travel=this.game.step(this.doorStates(),this.space)
  if(this.space.theme&&(this.space.plan?.architecture||this.space.plan?.blocks.some(b=>b.art==='pit')))this.updatePit(from)
  if(!this.space.legacyFixture)this.debris.tick(this.space)
  if(this.space.theme)for(const b of this.debris.blocks(this.space)){
   if(b.age===12&&b.art==='barrel')this.explode(b)
   if(b.art==='sac'&&b.age!==undefined&&b.age>=8&&b.age<20){
    const p=this.game.snapshot().p
    if(Math.hypot(p.x-b.x,p.y-b.y)<60)this.game.guardHit(.5,p.x-b.x,p.y-b.y)
   }
  }
  this.bombs.tick(q=>this.explode(q))
  if(!this.room.cleared)this.traps.tick(this.game)
  const s=this.game.snapshot()
  if(this.room.type==='boss'&&!this.space.legacyFixture){
   this.guardian.advanceCampaign(this.game)
   if(!this.guardian.s.defeated)return
   if(!this.room.cleared){
    if((this.guardian.morel||this.guardian.shell&&this.guardian.variant?.rank)&&!this.guardian.s.rewardClaimed)
     this.guardian.s.rewardClaimed=this.drops.receive(this.drops.receipt(this.space.id,this.guardian.shell?'shell':'morel'),2)
    const reward=this.drops.add(this.space.id,'guardian','trinket',1,this.room.seed,{x:348,y:270})
    const owned=this.game.inventory().owned
    const pool=this.game.catalog.filter(i=>i.pools.includes('boss')&&!owned.includes(i.id)&&i.id.startsWith('IT-'))
    const roll=stream(this.room.seed^0x7f09)
    const rare=roll(100)<(this.guardian.variant?.rank?35:12)
    const tier=pool.filter(i=>(i.rarity==='rare')===rare)
    const available=tier.length?tier:pool
    if(available.length)reward.item=available[roll(available.length)].id
    else{delete reward.item;reward.kind='coin';reward.n=4}
   }
  }
  if(!this.room.cleared&&(!this.space.puzzle||this.traps.disabled)&&!s.health.dead&&!s.cenBusy&&s.actors.every(a=>a.hp<=0)&&!s.arrows?.some(a=>a.spore)){
   if(this.room.type==='trial'&&!this.space.legacyFixture){
    if(this.trial===1){
     if(!this.waitWave)this.waitWave=90
     else if(!--this.waitWave)this.wave(2)
     return
    }
    this.trial=3
    const box=this.drops.add(this.space.id,'trial','chest',1,this.room.seed,{x:480,y:270})
    box.locked=false
   }
   for(const id of this.space.members)this.map.rooms[id].cleared=true
   if(!this.space.legacyFixture&&this.room.type==='fight'){
    const {id,seed,width,height}=this.space
    this.drops.clear(id,seed,centerOf(this.space),!!this.route&&this.hazardRooms.has(id))
    this.talent.onWin(this.game,this.hazardRooms.has(id),(kind,n)=>{
     if(kind==='bomb')this.drops.bombs+=n
     else this.drops.receive(this.drops.receipt(id,'talent'),n)
    })
   }
   if(!this.space.puzzle)this.traps.tiles=[]
   this.game.complete(this.clears++)
   this.refreshGeometry()
   if(this.space.theme)this.space.gateTicks=16
  }
  if(!s.health.dead)this.drops.tick(this.space.id,this.space)
  if(!this.space.legacyFixture&&!s.health.dead){
   this.drops.collect(this.space.id,this.game)
   if(this.route&&this.game.canTravel()){
    this.special.use(this.room,this.drops,this.game,27)
    if(this.room.type==='treasure'&&Math.hypot(s.p.x-480,s.p.y-270)<30)this.claim()
   }
  }
  if(!this.fall&&travel!==undefined&&!s.health.dead&&this.travelLock===0)this.travelPort(travel,true)
 }
 claim(extract=false){
  if(this.ended||this.game.snapshot().health.dead||this.room.rewardClaimed||this.room.type!=='treasure')return false
  const offer=this.game.inventory().spoils.offer
  if(!offer||!this.game.canTravel()||Math.hypot(this.game.snapshot().p.x-(this.route?480:430),this.game.snapshot().p.y-276)>=61)return false
  const sealed=this.sealed
  if(sealed&&!this.drops.keys&&!(this.talent.style===0&&!this.talent.used))return false
  if(!this.drops.receive(this.drops.receipt(this.space.id,'treasure'),0,offer.id,()=>this.game.collect(extract)))return false
  if(sealed&&!this.talent.consume(0))this.drops.keys--
  this.drops.message=''
  return this.room.rewardClaimed=true
 }
 private travelPort(id:number,keepWalking=false){
  const p=this.space.ports.find(q=>q.id===id)
  if(this.bombs.active.some(b=>b.age<69)||!p||p.state!=='open'||this.ended||!this.game.canTravel())return false
  const destination:DungeonGeometry=geometryFor(this.layout,this.map,p.to)
  const reciprocal=destination.ports.find(q=>q.id===p.otherPort)
  if(!reciprocal)throw Error('Missing reciprocal dungeon port')
  this.enter(this.map.rooms[p.to],arrivalAt(destination,reciprocal) as Arrival,keepWalking)
  return true
 }
 private reveal(from:number,delta:number,kind:'red'|'secret',explosion=false){
  const m=this.map,r=m.rooms[from],id=from+delta
  if(!r||this.ended||!explosion&&(!r.cleared||!this.game.canTravel()))return false
  const rules=passages({map:m,room:r})
  if(kind==='red'&&this.layout.cellOwner[id]===null&&rules.redCell(from,id)){
   m.rooms[id]=m.room(id,'red');ensureFootprint(this.layout,id)
  }else if(kind!=='secret'||!rules.secretWall({d:delta}))return false
  m.link(r,m.rooms[id]);m.rooms[id].discovered=true;this.refreshGeometry();return true
 }
 // Diagnostic navigation retained for the frozen single-cell scenario tests.
 // Gameplay uses the actual physical port identifier instead of a direction alone.
 move(delta:number,kind:'door'|'red'|'secret'='door',keepWalking=false){
  if(kind!=='door')return this.reveal(this.room.id,delta,kind)
  return this.travelPort(portId(this.room.id,this.room.id+delta),keepWalking)
 }
 private redEdges(){
  if(!this.special.red||!this.room.cleared)return []
  const m=this.map
  return this.space.segments.filter(e=>{
   const to=e.cell+exits[e.side][0]
   return e.state==='wall'&&m.via.includes(to)&&this.layout.cellOwner[to]===null&&m.rooms[e.cell]&&passages({map:m,room:m.rooms[e.cell]}).redCell(e.cell,to)
  })
 }
 use(kind:'door'|'red'|'secret'='door'){
  if(this.fall)return
  if(this.room.type==='boss'&&this.guardian.s.defeated&&this.game.canTravel()){
   const p=this.game.snapshot().p
   if(Math.hypot(p.x-650,p.y-270)<60){
    if(this.confirming)this.leave()
    else this.confirming=true
    return
   }
  }
  if(this.room.type==='trial'&&!this.space.legacyFixture&&!this.trial&&this.game.canTravel()){
   const p=this.game.snapshot().p
   if(Math.hypot(p.x-480,p.y-270)<60){
    if(this.confirming||this.drops.keys>0){
     this.confirming=false;this.wave(1)
    }else this.confirming=true
    return
   }
  }
  if(kind==='door')for(const e of this.redEdges()){
   const [d,x,y]=exits[e.side],p=this.game.snapshot().p
   if(Math.hypot(p.x-x-e.ox,p.y-y-e.oy)<=52&&this.reveal(e.cell,d,'red')){this.special.red--;return}
  }
  if(kind==='door'){
   if(this.unlock())return
   if(this.route){
    const box=this.nearbyChest()
    if(box)this.drops.open(box)
    return
   }
   if(this.special.use(this.room,this.drops,this.game))return
   if(!this.drops.collect(this.space.id,this.game,true))this.claim()
   return
  }
  if(!this.room.cleared)return
  const {p}=this.game.snapshot()
  for(const edge of this.space.segments){
   if(edge.state!=='wall'||!this.map.rooms[edge.cell])continue
   const [d,x,y]=exits[edge.side]
   if(Math.hypot(p.x-x-edge.ox,p.y-y-edge.oy)<=48&&this.reveal(edge.cell,d,kind))return
  }
 }
 checkpoint():RunState{
  return copyRun({seed:this.seed,room:this.room.id,clears:this.clears,ended:this.ended,genVersion:2,currentLogical:this.space.id,footprints:Object.values(this.layout.rooms).map(r=>({id:r.id,anchor:r.anchor,cells:r.cells,members:r.members,cols:r.cols,rows:r.rows})),rooms:Object.values(this.map.rooms).map(r=>({id:r.id,type:r.type,seed:r.seed,doors:r.doors,visited:!!r.visited,discovered:!!r.discovered,cleared:!!r.cleared,rewardClaimed:!!r.rewardClaimed}))})
 }
 private nearbyChest(){
  const p=this.game.snapshot().p
  return this.drops.list(this.space.id).find(d=>d.kind==='chest'&&!d.opened&&!d.opening&&
   (d.id!=='island'||!!p.clearLow)&&Math.hypot(d.x-p.x,d.y-p.y)<54)
 }
 caption(){
  if(this.fall)return 'Падение в яму'
  const snap=this.game.snapshot()
  if(!snap.health.dead&&snap.silk)return snap.silk===1?'Паутина · Вы запутались':'Паутина · Скорость −65%'
  if(this.traps.puzzle&&!this.traps.disabled&&!this.game.snapshot().health.dead){
   const t=this.traps
   return 'Плиты '+t.pressed.size+' / '+t.required+' · '+(t.active?'Стойте на камне':t.clock>=94?'Шипы поднимаются!':'Идите по камням к золотым плитам')
  }

  if(!this.traps.disabled&&this.traps.tiles.length&&this.room.type!=='trial'&&!this.game.snapshot().health.dead)return this.traps.garden?(this.traps.clock>=74?'Пыльца · Уйдите из облака!':'Поляна спор'):this.traps.clock>=74?'Ловушки · Отойдите от плит!':this.space.theme?'Ловушки · Следите за вспышками':'Зал ловушек'
  if(this.ended)return 'Тестовый маршрут пройден · Босс ещё не реализован · R — повтор'
  if(this.game.snapshot().health.dead)return this.route?'R · Снова у входа   E · Воскреснуть снаружи (60 с)':'Поражение · R — повтор'
  if(this.route&&this.room.type==='boss'&&this.guardian.s.defeated){
   const next=this.lastChamber?'Завершить забег':this.route.depth===5?'Вернуться':this.route.region==='garden'?'Подняться по дереву':'Спуститься ниже'
   const amount='В город · '+this.cashOut()+' мон.'
   return this.confirming?'E · '+next+'   Esc · Остаться'+(this.route.depth===5?'   '+amount:''):'Реликвия слева   E · '+next+' справа   X · '+amount
  }
  if(this.room.type==='trial'&&!this.trial)return Math.hypot(this.game.snapshot().p.x-480,this.game.snapshot().p.y-270)>=60?'Подойдите к сундуку · внутри ловушка':this.drops.keys?'E · Открыть ловушку · две волны':this.confirming?'E · Начать бой   Esc · Отмена':'Нет ключа · E · Испытание двух волн'
  if(this.room.type==='trial'&&this.trial>0&&this.trial<3)return this.waitWave?'Следующая волна…':'Испытание · волна '+this.trial+' / 2'
  if(this.room.type==='boss')return !this.guardian.s.defeated?(this.guardian.variant?.name??'Страж грибницы'):this.confirming?'E · Вернуться в Оплот     Esc · Остаться':'E · Забрать реликвию слева или выйти через портал справа'
  if(this.room.cleared&&this.space.ports.some(port=>{
   const p=this.game.snapshot().p
   return this.lockId(port.from,port.to)!==undefined&&Math.hypot(p[port.axis]-port.inner,p[port.cross]-port.center)<=54
  }))return this.talent.style===0&&!this.talent.used?'E · Вскрыть замок':this.drops.keys?'E · Открыть за ключ':'Нужен ключ'
  if(this.space.theme&&this.room.cleared){
   const box=this.nearbyChest()
   if(box)return box.locked?(this.drops.keys?'E · Открыть сундук за ключ':'Для сундука нужен ключ'):
    box.id==='island'?'E · Открыть сундук на острове':'E · Открыть сундук'
  }
  if(this.traps.disabled&&this.traps.tiles.length)return 'Обе плиты нажаты · Ловушки отключены'
  if(this.special.red&&this.room.cleared)return 'Алый ключ · E у алой метки на стене'
  if(this.space.plan?.architecture?.island&&this.room.cleared&&this.testing&&!this.game.snapshot().health.dead){
   const open=this.drops.list(this.space.id).some(d=>d.id==='island'&&d.opened)
   if(this.game.snapshot().p.clearLow)return open?'V · Приземлиться на берегу':'Подлетите к сундуку на острове'
   return open?'V · Полёт':'Сундук на острове   ·   V — пробный полёт'
  }
  if(this.drops.message)return this.drops.message
  if(this.room.type==='treasure'&&!this.room.rewardClaimed){
   const item=this.game.inventory().spoils.offer
   if(this.sealed)return this.talent.style===0&&!this.talent.used?'Подбор · вскрытие бесплатно':this.drops.keys?'Подбор за ключ':'Постамент заперт · Для награды нужен ключ'
   if(item)return (this.game.catalog.find(i=>i.id===item.id)?.name??'Сокровище')+' · Наступите для подбора · X зачарование'
  }
  const r=this.room
  const hint=r.type==='shop'?' · Наступите на товар для покупки':this.special.stock.get(r.id)?.length===2?' · Святилище · один дар на выбор':''
  return labels[r.type]+hint+' · '+(r.cleared?'Пройдите в открытую дверь':this.game.caption())
 }
 // Compatibility view of a single donor cell. Actual geometry includes every exterior port.
 doorStates():DoorState[]{
  const rules=passages(this)
  return exits.map(([d])=>{
   const id=this.room.id+d
   return !this.room.doors.includes(id)?'wall':(!this.layout||this.lockId(this.room.id,id)===undefined)&&!this.ended&&rules.canLeave(id)?'open':'shut'
  })
 }
 draw(c:CanvasRenderingContext2D){
  c.save()
  if(!this.space.legacyFixture){
   this.warmDoors()
   const art=this.space.theme&&this.art?.ready?this.art:undefined
   const o=framing(this.space,this.game.snapshot().p)
   c.save();c.translate(-o.x,-o.y);c.scale(o.scale,o.scale)
   if(this.room.type==='trial'&&!this.trial){
    drawDrop(c,{kind:'chest',id:'trial',locked:false,x:480,y:270,n:1,seed:this.room.seed})
   }
   if(this.sealed)lock(c,480,263)
   this.special.draw(c,this.room,this.game,art)
   
   for(const d of this.drops.list(this.space.id)){
    c.save()
    if(d.flight)c.translate(-(d.offset??0)*d.flight/22,-(d.dy??0)*d.flight/22-36*Math.sin(Math.PI*d.flight/22))
    // Keep small pickups legible at overview scale without moving their feet.
    if(art&&o.scale<1&&d.kind!=='chest'){
     const size=Math.min(1.2,1/o.scale)
     c.translate(d.x,d.y);c.scale(size,size);c.translate(-d.x,-d.y)
    }
    if(art&&viewOptions.highlight&&!d.opened){
     const glow=c.createRadialGradient(d.x,d.y-5,1,d.x,d.y-5,d.kind==='chest'?44:26)
     glow.addColorStop(0,d.kind==='heart'?'#ff5257ac':d.kind==='key'?'#fff5b4b0':'#ffb83b9c')
     glow.addColorStop(1,'#ffb83b00')
     c.fillStyle=glow;c.fillRect(d.x-44,d.y-49,88,88)
     c.fillStyle='#180e1c91';c.beginPath();c.ellipse(d.x,d.y+4,15,5,0,0,Math.PI*2);c.fill()
    }
    if(art?.volume&&!d.item&&!d.flight&&(d.kind==='coin'||d.kind==='chest')){
     c.restore();continue
    }
    if(d.item)this.game.itemIcon(c,d.item,d.x,d.y,48)
    else if(art&&d.kind==='chest')art.chest(c,d)
    else if(art&&d.kind==='coin')art.coin(c,d.x,d.y,this.animTime)
    else if(art&&d.kind==='bomb')art.label(c,'bombFuse0',d.x,d.y-5,29)
    else if(art&&d.kind==='key')art.label(c,'silverKey',d.x,d.y-6,36)
    else drawDrop(c,d)
    c.restore()
   }
   if(this.room.cleared)for(const port of this.space.ports){
    if(this.lockId(port.from,port.to)===undefined)continue
    lock(c,port.axis==='x'?port.plane:port.center,port.axis==='y'?port.plane:port.center)
   }
   for(const e of this.redEdges()){
    const [,x,y]=exits[e.side]
    c.fillStyle='#ff4466';c.fillRect(e.ox+x-7,e.oy+y-7,14,14)
    c.fillStyle='#311320';c.font='bold 12px system-ui';c.fillText('E',e.ox+x-4,e.oy+y+4)
   }
   if(art){
    for(const b of this.bombs.active)art.bomb(c,b.x,b.y,b.age)
    for(const b of this.breaches)if(b.age<26){
     c.save();c.globalAlpha=Math.min(1,(26-b.age)/10)
     art.label(c,b.age<4?'masonry1':b.age<18?'masonry2':'masonry3',b.x,b.y,136);c.restore()
    }
   }else this.bombs.draw(c)
   c.restore()
  }
  const m=this.map,layout=this.layout
  const compact=!!this.space.theme&&!this.largeMap
  const box=this.largeMap?268:compact?91:144
  if(compact){
   const p=this.game.snapshot().p,o=framing(this.space,p)
   c.globalAlpha=p.x*o.scale-o.x>820&&p.y*o.scale-o.y<174?.22:.81
  }
  c.translate(950-box,9);panel(c,0,0,box,compact?box:box+15)

  const known=Object.values(layout.rooms).filter(q=>this.diagnostic||q.members.some((id:number)=>m.rooms[id].discovered))
  c.fillStyle='#ffe2a8';c.font=this.largeMap?'bold 18px Georgia':'bold 13px Georgia';c.textAlign='center'
  if(!compact)c.fillText((this.route?.region==='garden'?'САД':'ТЮРЬМА')+'  ·  '+['I','II','III','IV','V'][(this.route?.depth??1)-1],box/2,23)
  if(!compact){c.fillStyle='#89603d';c.fillRect(12,30,box-24,1)}
  const cells=known.flatMap(q=>q.cells),xs=cells.map(i=>i%13),ys=cells.map(i=>Math.floor(i/13))
  const left=Math.min(...xs),top=Math.min(...ys),cols=Math.max(...xs)-left+1,rows=Math.max(...ys)-top+1
  const scale=compact?Math.min(2.1,(box-15)/(9*Math.max(cols,rows))):Math.min(this.largeMap?4.4:2.55,(box-22)/(9*cols),(box-30)/(9*rows))
  c.translate(box/2-scale*9*(left+(cols-1)/2),box/2+(compact?0:22)-scale*9*(top+(rows-1)/2));c.scale(scale,scale)
  const xx=(i:number)=>9*(i%13),yy=(i:number)=>9*Math.floor(i/13)
  const visible=new Set(known.map(q=>q.id))
  for(const a of known){
   const visited=a.members.some((id:number)=>m.rooms[id].visited)
   const g=this.portCache.get(a.id)??geometryFor(layout,m,a.anchor)
   this.portCache.set(a.id,g)
   for(const p of g.ports)if(visible.has(layout.cellOwner[p.to])&&(visited||m.rooms[p.to].visited)){
    c.fillStyle='#b7ad88';c.fillRect((xx(p.from)+xx(p.to))/2-2,(yy(p.from)+yy(p.to))/2-1,4,3)
   }
  }
  for(const a of known){
   const r=m.rooms[a.anchor],visited=a.members.some((id:number)=>m.rooms[id].visited)
   c.fillStyle=a.id===this.space.id?'#895628':r.type==='boss'?'#913838':r.type==='treasure'?'#72512d':r.type==='red'?'#d34465':visited?'#72675e':'#43404d'
   if(a.cells.length===3){
    for(const i of a.cells){
     c.fillRect(xx(i)-3,yy(i)-3,7,7)
     if(a.cells.includes(i+1))c.fillRect(xx(i)+4,yy(i)-2,2,5)
     if(a.cells.includes(i+13))c.fillRect(xx(i)-2,yy(i)+4,5,2)
    }
    if(a.id===this.space.id){
     const p=this.game.snapshot().p
     c.fillStyle='#ffdc78';c.fillRect(9*a.x-3+p.x/a.width*16,9*a.y-3+p.y/a.height*16,2,2)
    }
    continue
   }
   const x=xx(a.id),y=yy(a.id)
   c.fillRect(x-3,y-3,a.cols*9-2,a.rows*9-2)
   const mask=marks[r.type]??(!['fight','red','start'].includes(r.type)?marks.altar:undefined)
   c.strokeStyle=visited?'#ad9272':'#625e68';c.lineWidth=.5;c.strokeRect(x-3,y-3,a.cols*9-2,a.rows*9-2)
   c.fillStyle=r.type==='boss'?'#fff1c8':'#ffce68'
   mask?.forEach((row,j)=>{for(let i=0;i<5;i++)if(row[i]==='1')c.fillRect(x+i-2,y+j-2,1,1)})
   if(a.id===this.space.id){
    c.strokeStyle='#ffde82';c.lineWidth=.8;c.strokeRect(x-3.5,y-3.5,a.cols*9-1,a.rows*9-1)
    if(!mask){c.fillStyle='#ffdc78';c.beginPath();c.moveTo(x,y-2);c.lineTo(x+2,y);c.lineTo(x,y+2);c.lineTo(x-2,y);c.fill()}
    if(a.cols*a.rows>1){
     const p=this.game.snapshot().p
     c.fillStyle='#aa361e';c.fillRect(x-3+Math.floor(p.x/a.width*a.cols*8),y-3+Math.floor(p.y/a.height*a.rows*8),2,2)
    }
   }
  }
  c.restore()
  if(!this.space.legacyFixture&&!this.game.snapshot().health.dead)this.hud.draw(c,this.game,this.drops,this.space.theme&&this.art?.ready?this.art:undefined)
 }
}
