const assert=require('node:assert/strict'),load=require('./canvas.cjs'),fs=require('fs')
process.chdir(__dirname)
load('preview.html').then(({ev,nodes,step,key})=>{
 const stats=ev(`() => {
  const count=[0,0,0,0,0,0]
  for(let seed=1;seed<=10000;seed++){
   const L=regionLoot(seed),b=regionLoot(seed),ids=new Set()
   for(const source of ['treasure','shop','boss']){
    const o=L.reserve(source)
    if(L.reserve(source)!==o||o.id!==b.reserve(source).id||o.quality>o.requested||ids.has(o.id))throw Error(seed)
    if(source==='treasure')count[o.quality]++
    if(o.quality)ids.add(o.id)
    if(L.claim(source,()=>false)||!L.claim(source,()=>true)||L.claim(source,()=>true))throw Error(seed)
   }
   if(L.count()!==3||L.reserve('ordinary'))throw Error(seed)
  }
  const capped=regionLoot(1,Array(14).fill(0).map((_,i)=>String(i)))
  capped.reserve('boss')
  if(capped.claim('boss',()=>true))throw Error('cap')
  const empty=regionLoot(1,LOOT.pool.filter(x=>x.source==='treasure').map(x=>x.id))
  if(empty.reserve('treasure').id!=='PT-001')throw Error('fallback')
  return count
 }`)
 nodes.startTrail.click();ev('WolfLab.room.actors.forEach(w=>WolfLab.room.damage(w,50))');step(1200)
 const id=ev('Spoils.state().offer.id')
 fs.writeFileSync('../results/reward.png',nodes.scene.toBuffer('image/png'))
 for(let i=0;i<2;i++){key('down','KeyE');key('up','KeyE')}
 assert.equal(ev('Spoils.state().count'),1)
 assert.equal(ev('Relics.state().owned.join()'),id)
 nodes.wolfReset.click();assert.equal(ev('Spoils.state().count'),0)
 console.log('S01 10000 seeds, 30000 offers, Q0..Q5 treasure histogram',stats.join(),id)
}).catch(e=>{console.error(e.stack.slice(-1000));process.exitCode=1})
