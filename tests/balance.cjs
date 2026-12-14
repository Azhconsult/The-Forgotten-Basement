const assert=require("node:assert/strict"),vm=require("node:vm"),core=require("./core.cjs");
const make=vm.runInNewContext("("+core.toString().replace("return {g,step,","return {g,step,newFloor,equip,spawn,projectiles,impact,volley,updateEnemy,")+ ")");
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" vs "+b);
function target(a,x=480,y=195){
  a.spawn("chaser",x,y);
  const e=a.g.enemies.at(-1);e.max=e.hp=1000;e.speed=0;return e;
}
const strong=[0,1,3,4,5,6,7,8,9,10,11,12,35,36,37,38,39,42,45,68,72];
for(let h=0;h<3;h++){
  const a=make(5,h),{g}=a;
  close(g.p.stats.damage,[1.35,2,1.1][h]*.8);
  const e=target(a);a.equip(14);
  a.step(1/60,{ArrowRight:true});
  close(g.p.cd,.23/.9);close(g.p.petCd,2*.23/.9);
  const bullet=g.bullets.find(b=>b.pet);
  close(bullet.damage,1.35*.8/4);
  strong.forEach(a.equip);
  const b=a.restore(a.snapshot()),before=bullet.angle;
  for(let i=0;i<38;i++){a.step(1/60,{});b.step(1/60,{});}
  assert.equal(a.snapshot(),b.snapshot());close(bullet.angle,before);
  assert(!e.poison&&!e.slow);
}
for(const id of [14,34,47,52,71,77]){
  const a=make(42,1),{g}=a;
  const e=target(a),other=target(a,510);
  strong.forEach(a.equip);a.equip(id);if(id===47)a.use('Space');
  a.step(1/60,{});
  assert.equal(g.bullets.length,[34,47,77].includes(id)?2:1);
  const b=g.bullets[0];
  assert.equal(b.pet,id);assert.equal(b.r,3);close(b.life,316.5);assert(!b.bounce);
  const n=g.bullets.length;
  a.impact(b,e);close(e.hp,999.73);assert(!e.poison&&!e.slow&&!b.life);
  close(other.hp,id===77?999.865:1000);
  assert.equal(g.bullets.length,n+(id===71?2:0));
  if(id===71){
    a.impact(g.bullets[n],other);close(other.hp,1000-.27*.4);
    assert.equal(g.bullets.length,n+2);
  }
}
{
  const a=make(3),{g}=a;strong.forEach(a.equip);
  for(let i=0;i<5;i++)a.equip(13);
  const e=target(a,353);e.r=70;
  g.hostile.push({x:353,y:195,vx:0,vy:0,life:2,r:4});
  a.projectiles(0);assert(!g.hostile.length);close(e.hp,999.6);
  g.elapsed=.49;a.projectiles(0);close(e.hp,999.6);
  g.elapsed=.5;a.projectiles(0);close(e.hp,999.2);
  assert(!g.bullets.length&&!e.poison&&!e.slow);
}
console.log("Hero stats, independent pets and allies, isolated secondary hits, orbital cooldown and blocking OK");
// Count obtainable rewards, not both sides of a mutually exclusive choice.
let items=0,trial=0,rare=0,fights=0,chestItems=0,above=0;
for(let seed=1;seed<=2000;seed++){
  const a=make(seed,0,[0,6,8,14,15]),{g}=a;
  let free=0;
  for(const r of Object.values(g.map.rooms)){
    const full=r.loot.filter(o=>o.type==="item");
    const nested=r.loot.filter(o=>o.inside==="item");
    if(["treasure","boss"].includes(r.type)){
      assert.equal(full.length,1);assert(!nested.length);assert.equal(full[0].price,0);
      if(g.rarity[full[0].id]>=2)rare++;
    }
    if(r.type==="fight"){fights++;assert(!full.length);chestItems+=nested.length;}
    if(r.type==="trial"){assert(r.loot.some(o=>o.type==="coins"));trial+=full.length;}
    if(r.type==="choice")assert(full.length===0||full.length===2);
    if(["treasure","trial","boss","fight","choice"].includes(r.type))
      free+=r.type==="choice"?Number(full.length>0):full.length+nested.length;
  }
  items+=free;if(free>2)above++;
}
assert(trial>190&&trial<310&&rare>0&&rare<400&&chestItems/fights<.01);
assert(items/2000<2.3&&above<500);
console.log("2000 first floors", {items,trial,rare,fights,chestItems,above});
let last={speed:0,velocity:0,cd:0,hp:0,boss:0};
for(let floor=1;floor<=4;floor++){
  const a=make(5),{g}=a;a.newFloor(floor,floor>2?1:0);
  a.spawn("chaser",100,195);
  const e=g.enemies[0],cd=e.cd;
  a.updateEnemy(e,.01);a.volley(e,0);
  const step={speed:e.x-100,velocity:g.hostile[0].vx,cd:cd-e.cd,hp:e.max,
    boss:Math.min(...g.guardians[g.zone].map(id=>g.bosses[id][1]))};
  for(const k of Object.keys(last))assert(step[k]>last[k],k);
  last=step;
  strong.forEach(a.equip);a.spawn("chaser",100,195);close(g.enemies[1].max,e.max);
  for(const id of g.guardians[g.zone]){
    g.bossId=id;a.spawn("boss",200,195);
    const boss=g.enemies.at(-1);close(boss.max,g.bosses[id][1]);
    boss.hp=boss.max*.45;boss.turn=1;boss.cd=0;g.hazards.length=0;
    a.updateEnemy(boss,.01);
    if(floor>=3)assert(g.hazards.some(z=>z.kind==='pool'&&z.delay===1));
  }
}
console.log("Floor attack progression and health independent of player upgrades OK");
