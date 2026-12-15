const assert=require('node:assert/strict'),load=require('./canvas.cjs'),fs=require('fs')
process.chdir(__dirname)
load('preview.html').then(({ev,nodes,step})=>{
 const result=ev(`() => {
  const r=Encounters.world(),h={x:480,y:285},dt=1/60
  const hits=[],run=n=>{while(n--)r.step(dt,h,(x,y,a)=>hits.push(a))}
  const check=(v,name)=>{if(!v)throw Error(name)}
  r.reset('archer');run(1);const w=r.actors[0]
  check(w.phase==='windup','windup');const angle=w.angle
  h.y=385;run(35);check(w.phase==='windup'&&w.angle===angle&&!r.arrows.length,'locked')
  run(1);check(w.phase==='recovery'&&r.arrows.length===1&&ArcherArt.pose(w)===7,'release')
  run(53);check(w.phase==='recovery','recover');run(1);check(w.phase==='chase','recovered')
  run(32);check(!hits.length,'sidestep')
  h.y=285;r.reset('archer');run(110);check(hits.length===1&&hits[0]===1,'hit')
  check(r.sparks.length===1,'impact')
  r.reset('archer');const stone={x:620,y:285,radius:28}
  r.blocks.push(stone);run(42);check(!r.arrows.length&&!r.actors[0].attacks,'LOS')
  r.reset('archer');run(42);r.blocks.push(stone);run(45)
  check(hits.length===1&&!r.arrows.length,'obstacle')
  r.reset('archer');h.x=700;run(15);check(r.actors[0].x>790,'retreat')
  r.reset('archer');h.x=480;run(20);r.damage(r.actors[0],3);run(30)
  check(!r.arrows.length,'cancelled')
  r.reset('ambush');check(!r.sparks.length&&!r.arrows.length,'reset')
  return r.actors.map(w=>w.type).join(',')
 }`)
 assert.equal(result,'EN03,EN04,EN02')
 const shot=(name,canvas='scene')=>fs.writeFileSync('../results/'+name+'.png',nodes[canvas].toBuffer('image/png'))
 ev("chooseRoom('archer')");step(430);shot('aim');step(770);shot('arrow')
 step(580);assert.equal(ev('HurtRig.state().hp'),4)
 ev("chooseRoom('ambush')");step(1450);shot('ambush')
 nodes.wolfAnimation.value='paw';nodes.wolfAnimation.dispatch('change');step(450);shot('en03','wolfGallery')
 console.log('P03 OK, RC03',result)
})
