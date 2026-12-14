const assert=require("node:assert/strict"),make=require("./core.cjs");
const plans=new Set(),distinct=new Set();
for(let seed=1;plans.size<40&&seed<=500;seed++){
  const {g}=make(seed);
  for(const r of Object.values(g.map.rooms)){
    if(r.template===undefined||plans.has(r.template))continue;
    plans.add(r.template);distinct.add(JSON.stringify(r.blocks));
    // Flood-fill a conservative grid (all traps and destructibles counted as solid).
    const queue=[[320,197]],seen=new Set(["320,197"]);
    for(const [x,y] of queue)for(const [a,b] of [[x+10,y],[x-10,y],[x,y+10],[x,y-10]]){
      const k=a+","+b;
      if(a<36||a>604||b<70||b>324||seen.has(k))continue;
      if(r.blocks.some(o=>Math.abs(a-o.x)<27&&Math.abs(b-o.y)<27))continue;
      seen.add(k);queue.push([a,b]);
    }
    for(const o of [...g.walls,...r.loot])assert(queue.some(([x,y])=>Math.hypot(x-o.x,y-o.y)<20));
  }
}
assert.equal(plans.size,40);assert.equal(distinct.size,40);
console.log("40 distinct rooms: all door and loot approaches reachable");
