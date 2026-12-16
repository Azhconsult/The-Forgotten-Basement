import {test} from 'node:test'
import assert from 'node:assert/strict'
import {HubWorld,RETURN_GATE,GATE} from '../src/hub-world.ts'
import {fresh,buyBomb,valid} from '../src/guild.ts'
test('city: no interaction bypass, distance cutoff, fuse, physical threshold',()=>{
 const w=new HubWorld(),s=fresh()
 w.change('city',RETURN_GATE)
 for(let i=0;i<5;i++)buyBomb(s)
 assert.equal(s.coins,11);assert.equal(s.cityBombs,3)
 assert(valid(s))
 w.key('w',true)
 for(let i=0;i<60;i++)w.step()
 w.interact();assert(!w.prisonOpen);assert(w.pos.y>GATE.y)
 for(const dist of [89,88]){
  w.bombs.place({x:GATE.x,y:GATE.y+dist+12},4,()=>true,()=>!!s.cityBombs--)
  for(let i=0;i<68;i++)assert(!w.advanceBombs())
  assert.equal(w.advanceBombs(),dist===88)
 }
 for(let i=0;i<12;i++)w.step()
 assert(w.entering())
})
