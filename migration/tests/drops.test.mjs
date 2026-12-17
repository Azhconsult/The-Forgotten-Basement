import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Drops,ticket} from '../src/drops.ts'
test('100 tickets, nonempty first room, once per footprint, third room safety net',()=>{
 const tally={}
 for(let i=0;i<100;i++){const k=ticket(i);tally[k]=(tally[k]||0)+1}
 assert.deepEqual(tally,{coin:25,bomb:18,key:18,heart:16,chest:10,trinket:4,undefined:9})
 for(let i=0;i<1000;i++){
  const d=new Drops();d.bombs=0
  for(let n=1;n<=3;n++){d.clear(n,i+n,{x:480,y:270});d.clear(n,i+n,{x:480,y:270})}
  assert.equal(d.list(1).length,1);assert.equal(d.fights,3);assert(d.bombOffered)
 }
})
test('full health leaves heart without hiding other items',()=>{
 const d=new Drops(),p={x:0,y:0},g={snapshot:()=>({p,health:{}}),healDrop:()=>false}
 for(const k of ['heart','coin','key','bomb'])d.add(1,k,k,1,1,{x:28,y:0})
 d.collect(1,g);d.collect(1,g)
 assert.deepEqual([d.coins,d.keys,d.bombs,d.list(1).length],[1,2,2,1])
})
test('locked and regular chests: single debit, animation and persistent contents',()=>{
 for(let seed=0;seed<500;seed++){
  const d=new Drops(),box=d.add(1,'box','chest',1,seed,{x:480,y:270})
  d.keys=0
  if(box.locked)assert(!d.open(box))
  d.keys=1;assert(d.open(box));assert(!d.open(box));assert.equal(d.keys,box.locked?0:1)
  for(let i=0;i<23;i++)d.tick(1)
  assert.equal(d.list(1).length,1)
  for(let i=0;i<90;i++)d.tick(1)
  assert(d.list(1).length>=4);assert(d.list(1).every(q=>q.n===1))
  assert(!d.open(box));assert(box.opened)
 }
})
test('chest pool is rare, animated and does not debit twice',()=>{
 let rare=0
 for(let seed=0;seed<1000;seed++){
  const d=new Drops(),box=d.add(1,'box','chest',1,seed,{x:480,y:270})
  d.keys=1;assert(d.open(box));assert.equal(d.keys,0)
  for(let i=0;i<24;i++)d.tick(1)
  const loot=d.list(1).at(-1);assert(loot.flight>0);if(loot.item)rare++
  for(let i=0;i<23;i++)d.tick(1)
  assert(!loot.flight);assert(!d.open(box))
 }
 assert(rare>35&&rare<85)
})
test('one consumable or chest per clear, including bomb fallback and hazard',()=>{
 for(let seed=0;seed<500;seed++){
  const d=new Drops();d.bombs=d.keys=0
  for(let i=1;i<=5;i++){
   for(let j=0;j<2;j++)d.clear(i,seed+i,{x:480,y:270},i===2)
   assert.equal(d.list(i).length,1);assert.notEqual(d.list(i)[0].kind,'trinket')
  }
 }
})
