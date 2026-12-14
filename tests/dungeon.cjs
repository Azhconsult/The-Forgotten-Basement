const assert=require('node:assert/strict');
const {dungeon}=require('./core.cjs')(1);
let count=0,max=0;
function near(i){
  return Array.from({length:169},(_,j)=>j).filter(j=>Math.abs(i%13-j%13)+Math.abs((i/13|0)-(j/13|0))===1);
}
for(const [floor,route] of [[1,0],[2,0],[3,1],[3,2],[4,1],[4,2]]){
  for(let seed=0;seed<=1000;seed++){
    const args=[seed,floor,route,seed?100:0],d=dungeon(...args);
    const {rooms,main,secret,sup,ultra,boss}=d;
    assert.equal(JSON.stringify(d),JSON.stringify(dungeon(...args)));
    assert.equal(d.fallback,!seed);
    assert(main.length>=8&&main.length<=14);
    const all=[...main,secret,sup,ultra];
    assert.equal(new Set(all).size,main.length+3);
    assert.equal(Object.keys(rooms).length,all.length);
    for(const id of all){
      assert(id>=0&&id<169&&rooms[id].id===id&&!rooms[id].visited&&!rooms[id].discovered);
      for(const j of rooms[id].doors)assert(near(id).includes(j)&&rooms[j].doors.includes(id));
    }
    const seen=new Set([84]);
    for(const id of seen)for(const j of rooms[id].doors)seen.add(j);
    assert(seen.size===main.length&&main.every(i=>seen.has(i)));
    for(const t of ['shop','treasure','trial','boss','start','SECRET','SUPER_SECRET','ULTRA_SECRET'])
      assert.equal(all.filter(i=>rooms[i].type===t).length,1);
    const safe=new Set([84]);
    for(const i of safe)for(const j of rooms[i].doors)if(!["fight","trial"].includes(rooms[j].type))safe.add(j);
    assert(!safe.has(boss));
    assert.equal(main.filter(i=>["altar","exchange","pact","choice","curse"].includes(rooms[i].type)).length,1);
    const adj=i=>near(i).filter(j=>rooms[j]);
    assert(adj(secret).length>=2&&adj(secret).every(i=>seen.has(i)&&i!==boss));
    assert(adj(sup).length===1&&rooms[adj(sup)[0]].type==='fight');
    assert.equal(adj(ultra).length,0);
    const via=near(ultra).filter(i=>!rooms[i]&&adj(i).length>1&&adj(i).every(j=>j===ultra||seen.has(j)&&j!==boss));
    assert(via.length>=2&&via.length===d.via.length&&via.every(i=>d.via.includes(i)));
    max=Math.max(max,d.attempt);count++;
  }
}
console.log(count,'maps OK, maximum retries',max);
