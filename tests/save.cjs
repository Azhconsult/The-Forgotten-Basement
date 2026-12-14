const assert=require('node:assert/strict'),make=require('./core.cjs');
function tick(a,n,k={}){while(n--)a.step(1/60,k);}
const fresh=make(1);
for(let id=0;id<3;id++){
  const a=make(1,id,[0,6,8]),{g}=a;
  assert.equal(g.p.hp,[6,4,6][id]);
  tick(a,72,{KeyS:true});assert(g.enemies.length);
  tick(a,20,{ArrowDown:true});a.use('KeyE');
  assert(g.bombs.length&&g.bullets.length);
  const raw=a.snapshot(),b=fresh.restore(raw);
  assert.equal(b.snapshot(),raw);assert.equal(b.g.enemies,b.g.room.mobs);
  assert.equal(b.g.room,b.g.map.rooms[b.g.room.id]);
  for(let j=0;j<90;j++){
    const k=j<35?{KeyD:true,ArrowDown:true}:{ArrowLeft:true};
    tick(a,1,k);tick(b,1,k);
  }
  assert.equal(a.snapshot(),b.snapshot());
  assert.throws(()=>fresh.restore(raw.slice(0,-10)));
  assert.throws(()=>fresh.restore(raw.replace("heroId","heroXX")));
}
for(const raw of ["null","{}","[]","bad json",'{"version":2}'])assert.throws(()=>fresh.restore(raw));
const a=make(4);tick(a,126,{KeyA:true});a.use('KeyE');tick(a,68,{KeyD:true});
assert(a.canLeave(83));const b=fresh.restore(a.snapshot());assert(b.canLeave(83));
tick(b,100,{KeyA:true});assert(b.earned().includes(6));
b.use('F8');const c=fresh.restore(b.snapshot());
assert(c.g.assisted&&c.earned().length===0);
console.log("Save integrity, hero stats, deterministic mid-combat resume, secret doors, F8 OK");
// Exercise the format checks separately from the checksum.
function editedSnapshot(version,edit){
  const data=JSON.parse(JSON.parse(fresh.snapshot()).data);
  edit(data);
  const str=JSON.stringify(data);
  let hash=2166136261;
  for(let i=0;i<str.length;i++)hash=Math.imul(hash^str.charCodeAt(i),16777619);
  return JSON.stringify({version,hash:hash>>>0,data:str});
}
const old=fresh.restore(editedSnapshot(2,d=>{
  delete d.p.temp;d.p.hp=5;d.p.maxHp=7;
  for(const r of Object.values(d.rooms))if(r.type==='shop')for(const o of r.loot)o.price=2;
}));
assert.equal(old.g.p.hp,10);assert.equal(old.g.p.maxHp,14);assert.equal(old.g.p.temp.length,0);
assert.equal(JSON.parse(old.snapshot()).version,3);
for(const o of Object.values(old.g.map.rooms).find(r=>r.type==='shop').loot)
  assert.equal(o.price,o.type==='item'?[15,15,20,25][old.g.rarity[o.id]]:({heart:4,bombs:3,keys:4,shards:5})[o.type]);
for(const bad of [{hp:1.5},{hp:0},{hp:7},{maxHp:7},{temp:[{type:'red',hp:2,full:true}]},
  {temp:[{type:'black',hp:2,full:false}]},{temp:[{type:'blue',hp:.5,full:false}]}])
  assert.throws(()=>fresh.restore(editedSnapshot(3,d=>Object.assign(d.p,bad))));
console.log("Legacy health and shop migration, invalid half-heart states OK");
