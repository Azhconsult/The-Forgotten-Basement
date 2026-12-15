const assert=require('node:assert/strict'),load=require('./canvas.cjs'),fs=require('fs')
process.chdir(__dirname)
load('preview.html').then(({ev,nodes,frame,step})=>{
 const samples=[]
 for(const [mode,ms] of Object.entries({stand:590,walk:180,run:120,bite:360,paw:360,hurt:90,death:880,turn:360})){
  const input=nodes.wolfAnimation
  input.value=mode;input.dispatch('change');step(ms)
  nodes.playWolf.click();frame()
  const frozen=nodes.wolfFrame.textContent;step(100)
  assert.equal(nodes.wolfFrame.textContent,frozen)
  nodes.stepWolf.click();frame();assert.notEqual(nodes.wolfFrame.textContent,frozen)
  samples.push([mode,frozen])
  fs.writeFileSync('../results/'+mode+'.png',nodes.wolfGallery.toBuffer('image/png'))
 }
 const checked=ev(`()=>{let count=0
 for(const delivery of ['projectile','beam','ring','field'])
 for(const shape of delivery==='projectile'?['knife','hammer','orb','triangle','square','diamond','disc']:['orb'])
 for(const e of Object.keys(FX.elements))
 for(const motion of ['straight','homing','wave']){
  WolfLab.enable(true);FX.resetRun();FX.resetConfig()
  const out=[],t=WolfLab.targets()[0]
  for(const [k,v] of Object.entries({delivery,shape,motion,elements:[e]}))FX.configure(k,v)
  const wave=motion==='wave'&&delivery==='projectile'
  FX.emit(out,t.x-100,t.y-26-(wave?22:0),0)
  for(let i=0;i<90;i++){
   const prev=FX.state().totalDamage
   FX.step(1/60,out,WolfLab.targets(),true)
   WolfLab.damage(FX.state().totalDamage-prev)
  }
  if(t.hp!==1||!t.fx[e]||FX.state().activeRoots!==0)throw Error([delivery,shape,e,motion,t.hp])
  count++
 }
 return count}`)
 assert.equal(checked,180)
 assert.equal(ev(`()=>{WolfLab.enable(true);WolfLab.damage(.5)
 const row=()=>WolfArt.pose(WolfLab.state(),WolfLab.state().spec)
 if(row()!==19)return false
 WolfLab.step(.08,p,()=>{});if(row()!==20)return false
 WolfLab.damage(2);return row()===13}`),true)
 console.log(JSON.stringify({checked,samples}))
})
