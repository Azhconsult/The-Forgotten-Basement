// Run after npm run build, with BROWSER_PATH pointing to Chrome.
// Offline only. Browser timing is recorded separately from deterministic seeks.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const root=process.env.REPORT_DIR||'dist/browser/spore'
fs.mkdirSync(root,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true})
const url=pathToFileURL('dist/Forgotten.html').href+'#arena'
const errors=[]
async function open(controlled){
 const page=await browser.newPage({viewport:{width:1440,height:940}})
 page.on('pageerror',err=>errors.push(err.message))
 if(controlled)await page.addInitScript(()=>{
  let now=0,queue=[]
  Object.defineProperty(performance,'now',{value:()=>now})
  window.requestAnimationFrame=fn=>queue.push(fn)
  window.advanceFrames=n=>{
   for(let i=0;i<n;i++){
    now+=16.666667
    const callbacks=queue;queue=[]
    for(const f of callbacks)f(now)
   }
  }
 })
 await page.goto(url)
 await page.waitForFunction(()=>document.querySelector('#who')?.textContent==='Шипастый споронос',null,{polling:100})
 return page
}
try{
 const page=await open(true)
 const result=await page.evaluate(()=>{
  const el=id=>document.getElementById(id)
  const click=id=>el(id).click()
  const canvas=document.querySelector('.desk canvas')
  const capture=()=>canvas.toDataURL('image/png')
  const tick=()=>Number(el('phase').textContent.split(' · ').at(-1))
  const check=(v,m)=>{if(!v)throw Error(m)}
  const images={}
  for(const speed of [1,.25]){
   el('speed').value=speed===1?'1':'.25';click('summon')
   let last=0
   for(const at of [35,36,83,84,85,132,133,152,235,236,237,259,269,270,291,310]){
    window.advanceFrames((at-last)/speed);last=at
    check(tick()===at,'clock '+at)
    const frame=capture()
    if(speed===1)images[at]=frame
    else check(frame===images[at],'slow '+at)
    click('prev');check(tick()===at-1,'back')
    click('next');check(tick()===at&&frame===capture(),'replay '+at)
    click('pauseBtn')
   }
  }
  click('pauseBtn')
  for(const tint of el('palette').options){
   el('palette').value=tint.value;el('palette').onchange()
   images['palette-'+tint.value]=capture()
  }
  el('palette').value='0';el('speed').value='1'
  for(const [name,n] of Object.entries({sweep:48,slam:66,roots:84,charge:60})){
   el('hit').value=name;el('hit').onchange()
   for(const [i,b] of [...document.querySelectorAll('.compass button')].entries()){
    b.click();window.advanceFrames(n)
    const frame=capture()
    images[name+'-'+i]=frame
    click('prev');click('next')
    check(tick()===n&&frame===capture(),name+' '+i)
   }
  }
  el('model').value='0';el('model').onchange();window.advanceFrames(1)
  check(el('paletteLabel').style.display==='none','palette leaked')
  return images
 })
 for(const [key,data] of Object.entries(result)){
  fs.writeFileSync(root+'/'+key+'.png',Buffer.from(data.split(',')[1],'base64'))
 }
 await page.close()
 const live=await open(false)
 const timing=await live.evaluate(async()=>{
  const delta=[],next=()=>new Promise(requestAnimationFrame)
  let a=await next(),start=a
  while(a-start<10000){const b=await next();delta.push(b-a);a=b}
  delta.sort((x,y)=>x-y)
  return {frames:delta.length,fps:1000*delta.length/(a-start),p95ms:delta[Math.floor(.95*delta.length)],heapBytes:performance.memory?.usedJSHeapSize}
 })
 fs.writeFileSync(root+'/timing.json',JSON.stringify({timing,errors},null,2))
 assert.deepEqual(errors,[])
 console.log(timing)
}finally{await browser.close()}
