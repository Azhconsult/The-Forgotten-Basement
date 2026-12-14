const assert=require("node:assert/strict"),vm=require("node:vm");
const core=require("./core.cjs");
// Inject fixture entry points into a test-only copy of the actual game closure.
const make=vm.runInNewContext("("+core.toString().replace("return {g,step,","return {g,step,enter,newFloor,equip,spawn,")+ ")");
const a=make(3),{g}=a;
const tick=(a,n,k={})=>{while(n--)a.step(1/60,k);};
assert.equal(new Set(g.items.map(x=>x[0])).size,80);
assert.equal(new Set(Object.values(g.pools).flat()).size,80);
assert.equal(g.badges.length,20);
assert.equal(new Set(g.population.flat()).size,24);
const phase=new Set(),roles=new Set(),curses=new Set(),drops=new Set();
for(let seed=1;seed<=80;seed++){
  const a=make(seed,0,[0,6,8,14,15]),{g}=a,{p}=g;
  for(const [floor,route] of [[1,0],[2,0],[3,1],[3,2],[4,1],[4,2]]){
    a.newFloor(floor,route);
    curses.add(g.curse);
    const m=g.map,rooms=Object.values(m.rooms);
    for(const r of rooms)for(const o of r.loot)if(o.type==="item")drops.add(o.id);
    const r=rooms.find(r=>["altar","pact","curse","choice","exchange"].includes(r.type));
    if(!roles.has(r.type)){
      roles.add(r.type);a.enter(r.id);p.keys=2;p.hp=p.maxHp=6;g.curse=0;
      const o=r.loot[0],before=p.bombs;p.x=o.x;p.y=o.y;a.use("KeyF");
      assert(r.dealt&&r.rewardClaimed);
      if(r.type==="exchange")assert.equal(p.bombs,before+2);
      if(r.type==="curse")assert(g.curse>0);
      if(r.type==="altar")assert.equal(p.hp,4);
      if(r.type==="pact")assert.equal(p.maxHp,4);
      assert.equal(r.loot.length,0);
    }
    a.enter(m.boss);
    const e=g.enemies[0];assert(g.guardians[g.zone].includes(e.variant));
    if(phase.has(e.variant))continue;
    p.inv=99;phase.add(e.variant);
    tick(a,300);assert(e.turn>=2);
    const n=e.turn;e.hp=e.max*.45;tick(a,450);
    assert(e.turn>=n+3&&g.hostile.length<=60&&g.hazards.length<=24);
  }
}
assert.equal(phase.size,12);assert.equal(curses.size,6);assert.equal(roles.size,5);
for(const id of [75,76,77,78,79])assert(drops.has(id));
for(const kind of new Set(g.population.flat())){
  const a=make(7),{g}=a;g.p.inv=99;a.spawn(kind,180,180);tick(a,420);
  assert(g.enemies.every(e=>Number.isFinite(e.x+e.y)));
}
for(const ids of [[35,36,37],[38,39,42],[11,35,37,39,50],[40,41,46,57],[51,55,67,77]]){
  const a=make(7),{g}=a;ids.forEach(a.equip);g.p.inv=99;
  a.spawn("chaser",410,197);g.enemies[0].hp=1000;
  tick(a,90,{ArrowRight:true});assert(g.enemies[0].hp<1000);
  assert(g.bullets.length<=100&&g.fx.length<=100);
}
{
  const a=make(4),{g}=a;a.equip(48);a.use("Space");assert(a.canLeave(g.map.secret));
  g.p.coins=3;a.equip(49);a.use("Space");assert.equal(g.p.coins,1);
  a.equip(47);a.use("Space");assert(g.p.allies>0);tick(a,730);assert(!g.p.allies);
}
console.log("All 12 bosses in two phases, 24 enemies, 80 items, unlocks, specials, curses and synergies OK");
