import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Expedition} from '../src/run.ts'
import {paintDungeonBoundary} from '../src/dungeon-doors-art.js'

const directions=[-13,1,13,-1]
const state=(doors,cleared,ended=false,type='fight',ultra=111)=>Expedition.prototype.doorStates.call({room:{id:84,doors,cleared,type},map:{ultra},ended})

test('all 16 exit masks distinguish absence, battle lock, clear and technical end',()=>{
 for(let mask=0;mask<16;mask++){
  const doors=directions.filter((_,i)=>mask&(1<<i)).map(d=>84+d)
  for(const [cleared,ended] of [[false,false],[true,false],[true,true]]){
   assert.deepEqual(state(doors,cleared,ended),directions.map((d,i)=>mask&(1<<i)?cleared&&!ended?'open':'shut':'wall'))
  }
 }
})
test('unlinked hidden cells are walls; a linked red gate follows existing passage rules',()=>{
 assert.deepEqual(state([85],true),['wall','open','wall','wall'])
 assert.deepEqual(state([97,85],false,false,'red',97),['wall','shut','open','wall'])
})
test('all 81 render state combinations draw only the actual doors at the proper sides',()=>{
 const portal=[[480,40,0],[920,285,Math.PI/2],[480,500,Math.PI],[40,285,-Math.PI/2]]
 for(let n=0;n<81;n++){
  let k=n
  const states=Array.from({length:4},()=>{const v=['wall','open','shut'][k%3];k=Math.floor(k/3);return v})
  const calls=[]
  paintDungeonBoundary({},(_,name,x,y,size,angle=0)=>calls.push({name,x,y,size,angle}),states)
  const doors=calls.filter(q=>q.name==='open'||q.name==='shut')
  assert.deepEqual(doors,states.flatMap((name,i)=>name==='wall'?[]:[{name,x:portal[i][0],y:portal[i][1],size:84,angle:portal[i][2]}]))
  for(const i of [0,2]){
   assert.equal(calls.some(q=>q.x===480&&q.y===(i===0?26:516)&&q.name==='wall'),states[i]==='wall')
  }
  for(const i of [1,3]){
   assert.equal(calls.some(q=>q.x===(i===1?936:24)&&q.y===229&&['wall','ivy'].includes(q.name)),states[i]==='wall')
  }
 }
})
