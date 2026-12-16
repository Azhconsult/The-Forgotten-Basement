import {test} from 'node:test'
import assert from 'node:assert/strict'
import {HubWorld,maps,passable,CITY_SCALE,CITY_WALK,CITY_MOUNT,STAIR,animationFrame} from '../src/hub-world.ts'
function walk(w,k,n){w.key(k,true);for(let i=0;i<n;i++)w.step();w.key(k,false)}
test('city river cannot be crossed outside bridges; both bridges and stairs are traversable',()=>{
 const w=new HubWorld();w.change('city',{x:1200,y:1120});walk(w,'w',200);assert(w.pos.y>1060)
 for(const x of [620,1780]){w.change('city',{x,y:1120});walk(w,'w',200);assert(w.pos.y<910)}
 w.change('city',{x:1200,y:510});walk(w,'w',90);assert(w.pos.y<385)
})
test('real paths reach every feature and every zone on all maps',()=>{
 for(const [area,m] of Object.entries(maps)){
  const s=20,queue=[m.spawn],seen=new Set()
  const id=p=>Math.round(p.x/s)+','+Math.round(p.y/s)
  seen.add(id(m.spawn))
  for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of [[s,0],[-s,0],[0,s],[0,-s]]){const q={x:p.x+dx,y:p.y+dy};if(!seen.has(id(q))&&passable(area,q)){seen.add(id(q));queue.push(q)}}}
  for(const f of m.features)assert(queue.some(p=>Math.hypot(p.x-f.x,p.y-f.y)<=66),area+':'+f.id)
 }
})
test('interior and outdoor route round trip, locked prison, bounded camera',()=>{
 const w=new HubWorld();w.change('city',{x:1200,y:345});assert.equal(w.interact().kind,'lodge');assert.equal(w.area,'lodge')
 w.change('lodge',{x:480,y:485});w.interact();assert.equal(w.area,'city')
 w.change('city',{x:2015,y:1415});assert.equal(w.interact().kind,'prison');assert.equal(w.area,'city')
 w.change('city',{x:1200,y:1405});w.interact();assert.equal(w.area,'woodland')
 walk(w,'d',970);assert(w.pos.x>1700)
 assert.equal(w.interact()?.kind,'dungeon');assert.equal(w.area,'woodland')
 assert.deepEqual(w.camera(),{x:960,y:255})
})

test('both avenues stay clear between the gate square, river and upper terrace',()=>{
 for(const x of [620,1780]){
  for(let y=520;y<=1320;y+=2)assert(passable('city',{x,y}),x+','+y)
  for(const y of [520,1320])for(let i=Math.min(x,1200);i<=Math.max(x,1200);i+=2)
   assert(passable('city',{x:i,y}),i+','+y)
 }
 assert(!passable('city',{x:1200,y:1180}))
 assert(passable('city',{x:1200,y:1405}))
})

test('city zoom, staircase opening, mount speed and dismount are isolated from combat',()=>{
 const w=new HubWorld();w.change('city',{x:1200,y:1320})
 assert.equal(CITY_SCALE,1.25)
 assert.equal(STAIR.width,180);assert(STAIR.top<385&&STAIR.bottom>470)
 assert.equal(w.camera().x,1200-480/CITY_SCALE)
 const start=w.pos.x;walk(w,'d',60);assert(Math.abs(w.pos.x-start-CITY_WALK)<.01)
 w.change('city',{x:1200,y:1320});assert(w.toggleMount());walk(w,'d',60);assert(Math.abs(w.pos.x-start-CITY_MOUNT)<.01)
 w.change('city',{x:1200,y:1405});w.toggleMount();assert.equal(w.interact().kind,'exit');assert(!w.mounted);assert(!w.toggleMount())
 w.change('lodge');assert(!w.toggleMount())
 const before=w.elapsed;w.step();assert(w.elapsed>before)
 assert.deepEqual([0,.125,.25,.375,.5].map(t=>animationFrame(t,8)),[0,1,2,3,0])
})
