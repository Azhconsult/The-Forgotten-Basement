// Exercise the committed, single-file build independently of the Phaser/Vite preview.
import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const executablePath=process.env.BROWSER_PATH||['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync)
test('Duo RC6: offline file, 12 forms, keyboard, fractional clock, rewind', {skip:!executablePath}, async()=>{
 const browser=await chromium.launch({executablePath,headless:true})
 try{
  const page=await browser.newPage({offline:true}),errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('request',req=>{if(!/^(file|data|blob):/.test(req.url()))errors.push(req.url())})
  await page.addInitScript(()=>{window.requestAnimationFrame=f=>{window.frameCallback=f;return 1}})
  await page.goto(pathToFileURL('migration/reports/duo/Boss-Duels.html').href)
  await page.waitForFunction(()=>!document.getElementById('start').disabled,null,{polling:100})
  for(let b=0;b<2;b++)for(let r=0;r<6;r++){
   const result=await page.evaluate(([b,r])=>{
    const el=id=>document.getElementById(id)
    const change=(id,i)=>{el(id).selectedIndex=i;el(id).dispatchEvent(new Event('change'))}
    change('boss',b);change('form',r)
    const key=(code,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
    const canvas=document.querySelector('canvas'),start=canvas.toDataURL()
    let clock=0;frameCallback(clock);el('start').click()
    key('ArrowRight',true)
    for(let i=0;i<70;i++)frameCallback(clock+=100)
    const at=canvas.toDataURL()
    {
     el('detail').click()
     if(canvas.toDataURL()===at)throw Error('No close-up')
     el('detail').click()
     if(canvas.toDataURL()!==at)throw Error('Camera changed simulation')
    }
    el('prev').click();const prev=el('state').textContent
    el('next').click();const same=canvas.toDataURL()===at
    el('slow').click();el('start').click()
    for(let i=0;i<20;i++)frameCallback(clock+=100)
    el('start').click();el('slow').click()
    return [at!==start,same,prev,el('state').textContent]
   },[b,r])
   assert.deepEqual(result,[true,true,'Пауза · 419','Пауза · 450'])
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})

// Exercise the generated Phaser bridge after a build, including the shot layer.
// Use normal keyboard actions, with no writes to the simulation or health.
import {installDuelDriver} from './duel-driver.mjs'
test('Duo RC6: Phaser campaign, both bosses, flight, wave and ignition', {
 skip:!executablePath||!existsSync('dist/Forgotten.html')
},async()=>{
 const browser=await chromium.launch({executablePath,headless:true})
 try{
  const page=await browser.newPage({offline:true}),errors=[]
  await page.addInitScript(installDuelDriver)
  page.on('pageerror',e=>errors.push(String(e)))
  for(const name of ['morel','shell']){
   await page.goto(pathToFileURL('dist/Forgotten.html').href+'?duel='+name)
   await page.waitForFunction(k=>window.scene?.expedition?.guardian?.[k],name)
   const result=await page.evaluate(name=>{
    scene.game.loop.sleep()
    const run=scene.expedition,b=run.guardian,m=b[name]
    let shot=false,ground=false
    const keys={ArrowRight:'arrowright',ArrowLeft:'arrowleft',KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'}
    for(let i=0;i<1800&&!lab.snapshot().health.dead;i++){
     const {input,shift}=duelDriver(b,lab.snapshot())
     for(const [code,on] of Object.entries(input))lab.key(keys[code],on)
     if(shift)lab.action('smoke')
     run.step()
     if(i%6===0){
      scene.game.step(performance.now(),0)
      shot||=lab.snapshot().arrows.some(a=>a[name])
      ground||=name==='shell'?m.spots.some(p=>p.age>50):m.waves.some(w=>w.age>30)
      if(shot&&ground)break
     }
    }
    return {shot,ground}
   },name)
   assert.deepEqual(result,{shot:true,ground:true})
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
