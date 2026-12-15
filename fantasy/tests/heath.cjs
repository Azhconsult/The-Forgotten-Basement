const assert=require('node:assert/strict'),load=require('./canvas.cjs'),fs=require('fs')
process.chdir(__dirname)
load('heath.html').then(({ev,nodes,step,frame})=>{
 assert(ev('Heath.ready()&&WolfLab.room.layout===0'))
 for(let i=0;i<3;i++){
  nodes.landscape.value=String(i);nodes.landscape.dispatch('change')
  step(550);frame()
  fs.writeFileSync('../results/heath-'+i+'.png',nodes.scene.toBuffer('image/png'))
 }
 const result=ev(`() => {
 const r=WolfLab.room
 let tested=0,steps=0
 for(const name of Encounters.formations.keys())for(let j=0;j<3;j++){
  r.reset(name);Heath.setup(r,j);tested++
  const hero={x:480,y:285}
  if(r.actors.some(w=>Math.hypot(w.x-hero.x,w.y-hero.y)<120))throw Error('entry '+name)
  for(let i=0;i<480;i++){
   r.step(1/60,hero,()=>'immune');steps++
   for(const w of r.actors)for(const b of r.blocks)if(Math.hypot(w.x-b.x,w.y-b.y)<w.spec.radius+b.radius-.001)throw Error('overlap')
  }
  if(!r.actors.some(w=>w.attacks))throw Error('stuck '+name+j)
 }
 r.reset('duel');r.blocks.push({x:620,y:285,radius:36,kind:'rock'})
 for(const delivery of ['projectile','beam','ring','field']){
  FX.resetRun();FX.resetConfig();FX.configure('delivery',delivery)
  const w=r.actors[0];w.x=690;w.y=285;const out=[]
  FX.emit(out,560,259,0)
  for(let i=0;i<100;i++)FX.step(1/60,out,r.targets(),true)
  if(FX.state().totalDamage!==0||FX.state().activeRoots)throw Error(delivery)
 }
 const player={x:480,y:285}
 for(let i=0;i<400;i++)r.step(1/60,player,()=>'immune')
 if(!r.actors[0].attacks)throw Error('navigation')
 document.getElementById('landscape').value='0';chooseRoom('duel');p.x=257;p.y=226;p.dir=6;smokeStep()
 for(let i=0;i<15;i++)update(1/60)
 if(p.x>299.01)throw Error('dash')
 for(let i=0;i<24;i++)update(1/60)
 const mana=RogueActions.state().mana
 if(smokeStep()||RogueActions.state().mana!==mana)throw Error('blocked dash spent mana')
 return {tested,steps,heroX:p.x}
 }`)
 console.log('S01',result)
})
