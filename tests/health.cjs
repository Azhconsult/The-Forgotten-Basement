const assert=require("node:assert/strict"),vm=require("node:vm"),core=require("./core.cjs");
const make=vm.runInNewContext("("+core.toString().replace("return {g,step,","return {g,step,hurt,newFloor,equip,spawn,")+ ")");
function take(a,type,room="fight"){
  const {p,room:r}=a.g;
  r.type=room;r.dealt=false;r.cleared=true;
  r.loot=[{x:p.x,y:p.y,type,price:0,id:0}];a.use('KeyF');r.type="start";return !r.loot.length;
}
function hurt(a){a.g.p.inv=0;a.hurt();}
for(let i=0;i<3;i++){
  const {p}=make(1,i).g;
  assert.deepEqual([p.hp,p.maxHp,p.coins,p.keys,p.bombs],[[6,6,0,1,1],[4,4,0,1,1],[6,6,2,1,1]][i]);
}
for(let floor=1;floor<=4;floor++){
  const a=make(5),{p}=a.g;p.hp=4;
  a.newFloor(floor,floor>2?1:0);assert.equal(p.hp,4);
  hurt(a);assert.equal(p.hp,floor<=2?3:2);a.hurt();assert.equal(p.hp,floor<=2?3:2);
}
{
  const a=make(1),{p}=a.g;
  assert(!take(a,"heart"));hurt(a);assert(take(a,"half"));assert.equal(p.hp,6);
  take(a,"blue");take(a,"black");a.spawn("chaser",100,100);
  hurt(a);assert.equal(p.hp,6);assert.equal(a.g.enemies[0].hp,3);
  const resumed=a.restore(a.snapshot());resumed.g.p.inv=0;
  resumed.g.hostile.push({x:p.x,y:p.y,vx:0,vy:0,life:1,r:4});resumed.step(1/60,{});
  assert.equal(resumed.g.enemies.length,0);assert.equal(resumed.g.p.temp[0].hp,2);
  assert.equal(resumed.g.p.hp,6);
  hurt(a);assert.equal(p.temp.length,1);a.g.floor=4;
  hurt(a);assert.equal(p.temp.length,0);assert.equal(p.hp,6);
  take(a,"blueHalf");hurt(a);assert.equal(p.hp,5);
  take(a,"heart");assert.equal(p.hp,6);
}
{
  const a=make(2),{p}=a.g;
  take(a,"blackHalf");a.spawn("chaser",10,10);hurt(a);assert.equal(a.g.enemies[0].hp,3);
  take(a,"blackHalf");take(a,"blackHalf");hurt(a);hurt(a);
  assert(a.g.enemies[0].hp<=0);
}
{
  const a=make(7,1),p=a.g.p;
  assert(take(a,"item","pact"));assert.equal(p.maxHp,2);
  assert(!take(a,"item","pact"));assert(!take(a,"item","altar"));
  take(a,"blue");take(a,"black");assert(take(a,"item","pact"));
  assert.equal(p.maxHp,0);assert.equal(p.hp,0);assert(!take(a,"heart"));
  assert(!take(a,"item","pact"));take(a,"blueHalf");assert(take(a,"item","pact"));
  assert.equal(p.temp[0].hp,1);assert.equal(p.temp.length,1);
  const b=a.restore(a.snapshot());assert.equal(b.g.p.hp,0);assert.equal(b.g.p.temp[0].hp,1);
  hurt(a);assert.equal(a.g.state,"dead");
}
{
  const a=make(1);a.equip(15);assert.equal(a.g.p.maxHp,8);assert.equal(a.g.p.hp,7);
  for(let n=0;n<10;n++)assert(take(a,"blue"));assert(!take(a,"black"));
}
console.log("Red, blue, black and half hearts, black bursts, prices in hearts and saves OK");
const prices=new Set(),coinTotals=[];
for(let seed=1;seed<=500;seed++){
  const a=make(seed),rooms=Object.values(a.g.map.rooms);
  let coins=0;
  for(const r of rooms){
    if(["fight","trial"].includes(r.type))for(const o of r.loot)if(o.type==="coins")coins+=r.type==="trial"?4:2;
    if(r.type==="shop")for(const o of r.loot){
      if(o.type==="item"){
        prices.add(o.price);assert.equal(o.price,[15,15,20,25][a.g.rarity[o.id]]);
      }else assert(o.price>=3&&o.price<=5);
    }
  }
  coinTotals.push(coins);
}
assert.deepEqual([...prices].sort(),[15,20,25]);
console.log("500 shops OK, average coins from first-floor fight and trial rooms",coinTotals.reduce((s,n)=>s+n,0)/coinTotals.length);
for(const id of [19,74]){
  const a=make(3),p=a.g.p;a.equip(id);take(a,"blue");
  a.use("Space");assert(p.charge);assert.equal(p.keys,1);
  p.hp=1;a.use("Space");assert.equal(p.hp,3);assert.equal(p.temp[0].hp,2);
  assert.equal(p.keys,id===74?0:1);assert.equal(p.charge,0);
}
{
  const a=make(4),p=a.g.p;a.spawn("chaser",10,10);
  take(a,"black");assert(take(a,"item","altar"));
  assert.equal(p.hp,6);assert.equal(p.temp.length,0);assert.equal(a.g.enemies[0].hp,3);
}
console.log("Active healing, key cost and sacrifice priority OK");
