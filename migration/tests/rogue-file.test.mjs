import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const executablePath=process.env.BROWSER_PATH||['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync)
test('C08: offline HTML, wardrobe comparison, action playback, rewind and both duels',{skip:!executablePath},async()=>{
 const b=await chromium.launch({executablePath,headless:true})
 try{
  const page=await b.newPage({offline:true}),errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('request',req=>{if(!/^(file|data|blob):/.test(req.url()))errors.push(req.url())})
  await page.addInitScript(()=>{window.requestAnimationFrame=f=>{window.frameCallback=f;return 1}})
  await page.goto(pathToFileURL('migration/reports/rogue/Rogue-Workshop.html').href)
  for(let i=0;i<200&&await page.locator('#play').isDisabled();i++){
   if(errors.length)break
   await new Promise(resolve=>setTimeout(resolve,75))
  }
  assert.deepEqual(errors,[])
  assert.equal(await page.locator('#play').isDisabled(),false,await page.locator('#state').textContent())
  const result=await page.evaluate(()=>{
   const el=id=>document.getElementById(id),click=id=>el(id).click()
   const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
   let t=0
   function run(n){frameCallback(t);while(n--)frameCallback(t+=100)}
   const pic=()=>el('stage').toDataURL()
   run(1);const start=pic()
   click('hood');click('boots');click('vest');click('bracers');click('knife2')
   click('compare');key('KeyD',true);key('ArrowRight',true);run(4)
   click('compare');run(3)
   const motion=pic()
   click('prev');click('next')
   const same=motion===pic()
   key('KeyD',false);key('ArrowRight',false)
   click('play');click('fly');run(6)
   const floating=pic()
   if(!el('compare').disabled||el('fly').getAttribute('aria-pressed')!=='true')throw Error('Glide not enabled')
   click('prev');click('next')
   if(pic()!==floating)throw Error('Glide rewind')
   click('play');key('KeyV',true);key('KeyV',false);run(5)
   if(el('compare').disabled)throw Error('Landing')
   click('eat');run(39)
   const sitting=el('sit').textContent==='Встать'
   click('take');run(60)
   const bag=el('take').textContent.includes('1')
   for(const id of ['morel','shell']){
    click(id);click('play');key('KeyD',true);key('ArrowRight',true);run(19)
    if(!el('vest').disabled||el('vest').getAttribute('aria-pressed')!=='true')throw Error('Missing dungeon vest')
    click('compare');run(2);click('compare')
    key('KeyD',false);key('ArrowRight',false)
   }
   click('yard')
   return [start!==motion,same,sitting,bag,el('hood').getAttribute('aria-pressed')]
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(result,[true,true,true,true,'true'])
 }finally{await b.close()}
})
test('C08: Phaser opt-in displays hero and blade in the campaign',{skip:!executablePath||!existsSync('dist/Forgotten.html')},async()=>{
 const b=await chromium.launch({executablePath,headless:true})
 try{
  const page=await b.newPage({offline:true}),errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(pathToFileURL('dist/Forgotten.html').href+'?duel=morel&rogue=1')
  await page.waitForFunction(()=>window.scene?.expedition?.guardian?.morel)
  const result=await page.evaluate(()=>{
   scene.game.loop.sleep()
   scene.input.keyboard.emit('keydown',new KeyboardEvent('keydown',{code:'KeyV'}))
   lab.key('arrowright',true)
   for(let i=0;i<16;i++){
    scene.expedition.step()
    scene.game.step(performance.now(),0)
   }
   const texture=scene.textures.get('rogue096')
   return [texture.key,texture.getFrameNames().length>4,lab.snapshot().projectiles.length>0,!!lab.snapshot().p.clearLow]
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(result,['rogue096',true,true,true])
 }finally{await b.close()}
})
