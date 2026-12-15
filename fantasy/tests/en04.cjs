const assert=require('node:assert/strict'),load=require('./canvas.cjs'),fs=require('fs')
process.chdir(__dirname)
load('preview.html').then(({ev,nodes,step,key,frame})=>{
 const results=ev(`() => {
 const r=Encounters.world(),hero={x:570,y:285},dt=1/60
 const check=(v,name)=>{if(!v)throw Error(name);return name},run=n=>{while(n--)r.step(dt,hero,()=>{throw Error('spider dealt damage')})}
 r.reset('spider');run(1);const w=r.actors[0]
 check(w.phase==='windup'&&w.mark.x===570,'lock')
 hero.x=680;run(56)
 check(!r.zones.length&&w.mark.x===570,'telegraph')
 run(1);check(w.phase==='recovery'&&r.zones.length===1&&r.speedAt(hero)===1,'dodge')
 check(SpiderArt.pose(w)===7&&r.zones[0].x===570,'release')
 hero.x=623;check(r.speedAt(hero)===.8,'rim');hero.x+=.01;check(r.speedAt(hero)===1,'outside')
 hero.x=570;r.zones.push({...r.zones[0]});check(r.speedAt(hero)===.8,'no stacking')
 run(74);check(w.phase==='recovery','recovery');run(1);check(w.phase==='chase','recovery end')
 run(14);check(r.speedAt(hero)===.8,'89 frames');run(1);check(r.speedAt(hero)===1,'90 frames')
 r.damage(w,2);run(60);check(!r.zones.length&&!w.mark&&SpiderArt.pose(w)===12,'death')
 r.reset('brood');run(300);const casts=r.actors.map(x=>x.attacks);check(casts.every(n=>n>0),'group')
 r.reset('mixed');check(!r.zones.length&&r.pending===0,'clear')
 return {casts,lock:.95,recovery:1.25,zone:1.5,slow:.2}
 }`)
 const shot=(name,canvas='scene')=>{frame();fs.writeFileSync('../results/'+name+'.png',nodes[canvas].toBuffer('image/png'))}
 ev("chooseRoom('spider')")
 step(1650);assert(ev('!!WolfLab.room.actors[0].mark'));shot('telegraph')
 step(600);assert.equal(ev('WolfLab.room.zones.length'),1);shot('silk')
 key('down','KeyD');for(let i=0;i<30;i++)ev('update(1/60)');key('up','KeyD')
 assert(Math.abs(ev('p.x')-522)<1e-5)
 ev("chooseRoom('brood')");step(1600);shot('brood')
 step(2400);assert.equal(ev('HurtRig.state().hp'),5)
 ev("chooseRoom('mixed')");step(1760);shot('mixed')
 for(const mode of ['stand','walk','paw','death','hurt','turn']){
  const input=nodes.wolfAnimation;input.value=mode;input.dispatch('change')
  step(mode==='hurt'?70:mode==='paw'?980:mode==='death'?560:260)
  shot('en04-'+mode,'wolfGallery')
 }
 ev("chooseRoom('spider');FX.resetConfig()");key('down','ArrowRight');step(1850);key('up','ArrowRight')
 assert.equal(ev('WolfLab.room.kills'),1);assert.equal(ev('WolfLab.room.zones.length'),0)
 console.log(JSON.stringify(results))
})
