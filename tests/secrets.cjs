const make=require('./core.cjs'),assert=require('node:assert/strict');
function step(a,n,k={}){for(let i=0;i<n;i++)a.step(1/60,k);}
for(const [boost,distance,opens] of [[false,68,true],[false,69,false],[true,88,true],[true,89,false]]){
  const a=make(4),{g}=a,{p}=g;
  assert.equal(g.map.secret,83);
  if(boost){g.room.loot.push({x:p.x,y:p.y,type:'item',id:23});a.use('KeyF');}
  p.x=26+distance;
  a.use('KeyE');step(a,66,{KeyD:true});step(a,3);
  assert.equal(a.canLeave(83),opens);
  if(opens){step(a,145,{KeyA:true});assert.equal(g.room.type,'SECRET');}
}
console.log('Seed 4: west wall, radius 68 / 88 OK');
