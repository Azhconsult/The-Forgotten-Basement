const load=require('./canvas.cjs'),assert=require('node:assert/strict'),fs=require('fs')
process.chdir(__dirname)
load('preview.html').then(({ev,step,nodes})=>{
 const result=ev(`() => {
   const r=WolfLab.room
   const sim=(elements,secondary=false)=>Conditions.apply(r.actors[0],{secondary,spec:{elements}},r)
   function advance(n){for(let i=0;i<n;i++)r.step(1/60,p,()=>{},true)}
   chooseRoom('duel');let w=r.actors[0]
   sim(['fire']);advance(45);sim(['fire']);advance(16)
   const first=w.magic.ticks;advance(166)
   const ticks=w.magic.ticks,loss=w.spec.hp-w.hp
   r.reset();w=r.actors[0];sim(['cold']);w.angle=0;let x=w.x;Encounters.move(w,10)
   const move=w.x-x;advance(120);const thaw=!w.chilled
   r.reset();w=r.actors[0];sim(['cold','fire'],true)
   const secondary=w.magic.reactions
   advance(31);sim(['fire']);const consumed=!w.chilled;sim(['cold','fire'])
   const once=w.magic.reactions
   advance(65);sim(['cold']);const wait=w.magic.reactions
   advance(56);sim(['fire','cold'])
   return {first,ticks,loss,move,thaw,secondary,once,consumed,wait,twice:w.magic.reactions}
 }`)
 assert.deepEqual(JSON.parse(JSON.stringify({...result,loss:+result.loss.toFixed(2)})),{first:1,ticks:3,loss:.3,move:8,thaw:true,secondary:0,once:1,consumed:true,wait:1,twice:2})
 ev("chooseRoom('duel');FX.configure('elements',['cold','fire']);const w=WolfLab.room.actors[0];w.x=640;w.y=285;pointerAim=6")
 for(let i=0;i<65&&!ev('WolfLab.room.actors[0].magic?.reactions');i++)step(16)
 assert.equal(ev('WolfLab.room.actors[0].magic?.reactions'),1)
 fs.writeFileSync('../results/rx01.png',nodes.scene.toBuffer('image/png'))
 console.log('ST01 ST02 RX01 real hit and timing',JSON.stringify(result))
}).catch(e=>{console.error(e.stack.slice(-1000));process.exitCode=1})
