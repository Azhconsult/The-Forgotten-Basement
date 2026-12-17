import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 // Control only the browser clock. All inputs go through the public duel UI.
 await page.addInitScript(()=>{window.requestAnimationFrame=fn=>{window.frameCallback=fn;return 1}})
 await page.goto(pathToFileURL('migration/reports/duo/Boss-Duels.html').href)
 await page.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:100})
 for(let boss=0;boss<2;boss++)for(let rank=0;rank<6;rank++){
  const result=await page.evaluate(({boss,rank,save})=>{
   const el=id=>document.getElementById(id)
   el('boss').selectedIndex=boss;el('boss').onchange()
   el('form').selectedIndex=rank;el('form').onchange()
   const cv=document.querySelector('canvas'),images=[]
   let clock=0
   frameCallback(clock)
   el('start').click()
   const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
   const samples=[]
   key('ArrowRight',true)
   for(let i=1;i<=240;i++){
    if(i===41)key('KeyS',true)
    if(i===67)key('KeyS',false)
    if(i===80)key('ArrowRight',false)
    const start=performance.now()
    frameCallback(clock+=100)
    samples.push(performance.now()-start)
    if(save&&(boss?[38,62,70,95,134,148,160,171,187,209]:[9,15,28,51,60,78,108,136]).includes(i))
     images.push(cv.toDataURL('image/jpeg',.92))
    if(i===70){
     const pixels=cv.toDataURL()
     el('prev').click();el('next').click()
     if(cv.toDataURL()!==pixels)throw Error('rewind '+boss+' / '+rank)
     el('start').click()
    }
   }
   el('start').click()
   const count=()=>Number(el('state').textContent.split(' · ')[1])
   const before=count()
   el('slow').click();el('start').click()
   for(let j=0;j<20;j++)frameCallback(clock+=100)
   el('start').click();el('slow').click()
   const after=count()
   samples.sort((a,b)=>a-b)
   return {before,after,p95:samples[228],images}
  },{boss,rank,save:!!process.env.CAPTURE})
  console.log({boss,rank,before:result.before,after:result.after,p95:result.p95})
  assert.equal(result.before,1440)
  assert.equal(result.after-result.before,30)
  result.images.forEach((f,i)=>fs.writeFileSync(process.env.CAPTURE+'/'+boss+'-'+rank+'-'+i+'.jpg',Buffer.from(f.split(',')[1],'base64')))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
