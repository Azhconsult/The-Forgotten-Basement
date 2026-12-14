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
