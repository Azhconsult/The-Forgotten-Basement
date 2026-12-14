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
// Three reproducible walkthroughs. No state edits.
{
  const a=make(4);step(a,130,{KeyA:true});a.use('KeyE');
  step(a,72,{KeyD:true});step(a,82,{KeyA:true});
  assert.equal(a.g.room.type,"SECRET");
}
{
  const a=make(2);step(a,130,{KeyD:true});assert.equal(a.g.p.shards,1);
  a.use('KeyQ');step(a,1,{KeyD:true});assert.equal(a.g.room.type,"red");
  assert(a.canLeave(a.g.map.ultra));step(a,252,{KeyD:true});
  assert.equal(a.g.room.type,"ULTRA_SECRET");
}
{
  const a=require("./run.cjs")(2,1,a=>a.g.room.id===97&&a.g.room.cleared);
  assert(a.g);
  const p=a.g.p;
  for(let i=0;i<240;i++){
    const dx=p.x-320,dy=p.y-197;
    step(a,1,{KeyA:dx>1.3,KeyD:dx< -1.3,KeyW:dy>1.3,KeyS:dy< -1.3});
  }
  step(a,70,{KeyS:true});a.use('KeyE');step(a,69,{KeyW:true});step(a,75,{KeyS:true});
  assert.equal(a.g.room.type,"SUPER_SECRET");
}
console.log("Keyboard-only visits to all three secret types OK");
