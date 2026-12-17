import test from 'node:test'
import assert from 'node:assert/strict'
import {MorelMotion,morelPose,morelKeys} from '../src/morel-motion.js'
import {ATTACKS,newGuardian,tickGuardian,hurtGuardian} from '../art/dungeon-003/guardian/boss-rules.mjs'
const angles=Array.from({length:8},(_,i)=>i*Math.PI/4)
test('all attack curves return to the same rest, with finite continuous samples',()=>{
 for(const name of Object.keys(ATTACKS)){
  assert.deepEqual(morelPose(name,0).slice(1),morelPose(name,2).slice(1))
  for(const key of morelKeys[name])assert.ok(morelPose(name,key[0]).every((v,i)=>Math.abs(v-key[i])<1e-8))
  for(let i=0;i<=2000;i++)assert.ok(morelPose(name,i/1000).every(Number.isFinite))
 }
 assert.notEqual(morelPose('sweep',1)[3],morelPose('sweep',1)[5])
})
test('real controller events unchanged and eight angles deterministic',()=>{
 for(const a of angles){
  const run=withArt=>{const s=newGuardian(480,295,99),boss={s,variant:{speed:1.32}},m=new MorelMotion(s),events=[]
   for(let i=0;i<1400;i++){const p={x:480+Math.cos(a+(i>=700?Math.PI:0))*175,y:295+Math.sin(a+(i>=700?Math.PI:0))*110};if(i===1000)hurtGuardian(s,50);if(i===1300)hurtGuardian(s,100);events.push(...tickGuardian(s,p));if(withArt)m.update(boss)}
   assert.ok(s.defeated);return {events,s,pose:m.pose,row:m.row}
  };const a0=run(false),a1=run(true),a2=run(true);assert.deepEqual(a1.events,a0.events);assert.deepEqual(a1.s,a0.s);assert.deepEqual(a1,a2)
 }
})
test('planted foot stays at world position while other swings; turn converges',()=>{
 const s=newGuardian(0,0,99),boss={s},m=new MorelMotion(s);s.aim=-Math.PI*.75
 for(let i=0;i<120;i++){const prev=m.legs.feet.map(f=>({...f}));s.x+=1.2;s.y+=.4;m.update(boss);assert.ok(m.legs.feet.some((f,j)=>f.x===prev[j].x&&f.y===prev[j].y));assert.ok(m.legs.feet.every(f=>Number.isFinite(f.z)&&f.z>=0))}
 assert.equal(m.row,5);assert.ok(m.dust.length<=18)
})
