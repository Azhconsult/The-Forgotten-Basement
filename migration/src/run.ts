import {dungeon,passages,type DungeonRoom as Room,type DungeonMap as MapData} from './dungeon-core.ts'
import type {Combat,Arrival} from './core'
import {arrivalFor} from './dungeon-walk.js'
import {copyRun,type RunState} from './profile.ts'
const fights=['pack','trail','ambush'] as const
const labels:Record<string,string>={start:'Вход',fight:'Бой',trial:'Испытание',boss:'Врата босса',shop:'Лавка',treasure:'Сокровищница',red:'Алый ход',ULTRA_SECRET:'Алый алтарь',SECRET:'Тайник',SUPER_SECRET:'Дальний тайник',curse:'Проклятие',pact:'Сделка',altar:'Алтарь',choice:'Выбор',exchange:'Обмен'}
export type DoorState='wall'|'open'|'shut'
export const exits=[[-13,480,115],[1,880,285],[13,480,475],[-1,80,285]] as const
export class Expedition{
 map:MapData
 room:Room
 game:Combat
 seed:number
 clears=0
 ended=false
 private travelLock=0
 constructor(game:Combat,seed:number){
  this.game=game;this.seed=seed>>>0
  this.map=dungeon(this.seed,1,0)
  this.room=this.map.rooms[84]
  game.newRun(this.seed)
  this.enter(this.room)
 }
 private enter(r:Room,arrival?:Arrival,keepWalking=false){
  const m=this.map,g=this.game
  this.room=r
  r.discovered=r.visited=true
  if(r.type==='red'&&m.near(r.id).includes(m.ultra))m.link(r,m.rooms[m.ultra])
  for(const id of r.doors)m.rooms[id].discovered=true
  const battle=!r.cleared&&['fight','trial'].includes(r.type)
  r.cleared=!battle
  this.ended=r.type==='boss'
  g.enter(battle?fights[r.seed%3]:'quiet',Math.floor(r.seed/3)%3,r.type==='treasure'&&!r.rewardClaimed,arrival,keepWalking)
  this.travelLock=arrival?15:0
 }
 step=()=>{
  if(this.ended)return
  if(this.travelLock>0)this.travelLock--
  const travel=this.game.step(this.doorStates())
  const s=this.game.snapshot()
  if(!this.room.cleared&&!s.health.dead&&s.kills===s.actors.length){
   this.room.cleared=true
   this.game.complete(this.clears++)
  }
  if(travel!==undefined&&!s.health.dead&&this.travelLock===0)this.move(travel,'door',true)
 }
 claim(extract=false){
  if(this.ended||this.game.snapshot().health.dead||this.room.rewardClaimed||this.room.type!=='treasure')return false
  return this.room.rewardClaimed=this.game.collect(extract)
 }
 // Only for technical navigation. No invented keys, consumables or economy.
 move(delta:number,kind:'door'|'red'|'secret'='door',keepWalking=false){
  const r=this.room,m=this.map,id=r.id+delta,rules=passages(this)
  if(this.ended||!this.game.canTravel())return false
  if(kind!=='door'&&r.cleared){
   if(kind==='red'&&rules.redCell(r.id,id))m.rooms[id]=m.room(id,'red')
   else if(kind!=='secret'||!rules.secretWall({d:delta}))return false
   m.link(r,m.rooms[id]);m.rooms[id].discovered=true
   return true
  }
  if(!rules.canLeave(id))return false
  this.enter(m.rooms[id],arrivalFor(delta),keepWalking);return true
 }
 use(kind:'door'|'red'|'secret'='door'){
  if(kind==='door'){this.claim();return}
  if(!this.room.cleared)return
  const {p}=this.game.snapshot()
  for(const [d,x,y] of exits)if(Math.hypot(p.x-x,p.y-y)<=48)this.move(d,kind)
 }
 checkpoint():RunState{
  return copyRun({seed:this.seed,room:this.room.id,clears:this.clears,ended:this.ended,rooms:Object.values(this.map.rooms).map(r=>({id:r.id,type:r.type,seed:r.seed,doors:r.doors,visited:!!r.visited,discovered:!!r.discovered,cleared:!!r.cleared,rewardClaimed:!!r.rewardClaimed}))})
 }
 caption(){
  if(this.ended)return 'Тестовый маршрут пройден · Босс ещё не реализован · R — повтор'
  if(this.game.snapshot().health.dead)return 'Поражение · R — повтор'
  const r=this.room
  const hint=['start','fight','treasure'].includes(r.type)?'':r.type==='trial'?' · бой S01':' · без наполнения'
  return labels[r.type]+hint+' · '+(r.cleared?'Пройдите в открытую дверь':this.game.caption())
 }
 // Persistent gate state only. Brief input locks during attacks do not alter the artwork.
 doorStates():DoorState[]{
  const rules=passages(this)
  return exits.map(([d])=>{
   const id=this.room.id+d
   return !this.room.doors.includes(id)?'wall':!this.ended&&rules.canLeave(id)?'open':'shut'
  })
 }
 draw(c:CanvasRenderingContext2D){
  c.save()
  const r=this.room,m=this.map
  c.translate(828,6);c.fillStyle='#121c1be5';c.fillRect(0,0,124,124)
  const xx=(i:number)=>8+9*(i%13),yy=(i:number)=>8+9*Math.floor(i/13)
  for(const a of Object.values(m.rooms))if(a.discovered){
   for(const j of a.doors)if(m.rooms[j].discovered&&(a.visited||m.rooms[j].visited)){
    c.fillStyle='#b7ad88';c.fillRect((xx(a.id)+xx(j))/2-2,(yy(a.id)+yy(j))/2-1,4,3)
   }
  }
  for(const a of Object.values(m.rooms))if(a.discovered){
   c.fillStyle=a===r?'#fff5b3':a.type==='boss'?'#f27356':a.type==='treasure'?'#f6b438':a.type==='red'?'#d34465':a.visited?'#7fb79e':'#83847c'
   c.fillRect(xx(a.id)-3,yy(a.id)-3,7,7)
  }
  c.restore()
 }
}
