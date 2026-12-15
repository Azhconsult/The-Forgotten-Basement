const assert=require('node:assert/strict'),load=require('./canvas.cjs'),fs=require('fs')
process.chdir(__dirname)
load('preview.html').then(({ev,nodes,step})=>{
 const result=ev(`() => {
  const r=Encounters.world(),hero={x:480,y:285},dt=1/60
  const hits=[],run=n=>{while(n--)r.step(dt,hero,(x,y,a)=>hits.push(a))}
  const check=(v,name)=>{if(!v)throw Error(name)}
  r.reset('boar');run(1);const w=r.actors[0]
  check(w.phase==='windup','windup');const angle=w.angle
  hero.y=385;run(44);check(w.phase==='windup'&&w.angle===angle,'locked')
  run(1);check(w.phase==='charge','start');run(50)
  check(w.phase==='recovery'&&!hits.length&&w.y===285,'sidestep')
  hero.y=285;r.reset('boar');run(100);check(hits.length===1&&hits[0]===1,'one charge')
  r.reset('boar');r.blocks.push({x:600,y:285,radius:25});run(100)
  check(Math.abs(r.actors[0].x-650)<.002&&hits.length===1,'obstacle')
  r.reset('boar');r.actors[0].x=240;hero.x=90;run(100)
  check(r.actors[0].x===80,'wall')
  r.reset('trail');hero.x=480
  for(let i=0;i<600;i++){
   run(1);check(r.actors.filter(a=>['charge','windup'].includes(a.phase)&&a.type==='EN01').length<=1,'token')
  }
  return r.actors.map(a=>a.attacks)
 }`)
 assert(result.every(x=>x>0))
 const shot=(name,canvas='scene')=>fs.writeFileSync('../results/'+name+'.png',nodes[canvas].toBuffer('image/png'))
 ev("chooseRoom('boar')");step(590);shot('warning');step(640);shot('gallop')
 step(220);assert.equal(ev('HurtRig.state().hp'),4)
 ev("chooseRoom('trail')");step(880);shot('trail')
 nodes.wolfAnimation.value='paw';nodes.wolfAnimation.dispatch('change');step(920);shot('en01','wolfGallery')
 console.log('P02 OK, RC02 attack counts',result)
})
