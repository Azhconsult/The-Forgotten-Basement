import {decodeSave,emptySave,grantOnce,withHub,type SaveV1,type HubLoadout} from './profile.ts'
import type {ItemID} from './core'
type Mutation=(s:SaveV1)=>SaveV1
export interface SaveStore{
 read():Promise<SaveV1>
 update(m:Mutation):Promise<SaveV1>
}
export class MemoryStore implements SaveStore{
 private state=emptySave()
 async read(){return decodeSave(this.state)}
 async update(m:Mutation){this.state=decodeSave(m(decodeSave(this.state)));return decodeSave(this.state)}
}
export class IndexedStore implements SaveStore{
 private db:IDBDatabase
 constructor(db:IDBDatabase){this.db=db}
 private transaction(m?:Mutation):Promise<SaveV1>{
  return new Promise((resolve,reject)=>{
   const tx=this.db.transaction('saves',m?'readwrite':'readonly'),store=tx.objectStore('saves')
   let result:SaveV1,problem:unknown
   const req=store.get('profile')
   req.onsuccess=()=>{
    try{
     const current=req.result===undefined?emptySave():decodeSave(req.result)
     result=m?decodeSave(m(current)):current
     if(m)store.put(result,'profile')
    }catch(e){problem=e;tx.abort()}
   }
   tx.oncomplete=()=>resolve(result!)
   tx.onabort=()=>reject(problem??tx.error??Error('Save transaction aborted'))
   tx.onerror=()=>reject(problem??tx.error??Error('Save transaction failed'))
  })
 }
 read(){return this.transaction()}
 update(m:Mutation){return this.transaction(m)}
 close(){this.db.close()}
}
export async function openStore():Promise<SaveStore>{
 if(!['https:','http:'].includes(location.protocol)||!globalThis.indexedDB)return new MemoryStore()
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('forgotten-basement-profile',1)
  req.onupgradeneeded=()=>{req.result.createObjectStore('saves')}
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error??Error('IndexedDB unavailable'))
  req.onblocked=()=>reject(Error('Close another profile tab'))
 })
 db.onversionchange=()=>db.close()
 return new IndexedStore(db)
}
export const saveHub=(store:SaveStore,hub:HubLoadout)=>store.update(s=>withHub(s,hub))
export const saveReward=(store:SaveStore,event:string,id:ItemID)=>store.update(s=>grantOnce(s,event,id))
