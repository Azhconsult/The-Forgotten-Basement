// Exercise the committed, single-file build independently of the Phaser/Vite preview.
import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const executablePath=process.env.BROWSER_PATH||['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync)
test('Duo RC3: offline file, 12 forms, keyboard, fractional clock, rewind', {skip:!executablePath}, async()=>{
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
    if(!b){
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
