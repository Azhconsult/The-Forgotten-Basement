import test from 'node:test'
import assert from 'node:assert/strict'
import {keeperSegmentEntry,targetCenterY,targetRadius} from '../src/keeper-hurtbox.js'
import {orangeCapPixel} from '../src/arena-orange-palette.js'
test('keeper projected body and cap accept hits; empty ground and margins do not',()=>{
 const t={x:480,y:310,keeperHurtbox:true}
 for(const [x,y,hit] of [[480,190,true],[480,205,true],[480,290,true],[525,245,true],[480,310,false],[540,245,false],[420,245,false]])
  assert.equal(keeperSegmentEntry(t,x,y,x,y)!==null,hit)
 assert.notEqual(keeperSegmentEntry(t,300,245,660,245),null)
 assert.equal(keeperSegmentEntry(t,300,160,660,160),null)
 assert.equal(targetRadius({x:0,y:0},1,1),20)
 assert.equal(targetCenterY({y:50}),24)
})
test('orange cap chroma is increased even for grey midtones; outlines unchanged',()=>{
 for(const c of [[150,150,150],[145,50,175],[185,110,220],[110,105,100]]){
  const [r,g,b]=orangeCapPixel(...c);assert.ok(r>g&&g>b&&r-b>75)
 }
 assert.deepEqual(orangeCapPixel(12,9,10),[12,9,10])
})
