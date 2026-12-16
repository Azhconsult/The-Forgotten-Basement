import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Bombs,inBlast} from '../src/bombs.ts'
test('fuse, radius boundary, cap, single event',()=>{
 const b=new Bombs(),p={x:0,y:0}
 let n=10,hits=0
 for(let i=0;i<10;i++)b.place(p,0,()=>true,()=>!!n--)
 assert.equal(n,2)
 for(let i=0;i<68;i++)b.tick(()=>hits++)
 assert.equal(hits,0)
 b.tick(()=>hits++)
 assert.equal(hits,8)
 for(let i=0;i<30;i++)b.tick(()=>hits++)
 assert.equal(hits,8);assert.equal(b.active.length,0)
 assert(inBlast(p,{x:88,y:0}));assert(!inBlast(p,{x:88.01,y:0}))
})
