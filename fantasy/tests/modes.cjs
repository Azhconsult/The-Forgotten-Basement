const assert=require('node:assert/strict'),load=require('./canvas.cjs')
process.chdir(__dirname)
;(async()=>{
 for(const mode of ['spider','mixed','boar','trail','archer','ambush']){
  const {ev,step}=await load(mode+'.html')
  step(1200)
  assert(ev('WolfLab.enabled()&&SpiderArt.ready()&&WolfArt.ready()'))
  assert.equal(ev('WolfLab.room.mode'),mode)
  console.log(mode,ev('WolfLab.room.actors.length'),'actors')
 }
})()
