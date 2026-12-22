import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox']})
try{
 const p=await b.newPage({viewport:{width:1360,height:940}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);if(errors.length===1)console.error(e)})
 const out=process.env.REPORT_DIR||'dist/qa'
 fs.mkdirSync(out,{recursive:true})
 const snap=async id=>{await p.waitForTimeout(160);await p.locator('#play').screenshot({path:out+'/'+id+'.png'})}
 const wait=fn=>p.waitForFunction(fn,null,{timeout:6000})
 await p.goto(pathToFileURL('dist/Forgotten.html').href+'?world&replay&campaign')
 await wait(()=>window.scene?.hub)
 await p.evaluate(()=>document.querySelector('#seed').value='3')
 await p.keyboard.press('c')
 const click=key=>p.locator('#pane [data-do="'+key+'"]').click({timeout:3000})
 await click('fit');await click('style');await snap('fit')
 await p.keyboard.press('Escape')
 for(const region of ['prison','garden']){
  await p.evaluate(region=>{
   if(region==='prison'){
    scene.city.prisonOpen=true;scene.city.change('city',{x:2015,y:1415});scene.city.key('w',true)
   }else{
    scene.frontier.returnToGarden();scene.city.change('woodland',{x:1780,y:540});scene.frontier.sync(scene.city)
   }
  },region)
  if(region==='garden'){await wait(()=>scene.hub?.nearby()?.kind==='dungeon');await p.keyboard.press('e')}
  await wait(()=>scene.campaign)
  assert.equal(await p.evaluate(()=>scene.campaign.region),region)
  console.log('entry',region)
  assert.equal(await p.evaluate(()=>lab.config().shape),'arrow')
  assert.equal(await p.evaluate(()=>lab.snapshot().health.shield),1)
  await p.keyboard.down('ArrowRight');await snap('troll-'+region);await p.keyboard.up('ArrowRight')
  if(region==='prison'){
   await p.evaluate(()=>scene.expedition.enter(scene.expedition.map.rooms[83]))
   await snap('through')
   assert(await p.evaluate(()=>scene.expedition.space.ports.every(q=>q.state==='open')))
  }
  const before=await p.evaluate(()=>{scene.expedition.drops.receive('lost',80);return scene.town.s.coins})
  await p.evaluate(()=>{scene.expedition.drops.keys=3;lab.action('kill')})
  await wait(()=>lab.snapshot().health.dead)
  await p.keyboard.press('r')
  await wait(()=>!lab.snapshot().health.dead&&scene.expedition.drops.keys===0)
  assert.equal(await p.evaluate(()=>scene.campaign.purse.coins),0)
  await p.evaluate(()=>scene.expedition.drops.receive('found',43))
  // The chosen seed (3) gives two coins for Morel in prison; no such bonus in the garden.
  const earned=region==='prison'?45:43
  for(let i=1;i<=5;i++){
   assert.equal(await p.evaluate(()=>scene.campaign.floor),i)
   if(i===1){
    await p.evaluate(()=>{const r=scene.expedition;r.enter(r.map.rooms[r.layout.rooms[[...r.hazardRooms][0]].anchor])})
    await snap(region+'-hazard')
   }
   await p.evaluate(()=>scene.expedition.startGuardianDemo())
   if(i===1||i===5)await snap(region+'-boss-'+i)
   if(i===5){
    await p.evaluate(()=>{
     scene.clock.paused=true
     Object.assign(scene.expedition.guardian.s,{attack:'slam',aim:Math.PI,ticks:17,state:'windup'})
    })
    await snap(region+'-tell')
    const count=await p.evaluate(()=>{
     for(let j=0;j<68;j++)scene.expedition.step()
     return lab.snapshot().arrows.length
    })
    assert(count>0)
    await snap(region+'-volley')
    await p.evaluate(()=>{scene.clock.paused=false})
   }
   await p.evaluate(()=>{
    const r=scene.expedition
    lab.snapshot().actors[0].hp=0
    for(let i=0;i<130;i++)r.step()
    Object.assign(lab.snapshot().p,{x:650,y:270})
   })
   await wait(()=>scene.expedition.guardian.s.defeated)
   if(i===1)assert.equal(await p.evaluate(()=>scene.campaign.purse.earned),earned)
   if(i===1||i===5)await snap(region+'-exit-'+i)
   await p.keyboard.press('e');await wait(()=>scene.expedition.confirming)
   await p.keyboard.press('e');await wait(()=>!scene.crossing&&(!scene.expedition||!scene.expedition.confirming))
   console.log(region,i)
  }
  await wait(()=>scene.hub)
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('tfb.world.guild.v1')).state)
  assert.equal(saved.coins,before+Math.floor(earned/4))
  assert(saved.ledger[region].some(Boolean))
  if(region==='prison'){
   await p.keyboard.press('l');await snap('chronicle');await p.keyboard.press('Escape')
  }
 }
 await p.keyboard.press('e');await wait(()=>scene.campaign)
 await p.evaluate(()=>lab.action('kill'));await wait(()=>lab.snapshot().health.dead)
 await p.keyboard.press('e');await wait(()=>scene.hub&&scene.recovery.remaining()>0)
 await p.keyboard.press('e');await p.waitForTimeout(180)
 assert(await p.evaluate(()=>!scene.campaign&&scene.hub.area==='woodland'))
 assert.deepEqual(errors,[])
 console.log('campaign transitions OK')
}finally{await b.close()}
