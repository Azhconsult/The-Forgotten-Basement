import {test} from 'node:test'
import assert from 'node:assert/strict'
import {FixedClock} from '../src/core.ts'
test('60Hz, pause, capped catch-up',()=>{
 let ticks=0
 const c=new FixedClock(),step=()=>ticks++
 for(let i=0;i<120;i++)c.advance(1000/120,step)
 assert.equal(ticks,60)
 c.paused=true;c.advance(5000,step);assert.equal(ticks,60)
 c.paused=false;c.advance(5000,step);assert.equal(ticks,66)
})
