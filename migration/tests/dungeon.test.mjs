import {test} from 'node:test'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import original from '../../tests/core.cjs'
import {dungeon,chooseSecret,passages} from '../src/dungeon.js'
import {dungeon as typedDungeon,chooseSecret as typedSecret,passages as typedPassages} from '../src/dungeon-core.ts'
const donor=original(1)
function instrument(fn,secret=chooseSecret){
 const trace=[]
 const src=fn.toString().replace('return Math.floor(n*s/4294967296)','trace.push(n,s);return Math.floor(n*s/4294967296)').replace('return (x^(x>>>16))>>>0','trace.push(-1,(x^(x>>>16))>>>0);return (x^(x>>>16))>>>0')
 const generate=Function('trace','chooseSecret','const specialsList=["altar","curse","exchange","choice","pact"]; return '+src)(trace,secret)
 return (...args)=>{trace.length=0;const m=generate(...args);return JSON.stringify([trace,m])}
}
test('6006 + 6 control maps, topology and every mix/roll in order',()=>{
 const html=fs.readFileSync('index.html','utf8')
 for(const fn of [dungeon,chooseSecret,...Object.values(passages({}))])assert(html.includes(fn.toString()))
 const a=instrument(donor.dungeon),b=instrument(dungeon),c=instrument(typedDungeon,typedSecret)
 let n=0
 for(const [floor,route] of [[1,0],[2,0],[3,1],[3,2],[4,1],[4,2]]){
  for(const seed of [...Array(1001).keys(),2093922135]){
   const args=[seed,floor,route,seed?100:0]
   const m=dungeon(...args)
   assert.equal(JSON.stringify(m),JSON.stringify(donor.dungeon(...args)))
   const expected=a(...args)
   assert.equal(expected,b(...args))
   assert.equal(expected,c(...args))
   const typed=typedDungeon(...args)
   assert.equal(JSON.stringify(typed),JSON.stringify(m))
   const originalRules=passages({map:m,room:m.rooms[84]}),typedRules=typedPassages({map:typed,room:typed.rooms[84]})
   for(const i of m.near(84)){
    assert.equal(typedRules.redCell(84,i),originalRules.redCell(84,i))
    assert.equal(typedRules.secretWall({d:i-84}),originalRules.secretWall({d:i-84}))
    assert.equal(typedRules.canLeave(i),originalRules.canLeave(i))
   }
   assert.equal(m.near(m.boss).filter(i=>m.rooms[i]).length,1)
   const doors=passages({map:m,room:m.rooms[84]})
   assert(!doors.canLeave(m.rooms[84].doors[0]))
   m.rooms[84].cleared=true
   assert(doors.canLeave(m.rooms[84].doors[0]))
   for(const i of m.via)assert(m.near(i).some(from=>doors.redCell(from,i)))
   n++
  }
 }
 assert.equal(n,6012)
})
test('weighted secret ticket boundaries and fallback',()=>{
 const list=[2,3,4].map(i=>({i,a:Array(i)}))
 for(const choose of [chooseSecret,typedSecret])for(let i=0;i<135;i++)assert.equal(choose(list,n=>{assert.equal(n,135);return i}),i<5?2:i<35?3:4)
 for(const choose of [chooseSecret,typedSecret])assert.equal(choose([{i:12,a:[1]}],n=>{assert.equal(n,1);return 0}),12)
})
