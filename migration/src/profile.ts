import type {Attack,Gear,ItemID} from './core'

export type ProfileState={collection:ItemID[],rewardLedger:Record<string,ItemID>}
export type HubLoadout={gear:Gear[],attack:Attack}
export type RoomState={id:number,type:string,seed:number,doors:number[],visited:boolean,discovered:boolean,cleared:boolean,rewardClaimed:boolean}
// This is an inspection checkpoint, not a mid-combat save. No combat state is reconstructed from it.
export type RunState={seed:number,room:number,clears:number,ended:boolean,rooms:RoomState[],genVersion?:number,currentLogical?:number,footprints?:{id:number,anchor:number,cells:number[],members:number[],cols:number,rows:number}[]}
export type SaveV1={schema:1,profile:ProfileState,hub:HubLoadout|null}
const gears=['crown','hood','bracers','vest','mask','boots','monocle']
const elements=['fire','cold','poison','storm','light','shadow']
const slots=[['crown','hood'],['bracers'],['vest'],['mask'],['boots'],['monocle']]
const item=(x:unknown):x is ItemID=>typeof x==='string'&&/^(IT|PT|TR)-[A-Za-z0-9_-]+$/.test(x)
const key=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9:_-]{0,127}$/.test(x)&&!['constructor','prototype'].includes(x)
const record=(x:unknown):Record<string,unknown>=>{
 if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Invalid object')
 return x as Record<string,unknown>
}
const choices=(v:unknown,allowed:readonly string[])=>typeof v==='string'&&allowed.includes(v)
const unique=(v:unknown,valid:(x:unknown)=>boolean):v is string[]=>Array.isArray(v)&&v.every(valid)&&new Set(v).size===v.length
export function emptySave():SaveV1{return {schema:1,profile:{collection:[],rewardLedger:{}},hub:null}}
export function decodeSave(raw:unknown):SaveV1{
 const x=record(raw)
 if(x.schema!==1)throw Error('Unsupported save schema')
 const p=record(x.profile),ledger=record(p.rewardLedger)
 if(!unique(p.collection,item)||!Object.entries(ledger).every(([k,v])=>key(k)&&item(v)&&(p.collection as string[]).includes(v)))throw Error('Invalid collection or ledger')
 let hub:HubLoadout|null=null
 if(x.hub!==null){
  const h=record(x.hub),a=record(h.attack)
  if(!unique(h.gear,v=>choices(v,gears))||slots.some(group=>(h.gear as string[]).filter(g=>group.includes(g)).length>1)
   ||!choices(a.profile,['normal','rapid','heavy'])||!choices(a.shape,['knife','hammer','orb','triangle','square','diamond','disc'])
   ||!choices(a.motion,['straight','homing','wave'])||!choices(a.delivery,['projectile','beam','ring','field'])
   ||![1,2,3].includes(a.emission as number)||!['charge','split','pierce'].every(k=>typeof a[k]==='boolean')
   ||(a.delivery==='beam'&&!a.charge)||!unique(a.elements,v=>choices(v,elements)))throw Error('Invalid hub loadout')
  hub={gear:[...h.gear] as Gear[],attack:{profile:a.profile as string,shape:a.shape as string,motion:a.motion as string,delivery:a.delivery as string,emission:a.emission as number,charge:a.charge as boolean,split:a.split as boolean,pierce:a.pierce as boolean,elements:[...a.elements]}}
 }
 return {schema:1,profile:{collection:[...p.collection] as ItemID[],rewardLedger:Object.fromEntries(Object.entries(ledger)) as Record<string,ItemID>},hub}
}
// Infrastructure only: the caller must authorize the reward; migration never grants a reward automatically.
export function grantOnce(raw:SaveV1,eventId:string,id:ItemID):SaveV1{
 const x=decodeSave(raw)
 if(!key(eventId)||!item(id))throw Error('Invalid reward event')
 if(Object.hasOwn(x.profile.rewardLedger,eventId)){
  if(x.profile.rewardLedger[eventId]!==id)throw Error('Conflicting reward event')
  return x
 }
 x.profile.rewardLedger[eventId]=id
 if(!x.profile.collection.includes(id))x.profile.collection.push(id)
 return x
}
export function withHub(raw:SaveV1,hub:HubLoadout):SaveV1{return decodeSave({...raw,hub})}
export function encodeSave(s:SaveV1){return JSON.stringify(decodeSave(s))}
export function parseSave(s:string){return decodeSave(JSON.parse(s))}
export function copyRun(s:RunState):RunState{
 return {...s,rooms:s.rooms.map(r=>({...r,doors:[...r.doors]})),...(s.footprints?{footprints:s.footprints.map(r=>({...r,cells:[...r.cells],members:[...r.members]}))}:{})}
}
