const assert=require('node:assert/strict'),load=require('./canvas.cjs'),fs=require('fs')
process.chdir(__dirname)
load('preview.html').then(({ev,nodes,step,key})=>{
 const result=ev(`() => {
 const sim=()=>{const r=Encounters.world();r.reset('pack');let min=Infinity,first=0
 const hero={x:480,y:285};let hits=0
 for(let i=1;i<=600;i++){
  r.step(1/60,hero,()=>{hits++;first||=i;return 'hurt'})
  for(const a of r.actors)for(const b of r.actors)if(a.id<b.id)min=Math.min(min,Math.hypot(a.x-b.x,a.y-b.y))
 }
 return {min,first,hits,positions:r.actors.map(w=>[w.x,w.y])}}
 const r=Encounters.world();r.reset('pack')
 if(JSON.stringify(sim())!==JSON.stringify(sim()))throw Error('nondeterministic')
 let stale=0;r.schedule(r.actors[0],.1,()=>stale++)
 r.damage(r.actors[0],2);r.damage(r.actors[0],2)
 if(r.kills!==1||0 in r.targets()||r.targets()[1].id!==1)throw Error('slot')
 r.step(2,p,()=>{});if(stale||!r.actors[0].hidden)throw Error('cleanup')
 r.schedule(null,.1,()=>stale++);r.reset();r.step(.12,p,()=>{});if(stale)throw Error('leak')
 const a=r.actors
 for(let i=0;i<4;i++){a[i].x=240+60*i;a[i].y=250}
 for(const delivery of ['projectile','beam','ring','field']){
  FX.resetRun();FX.resetConfig();FX.configure('delivery',delivery);FX.configure('pierce',true)
  const out=[],damaged=[]
  FX.emit(out,175,224,0)
  for(let n=0;n<100;n++)FX.step(1/60,out,r.targets(),true,w=>damaged.push(w.id))
  if(new Set(damaged).size!==damaged.length||!damaged.length||damaged.length>3)throw Error([delivery,damaged])
 }
 return sim()
 }`)
 assert(result.first>100&&result.min>45.99&&result.hits>4)
 nodes.formation.value='pack';nodes.formation.dispatch('change')
 step(1100);assert.equal(ev('WolfLab.targets().length'),4)
 fs.writeFileSync('../results/pack.png',nodes.scene.toBuffer('image/png'))
 step(1900)
 assert(ev('HurtRig.state().hp===4.5'))
 ev('chooseRoom("pack");FX.resetConfig();p.x=570;p.y=215')
 key('down','ArrowRight');step(1100);key('up','ArrowRight')
 assert.equal(ev('WolfLab.room.kills'),1)
 assert.equal(ev('WolfLab.room.actors[1].hp'),0)
 nodes.wolfReset.click();assert.equal(ev('WolfLab.room.kills'),0)
 console.log(JSON.stringify(result))
})
