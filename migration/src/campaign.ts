import type {Victory} from './chronicle'
import {Expedition} from './run.ts'
import type {Combat} from './core'
export type Region='prison'|'garden'
export const stages={
 prison:['Карантин','Камеры забытых','Затопленный карцер','Зал надзирателей','Сердце заразы'],
 garden:['Заброшенный сад','Дупло исполина','Сокоточивые ветви','Чёрные гнёзда','Проклятая крона']
}
export class Purse{
 earned=0
 coins=0
 paid=false
 balance=()=>this.coins
 reward=(_id:string,n:number,_item?:string,apply?:()=>boolean)=>{
  if(this.paid||!Number.isSafeInteger(n)||this.coins+n<0||apply&&!apply())return false
  this.coins+=n
  this.earned+=Math.max(n,0)
  return true
 }
 get transferable(){return Math.min(this.coins,Math.floor(this.earned/4))}
 settle(pay:(amount:number)=>boolean){
  if(this.paid||!pay(this.transferable))return false
  this.paid=true
  return true
 }
}
export class Campaign{
 purse=new Purse()
 victories:Victory[]=[]
 tally(){
  const {s,variant}=this.current.guardian
  if(s.defeated&&variant&&!this.game.snapshot().health.dead&&!this.victories.some(v=>v.depth===this.floor))
   this.victories.push({region:this.region,depth:this.floor,id:variant.id,rank:variant.rank})
  return this.victories
 }
 floor=1
 current:Expedition
 readonly game:Combat;readonly seed:number;readonly region:Region
 constructor(game:Combat,seed:number,region:Region){
  this.game=game;this.seed=seed;this.region=region
  this.current=this.build()
 }
 get title(){return (this.region==='garden'?'Сад ↑ ':'Тюрьма ↓ ')+this.floor+'/5 · '+stages[this.region][this.floor-1]}
 private build(prev?:Expedition){
  const seed=(this.seed+Math.imul(this.floor-1,0x9e3779b9))>>>0
  const r=new Expedition(this.game,seed,false,undefined,{region:this.region,depth:this.floor})
  r.drops.wallet=this.purse;r.drops.floor=this.floor
  r.cashOut=()=>this.purse.transferable
  r.drops.keys=prev?.drops.keys??0
  r.drops.bombs=prev?.drops.bombs??0
  r.clears=prev?.clears??0
  return r
 }
 inspectSecondFloor(){
  this.floor=2
  this.current=this.build(this.current)
 }
 advance(){
  if(!this.current.guardian.s.defeated||this.floor>=5||this.game.snapshot().health.dead)return false
  this.tally()
  this.floor++
  this.current=this.build(this.current)
  return true
 }
}
export class Recovery{
 until=0
 private storage:Pick<Storage,'getItem'|'setItem'>
 constructor(storage:Pick<Storage,'getItem'|'setItem'>){
  this.storage=storage
  try{const t=Number(storage.getItem('tfb.revive.until'));if(Number.isFinite(t))this.until=t}catch{}
 }
 outside(now=Date.now()){
  this.until=now+60000
  try{this.storage.setItem('tfb.revive.until',String(this.until))}catch{}
 }
 remaining(now=Date.now()){return Math.max(0,Math.ceil((this.until-now)/1000))}
}
