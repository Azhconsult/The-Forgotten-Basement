import {test} from 'node:test'
import assert from 'node:assert/strict'
import {emptySave,decodeSave,encodeSave,parseSave,grantOnce,withHub,copyRun} from '../src/profile.ts'
const hub={gear:['hood','boots'],attack:{profile:'heavy',emission:3,shape:'orb',motion:'homing',delivery:'beam',charge:true,split:true,pierce:false,elements:['fire','cold']}}
test('versioned profile and hub round-trip, without mutable references or run data',()=>{
 const s=withHub(emptySave(),hub),restored=parseSave(encodeSave(s))
 assert.deepEqual(restored,s)
 assert.notEqual(restored.hub.gear,hub.gear)
 restored.hub.attack.elements.push('storm')
 assert.deepEqual(s.hub.attack.elements,['fire','cold'])
 assert(!('run' in restored))
})
test('authorized reward event is idempotent and conflicts are rejected',()=>{
 const initial=emptySave()
 const a=grantOnce(initial,'run:1:reward:2','IT-011')
 assert.deepEqual(grantOnce(a,'run:1:reward:2','IT-011'),a)
 assert.throws(()=>grantOnce(a,'run:1:reward:2','IT-012'))
 assert.deepEqual(initial,emptySave())
 assert.deepEqual(grantOnce(a,'run:2:reward:2','IT-011').profile.collection,['IT-011'])
 assert.throws(()=>grantOnce(a,'__proto__','IT-011'))
})
test('invalid versions, corrupt entries, conflicting slots and beam settings rejected',()=>{
 assert.throws(()=>decodeSave({...emptySave(),schema:2}))
 assert.throws(()=>parseSave('{'))
 assert.throws(()=>withHub(emptySave(),{...hub,gear:['hood','crown']}))
 assert.throws(()=>withHub(emptySave(),{...hub,attack:{...hub.attack,charge:false}}))
 assert.throws(()=>decodeSave({schema:1,profile:{collection:[],rewardLedger:{event:'IT-011'}},hub:null}))
})
test('run checkpoint is isolated from live room and profile',()=>{
 const source={seed:7,room:84,clears:0,ended:false,rooms:[{id:84,seed:1,type:'start',doors:[85],visited:true,discovered:true,cleared:true,rewardClaimed:false}]}
 const a=copyRun(source)
 a.rooms[0].doors.push(83);a.rooms[0].visited=false
 assert.deepEqual(source.rooms[0].doors,[85]);assert(source.rooms[0].visited)
 assert(!('hub' in a));assert.deepEqual(JSON.parse(JSON.stringify(source)),source)
})

import {MemoryStore,saveHub,saveReward} from '../src/storage.ts'
test('memory fallback has atomic mutation and copy isolation',async()=>{
 const store=new MemoryStore()
 await saveHub(store,hub)
 await Promise.all([saveReward(store,'run:1','IT-011'),saveReward(store,'run:1','IT-011'),saveReward(store,'run:2','IT-012')])
 const a=await store.read()
 assert.deepEqual(a.profile.collection,['IT-011','IT-012'])
 await assert.rejects(saveReward(store,'run:1','IT-012'))
 assert.deepEqual(await store.read(),a)
 a.profile.collection.length=0
 assert.equal((await store.read()).profile.collection.length,2)
})
