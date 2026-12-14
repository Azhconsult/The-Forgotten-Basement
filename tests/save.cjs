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
