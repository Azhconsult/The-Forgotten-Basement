import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGuardian,tickGuardian,hurtGuardian,claimGuardianReward,guardianFrame,direction,ATTACKS} from './boss-rules.mjs';
const run=(s,p,n)=>Array.from({length:n},()=>tickGuardian(s,p)).flat();
const p={x:480,y:370};
function start(s,attack){s.attack=attack;s.state='windup';s.ticks=ATTACKS[attack].windup;s.aim=Math.PI/2;s.hit=false;s.targets=[{...p}];}
test('all 8 directions',()=>assert.deepEqual(Array.from({length:8},(_,i)=>direction(i*Math.PI/4)),['e','se','s','sw','w','nw','n','ne']));
test('telegraph precedes damage for all attacks',()=>{for(const attack of Object.keys(ATTACKS)){const s=newGuardian();start(s,attack);const events=run(s,p,ATTACKS[attack].windup);assert.equal(events.filter(x=>x.type==='damage').length,0);assert.equal(s.state,'active');}});
test('one damage event at most per attack',()=>{for(const attack of Object.keys(ATTACKS)){const s=newGuardian();start(s,attack);const events=run(s,p,ATTACKS[attack].windup+ATTACKS[attack].active);assert.equal(events.filter(x=>x.type==='damage').length,1);}});
test('sidestep avoids sweep and roots',()=>{for(const attack of ['sweep','roots']){const s=newGuardian();start(s,attack);const events=run(s,{x:250,y:270},ATTACKS[attack].windup+1);assert.equal(events.filter(x=>x.type==='damage').length,0);}});
test('half-health shift and death are independent; reward once',()=>{const s=newGuardian();hurtGuardian(s,30);assert.equal(tickGuardian(s,p)[0].type,'phaseShift');assert.equal(s.phase,2);hurtGuardian(s,30);assert.equal(claimGuardianReward(s),false);assert.equal(run(s,p,89).some(e=>e.type==='defeated'),false);assert.equal(tickGuardian(s,p)[0].type,'defeated');assert.equal(claimGuardianReward(s),true);assert.equal(claimGuardianReward(s),false);assert.deepEqual(tickGuardian(s,p),[]);assert.match(guardianFrame(s),/^fallen-/);});
test('charge remains in valid world bounds',()=>{const s=newGuardian(480,460);start(s,'charge');run(s,p,84);assert.ok(s.y<=476&&s.y>=64);});
test('invalid damage does not mutate',()=>{const s=newGuardian();assert.equal(hurtGuardian(s,NaN),false);assert.equal(hurtGuardian(s,-1),false);assert.equal(s.hp,s.maxHp);});
