const assert=require('node:assert/strict');
const make=require('./core.cjs');
const tick=(a,n=1,keys={})=>{while(n--)a.step(1/60,keys);};
const place=(p,o)=>{p.x=o.x;p.y=o.y;};
function walk(a,id){
  const {g}=a,w=g.walls.find(w=>w.d===id-g.room.id);
  assert(w&&a.canLeave(id));
  place(g.p,w);
  tick(a,1,{[({1:'KeyD','-1':'KeyA',13:'KeyS','-13':'KeyW'})[w.d]]:true});
  assert.equal(g.room.id,id);
}
function visit(a,to){
  const {g}=a,queue=[[g.room.id]],seen=new Set();
  for(const path of queue){
    const i=path.at(-1);
    if(i===to){
      for(const j of path.slice(1)){
        walk(a,j);
        if(g.enemies.length){
          assert(!a.canLeave(g.room.doors[0]));
          for(const e of g.enemies)e.hp=0;
          tick(a);
          for(const e of g.enemies)e.hp=0;
          tick(a);
          assert(g.room.cleared);
        }
      }
      return;
    }
    seen.add(i);
    for(const j of g.map.rooms[i].doors)if(!seen.has(j))queue.push([...path,j]);
  }
  assert.fail('No path');
}
function pick(a,i,extra={}){
  const {g}=a;
  g.room.loot.unshift({type:'item',id:i,x:g.p.x,y:g.p.y,...extra});a.use('KeyF');
}
function wall(a,id){
  const {g}=a,w=g.walls.find(w=>w.d===id-g.room.id);
  place(g.p,w);tick(a);return w;
}
for(const type of ['secret','sup']){
  const a=make(208),{g}=a,{map:m,p}=g,id=m[type],others=m.near(id).filter(j=>m.main.includes(j));
  assert(!m.rooms[id].discovered);
  p.bombs=3;const old=g.room.doors.slice();a.use('KeyE');tick(a,70);
  assert.equal(p.bombs,2);assert.deepEqual(old,g.room.doors);
  visit(a,others[0]);wall(a,id);a.use('KeyE');tick(a,70);assert(m.rooms[id].discovered);
  walk(a,id);
  const n=g.room.loot.length;
  place(p,g.room.loot[0]);p.hp=3;a.use('KeyF');a.use('KeyF');
  assert(g.room.loot.length<n);
  const left=JSON.stringify(g.room.loot);
  if(others.length>1){wall(a,others[1]);a.use('KeyE');tick(a,70);}
  walk(a,others.at(-1));walk(a,id);assert.equal(JSON.stringify(g.room.loot),left);
}
let battles=0;
for(let seed=1;seed<=20;seed++){
  const a=make(seed),{g}=a,{map:m,p}=g;
  assert(!m.rooms[m.ultra].discovered);
  const i=m.via[0],j=m.near(i).find(j=>m.main.includes(j));
  pick(a,18);p.shards=1;a.use('Space');a.use('KeyQ');assert.equal(p.charge,4);assert.equal(p.shards,1);
  visit(a,j);wall(a,i);a.use(seed%2?'KeyQ':'Space');
  assert.equal(p.charge,seed%2?4:0);assert.equal(p.shards,seed%2?0:1);
  assert(!m.rooms[m.ultra].discovered);
  walk(a,i);
  const n=g.enemies.length;if(n)battles++;
  assert(m.rooms[m.ultra].discovered);walk(a,m.ultra);
  assert(g.room.loot[0].id>=32);place(p,g.room.loot[0]);a.use('KeyF');
  walk(a,i);assert.equal(g.enemies.length,n);walk(a,m.ultra);
  assert.equal(g.room.loot.length,0);assert(g.room.rewardClaimed);
}
assert(battles>0);
for(const route of [1,2]){
  const a=make(100),{g}=a;
  for(let f=1;f<=4;f++){
    assert.equal(g.floor,f);visit(a,g.map.boss);assert(g.room.cleared);
    if(f<4){place(g.p,a.stairs()[f===2?route-1:0]);a.use('KeyF');}
  }
  assert.equal(g.state,'won');assert.equal(g.route,route);
  assert(g.seen.includes(g.prize)&&g.room.rewardClaimed&&!g.room.loot.length);
}
{
  const a=make(8),{g}=a,{p}=g;
  for(let i=0;i<g.items.length;i++){
    const before=JSON.stringify(p.stats);pick(a,i);
    if(!g.items[i][3]&&![15,23,63].includes(i))assert.notEqual(before,JSON.stringify(p.stats));
  }
  const add=x=>g.enemies.push({x,y:197,r:11,hp:10000,max:10000,air:0,age:0,speed:0,cd:99});
  add(400);add(475);add(550);
  tick(a,40,{ArrowRight:true});assert(g.enemies.every(e=>e.hp<10000&&e.poison>0&&e.slow>0));
  for(let t=0;t<3600;t++){
    tick(a,1,{ArrowRight:true});
    assert(g.fx.length<=100&&g.bullets.length<=100&&g.hostile.length<=60);
  }
  assert.equal(g.state,'playing');
}
{
  const a=make(1),{g}=a;
  tick(a,30,{KeyD:true,ArrowDown:true,ArrowRight:true});
  assert(g.p.x>380&&g.bullets[0].angle===0&&g.p.shards===1);
  g.p.hp=1;g.p.inv=0;a.use('KeyE');tick(a,80);assert.equal(g.state,'dead');
  const end=g.elapsed;tick(a,60);assert.equal(g.elapsed,end);
}
console.log('Room mechanics, both route transitions, inventory, effects and caps OK');
{
  const a=make(113),{g}=a,{p}=g;
  const shop=g.map.main.find(i=>g.map.rooms[i].type==='shop');
  visit(a,shop);
  const items=g.room.loot,offer=items[0],n=items.length;
  place(p,offer);p.coins=0;a.use('KeyF');assert.equal(items.length,n);
  p.coins=30;a.use('KeyF');assert.equal(p.coins,15);assert.equal(items.length,n-1);
  a.use('KeyF');assert.equal(p.coins,15);
  const shard=items.find(o=>o.type==='shards'),cost=a.price(shard);
  place(p,shard);a.use('KeyF');assert.equal(p.coins,15-cost);assert.equal(p.shards,1);
  const treasure=g.map.main.find(i=>g.map.rooms[i].type==='treasure');
  visit(a,treasure);
  const chest=g.room.loot.find(o=>o.type==='chest');
  p.keys=0;place(p,chest);a.use('KeyF');assert.equal(chest.type,'chest');
  p.keys=1;a.use('KeyF');assert.equal(p.keys,0);assert.notEqual(chest.type,'chest');
}
{
  const a=make(1),{g}=a,{p}=g;
  pick(a,18);p.charge=0;
  let before=g.clears;
  for(const id of g.map.main){
    visit(a,id);
    assert.equal(p.charge,Math.min(4,g.clears-before));
  }
  assert.equal(p.charge,4);p.charge=0;
  for(const id of g.map.main)visit(a,id);
  assert.equal(p.charge,0);
  pick(a,19);p.hp=2;a.use('Space');assert.equal(p.hp,4);assert.equal(p.charge,0);
  pick(a,20);a.use('Space');assert.equal(p.charge,2);
}
{
  const a=make(5),{g}=a,{p}=g;
  for(let i=0;i<20;i++)pick(a,21);
  for(let i=0;i<3;i++)pick(a,17);
  for(let i=0;i<4;i++)pick(a,10);
  for(let n=0;n<3600;n++){
    tick(a,1,{ArrowRight:true});
    assert(g.bullets.length<=100&&g.fx.length<=100);
  }
  tick(a,500);assert.equal(g.bullets.length,0);
}
console.log('Economy, recharge and projectile lifetime OK');

// Regression: a nearby pedestal or uncollectable heart must not block resources.
{
  const a=make(4),{g}=a,p=g.p;
  g.room.loot=[
    {type:"item",id:0,x:320,y:195,price:0},
    {type:"heart",x:320,y:195,price:0},
    {type:"coins",x:322,y:195,price:0}
  ];
  a.step(1/60,{});
  assert.equal(p.coins,2);
  assert.deepEqual(g.room.loot.map(o=>o.type),["item","heart"]);
  g.room.loot=[
    {type:"item",id:0,x:345,y:195,price:0},
    {type:"item",id:1,x:320,y:195,price:0}
  ];
  a.use("KeyF");
  assert.deepEqual(p.bag,[1]);
  assert.equal(g.room.loot[0].id,0);
  // Choice rooms must still require explicit selection.
  g.room.type="choice";g.room.dealt=false;
  g.room.loot=[{type:"coins",x:p.x,y:p.y,price:0},{type:"keys",x:p.x+5,y:p.y,price:0}];
  a.step(1/60,{});assert.equal(g.room.loot.length,2);
  a.use("KeyF");assert.equal(g.room.loot.length,0);
}
console.log("Nearest interaction, automatic resource pickup and explicit choice OK");
