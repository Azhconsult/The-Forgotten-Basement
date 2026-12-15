export type Gear='crown'|'hood'|'bracers'|'vest'|'mask'|'boots'|'monocle'
export type Mode='duel'|'targets'
export type Settings={hitSource:string,layout:number,speed:number,stride:number,zoom:number,rate:number,chargeRate:number}
export type Snapshot={
 p:{x:number,y:number,dir:number,frame:number,pose:string}, health:{dead:boolean,hp:number},
 actors:{hp:number,x:number,y:number}[],time:number,kills:number,hits:number,shots:number,slots:Record<string,Gear|null>
}
export type Attack={profile:string,emission:number,shape:string,motion:string,delivery:string,charge:boolean,split:boolean,pierce:boolean,elements:string[]}
export type Action='smoke'|'heal'|'shield'|'refill'|'hit'|'kill'|'shot'|'use'|'breath'|'gear'|'runes'|'clear'|'all'
export interface Combat {
 action(id:Action):void
 preset(cfg:Partial<Attack>):void
 config():Attack
 configure(key:keyof Attack,value:Attack[keyof Attack]):void
 showHP(value:boolean):void
 settings:Settings
 start(mode:Mode):void
 step():void
 key(k:string,down:boolean):void
 clearInput():void
 wear(k:Gear,toggle:boolean):void
 gearDefs:{key:Gear,name:string}[]
 snapshot():Snapshot
 caption():string
}
export class FixedClock{
 paused=false
 remainder=0
 advance(ms:number,step:()=>void){
  if(this.paused)return
  this.remainder+=Math.min(.1,ms/1000)
  while(this.remainder>=1/60){step();this.remainder-=1/60}
 }
}
