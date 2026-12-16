import type {View} from './render'
import type {HubWorld} from './hub-world'

// The three 640-unit tracts use the full combat viewport between x=80 and 880.
// Keep the original local speed, attack ranges, AI, terrain and hurt rig.
const encounters=['duel','boar','spider'] as const
export class Frontier {
 private index=-1
 private cleared=new Set<number>()
 private held=new Set<string>()
 constructor(readonly view:View){}
 returnToGarden(){
  this.clear();this.index=-1
  this.cleared.add(2)
 }
 reset(){
  this.clear()
  this.cleared.clear()
  this.index=-1
 }
 clear(){this.held.clear();this.view.clearInput()}
 key(k:string,down:boolean){
  if(down)this.held.add(k)
  else this.held.delete(k)
  this.view.key(k,down)
 }
 get sector(){return this.index}
 get dead(){return this.view.snapshot().health.dead}
 get safe(){return this.cleared.has(this.index)}
 private arrive(i:number,x:number,y:number){
  this.index=i
  this.view.enter(this.safe?'quiet':encounters[i],i,false)
  Object.assign(this.view.snapshot().p,{x,y})
  for(const k of this.held)this.view.key(k,true)
 }
 sync(world:HubWorld){
  const i=Math.min(2,Math.floor(world.pos.x/640))
  if(i===this.index)return
  if(this.index<0)this.view.newRun(0)
  this.arrive(i,80+(world.pos.x-i*640)/.8,world.pos.y-255)
 }
 step(world:HubWorld){
  this.sync(world)
  this.view.step()
  const {p,health,kills,actors}=this.view.snapshot()
  if(!health.dead&&kills===actors.length)this.cleared.add(this.index)
  const east=p.x>=879&&this.held.has('d'),west=p.x<=81&&this.held.has('a')
  if((west||east)&&Math.abs(p.y-285)<85&&this.view.canTravel()){
   if(east&&this.safe&&this.index<2)this.arrive(this.index+1,96,p.y)
   else if(west&&this.index>0&&this.safe)this.arrive(this.index-1,864,p.y)
  }
  world.pos={x:this.index*640+Math.min(639.9,(p.x-80)*.8),y:p.y+255}
  world.discover()
 }
}
