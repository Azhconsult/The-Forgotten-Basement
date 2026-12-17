import test from 'node:test'
import assert from 'node:assert/strict'
import {keeperHurtbox,morelHurtbox,keeperSegmentEntry,targetCenterY,targetRadius} from '../src/keeper-hurtbox.js'
test('morel cap collision extends laterally without altering keeper or ordinary target',()=>{
 const t={x:480,y:310,keeperHurtbox:morelHurtbox},k={...t,keeperHurtbox:true}
 assert.equal(targetCenterY(t),245);assert.equal(targetRadius(t,540,245),62)
 assert.notEqual(keeperSegmentEntry(t,538,245,538,245),null)
 assert.equal(keeperSegmentEntry(k,538,245,538,245),null)
 assert.equal(keeperSegmentEntry(t,480,310,480,310),null)
 assert.equal(keeperHurtbox.rx,52);assert.equal(targetRadius({x:0,y:0},1,1),20)
})
