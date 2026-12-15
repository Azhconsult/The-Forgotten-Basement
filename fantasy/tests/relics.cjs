const assert=require('node:assert/strict'),load=require('./canvas.cjs'),fs=require('fs')
process.chdir(__dirname)
load('preview.html').then(({ev,nodes,frame,key,step})=>{
 const tap=code=>{key('down',code);key('up',code)}
 const shot=name=>{frame();fs.writeFileSync('../results/'+name+'.png',nodes.scene.toBuffer('image/png'))}
 assert.equal(nodes.rack.children.length,19)
 for(const button of nodes.rack.children){
  const c=button.children[0],pixels=c.getContext('2d').getImageData(0,0,64,64).data
  assert(pixels.filter((x,i)=>i%4===3&&x>128).length>90)
 }
 const near=(a,b)=>assert(Math.abs(a-b)<1e-6,[a,b].join(' vs '))
 const acquire=(id,extract=false)=>{
  ev("Relics.choose('"+id+"')")
  assert(ev('Relics.take('+extract+')'),id)
  assert(!ev('Relics.take()'))
  ev("Relics.choose('"+id+"')")
  assert(!ev('Relics.take()'))
 }
 const cast=()=>ev("FX.emit([],120,280,0)")
 for(const {id} of ev("RELICS.entries.filter(x=>x.id.startsWith('IT-'))")){
  nodes.emptyPack.click();acquire(id)
  const {spec,damage,count}=cast(),n=+id.slice(3)
  assert.equal(ev('Relics.state().owned.length'),1)
  near(damage,({2:1.1,4:1.1,16:1.05,25:.6,31:1.05})[n]||1)
  if([1,3].includes(n))assert.equal(spec.shape,'arrow')
  if([2,4].includes(n))assert.equal(spec.shape,'orb')
  if(n===1)assert(spec.elements.includes('cold'))
  if(n===2)assert(spec.elements.includes('fire'))
  if(n===3)near(spec.range,1.155)
  if(n===4)near(spec.velocity,.945)
  if(n===11)near(spec.speed,1.05)
  if(n===12){assert.equal(ev('HurtRig.state().maxHP'),6);assert.equal(ev('HurtRig.state().hp'),5)}
  if(n===13){ev('for(let i=0;i<4;i++){Relics.clear(i);Relics.clear(i)}');assert.equal(ev('HurtRig.state().shield'),1)}
  if(n===21)assert.equal(spec.shape,'hammer')
  if(n===22)assert(spec.split)
  if(n===23)assert.equal(spec.motion,'homing')
  if(n===24)assert(spec.pierce)
  if(n===25)assert.equal(count,2)
  if(n===51){
   assert(!ev('Relics.drink()'));ev('HurtRig.hit(p,3,1,1)');tap('KeyF');assert.equal(ev('RogueActions.state().mana'),1)
   ev('RogueActions.refill()');assert(!ev('Relics.drink()'));step(300);assert(ev('Relics.drink()'))
   ev('RogueActions.changeMana(4)');step(300);assert(!ev('Relics.drink()'))
  }
 }
 nodes.emptyPack.click()
 for(const id of ['PT-001','PT-002']){
  nodes.emptyPack.click()
  ev("Relics.choose('"+id+"')");assert(!ev('Relics.take()'))
  ev("HurtRig.hit(p,1,1,1);RogueActions.changeMana(-2)");step(1000)
  assert(ev('Relics.take()'));assert(!ev('Relics.take()'))
  assert(ev(id==='PT-001'?'HurtRig.state().hp===5':'RogueActions.state().mana===4'))
 }
 nodes.emptyPack.click();nodes.rack.children[0].click();shot('pedestal');tap('KeyE');step(250);shot('relic-pickup')
 assert.equal(cast().spec.shape,'arrow')
 acquire('IT-002',true);assert.equal(cast().spec.shape,'arrow')
 acquire('IT-004');assert.equal(cast().spec.shape,'orb')
 assert.equal(cast().spec.elements.join(),'cold,fire')
 for(const n of [11,12,13,16,21,22,23,24,25,31,41,51,901])acquire('IT-'+String(n).padStart(3,'0'))
 const x=cast();assert.equal(x.spec.shape,'hammer');near(x.damage,1.21*.6);near(x.spec.speed,1.1)
 assert(ev('Relics.boss("S01")'));assert(!ev('Relics.boss("S01")'))
 assert(ev('RogueActions.changeMana(-3);Relics.clear(55)&&!Relics.clear(55)&&RogueActions.state().mana===2'))
 assert(ev('Relics.has(901)'))
 nodes.keepTrail.click();step(520);shot('relic-party')
 assert.equal(ev('Relics.state().petShots'),1)
 assert(ev("WolfLab.room.actors.filter(w=>w.spec.hp-w.hp===.25&&!w.magic).length===1"))
 ev('pointerAim=6');step(510);shot('relic-combat')
 nodes.startTrail.click();assert.equal(ev('Relics.state().owned.length'),0)
 assert.equal(ev('HurtRig.state().maxHP'),5)
 console.log('16 item contracts, lens, 2 potions, gear & pet, profile extraction, mana, resets OK')
}).catch(e=>{console.error(e.stack.slice(-1000));process.exitCode=1})
