export type Gear='crown'|'hood'|'bracers'|'vest'|'mask'|'boots'|'monocle'
export type Mode='duel'|'spider'|'brood'|'boar'|'trail'|'archer'|'pack'|'mixed'|'ambush'|'targets'
export type Settings={hitSource:string,layout:number,speed:number,stride:number,zoom:number,rate:number,chargeRate:number}
export type Snapshot={
 cenBusy?:boolean
 silk?:number
 rogue:{mana:number,cap:number},p:{x:number,y:number,dir:number,frame:number,pose:string,clearLow?:unknown}, health:{dead:boolean,hp:number,shield?:number,maxHP?:number},
 arrows?:{spore?:boolean}[],actors:{hp:number,x:number,y:number}[],time:number,kills:number,hits:number,shots:number,slots:Record<string,Gear|null>
}
export type Attack={profile:string,emission:number,shape:string,motion:string,delivery:string,charge:boolean,split:boolean,pierce:boolean,elements:string[]}
export type Action='empty'|'drink'|'extract'|'smoke'|'heal'|'shield'|'refill'|'hit'|'kill'|'shot'|'use'|'breath'|'gear'|'runes'|'clear'|'all'
export type ItemID=`IT-${string}`|`PT-${string}`|`TR-${string}`
export type GateState='wall'|'open'|'shut'
export type DungeonPort={id:number,from:number,to:number,otherPort:number,side:number,state:GateState,axis:'x'|'y',cross:'x'|'y',sign:number,plane:number,inner:number,center:number}
export type DungeonSegment={cell:number,side:number,ox:number,oy:number,state:GateState,port?:number,target?:string,breach?:boolean}
export type FloorZone={x:number,y:number,left:number,right:number,top:number,bottom:number}
export type DungeonGeometry={fallTicks?:number,pace?:number,puzzle?:boolean,plan?:ReturnType<typeof import("./casemates/layouts").arrange>,zones?:FloorZone[],form?:string,insetX?:number,insetY?:number,theme?:string,hazard?:boolean,gateTicks?:number,region?:'garden'|'prison',depth?:number,id:number,anchor:number,cells:number[],members:number[],x:number,y:number,cols:number,rows:number,width:number,height:number,seed:number,type:string,legacyFixture:boolean,segments:DungeonSegment[],ports:DungeonPort[]}
export type Arrival={x:number,y:number,dir:number}
export type EncounterFormation=[string,number,number][]
export interface Combat {
 nextFloor(seed:number):void
 newRun(seed:number,health?:Snapshot['health']):void
 enter(mode:'quiet'|'duel'|'boar'|'spider'|'pack'|'trail'|'ambush',layout:number,reward:boolean,arrival?:Arrival,keepWalking?:boolean,space?:DungeonGeometry,formation?:EncounterFormation):void
 fillMana():void
 canTravel():boolean
 summon(type:string,x:number,y:number):void
 guardHit(n:number,x:number,y:number):void
 guardArt(fn?: (c:CanvasRenderingContext2D,images:Record<string,HTMLImageElement>,layer:string)=>void):void
 bindBlocks(blocks:import('./breakables').Block[],strike:(b:import('./breakables').Block)=>void):void
 pruneBlocks():void
 blast(x:number,y:number):void
 aimDir():number
 healDrop(n:number):boolean
 itemIcon(c:CanvasRenderingContext2D,id:ItemID,x:number,y:number,size:number):void
 grantDrop(id:ItemID):boolean
 complete(index:number):void
 collect(extract:boolean):boolean
 modifiers():{damage:number,rate:number,range:number,velocity:number,speed:number}
 catalog:ReadonlyArray<{id:ItemID,name:string,designEffect:string,pools:string[],rarity:string}>
 inventory():{owned:ItemID[],notice:string,route:{stage:number,ended:boolean,score:number},spoils:{count:number,offer?:{id:ItemID}|null},profile:string}
 choose(id:ItemID):void
 claim(extract:boolean):boolean
 trail(seed:number,retain:boolean):void
 action(id:Action):void
 preset(cfg:Partial<Attack>):void
 config():Attack
 configure(key:keyof Attack,value:Attack[keyof Attack]):void
 showHP(value:boolean):void
 settings:Settings
 start(mode:Mode):void
 step(doors?:readonly ('wall'|'open'|'shut')[],space?:DungeonGeometry):void|number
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
