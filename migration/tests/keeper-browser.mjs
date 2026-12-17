// Run after npm run build, with BROWSER_PATH pointing to Chrome.
// Offline only. Browser timing is recorded separately from deterministic seeks.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const root=process.env.REPORT_DIR||'dist/browser/keeper'
fs.mkdirSync(root,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true})
const url=pathToFileURL('dist/Forgotten.html').href+'?arena&boss=keeper'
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
 await page.waitForFunction(()=>document.querySelector('#who')?.textContent==='Страж грибницы',null,{polling:100})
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
  const stops=[35,36,64,76,83,84,85,96,132,133,140,151,205,216,217,218,249,283,301,366,385,386,416,440,458,512,518,525,541,542,556,619,620]
  // Compare a second pass in a different octant. The floor click also tests
  // changing target during preparation without altering the locked strike.
  for(const pass of [0,1])for(const speed of [1,.25]){
   el('speed').value=speed===1?'1':'.25';click('summon')
   const move=(x,y)=>{
    const b=canvas.getBoundingClientRect()
    canvas.onclick({clientX:b.left+x*b.width/960,clientY:b.top+y*b.height/540})
   }
   if(pass)move(825,155)
   else move(250,372)
   let last=0
   for(const at of stops){
    window.advanceFrames((at-last)/speed);last=at
    check(tick()===at,'clock '+at+' actual '+tick())
    const frame=capture()
    const key=pass?'turn-'+at:at
    if(speed===1)images[key]=frame
    else check(frame===images[key],'slow '+key)
    click('prev');check(tick()===at-1,'back')
    click('next');check(tick()===at&&frame===capture(),'replay '+at)
    click('pauseBtn')
    if(pass&&at===64)move(175,420)
    if(pass&&at===205)move(820,160)
   }
  }
  el('speed').value='1'
  const box=canvas.getBoundingClientRect()
  canvas.onclick({clientX:box.left+250*box.width/960,clientY:box.top+372*box.height/540})
  for(const [name,n] of Object.entries({sweep:48,slam:66,roots:84,charge:60})){
   el('hit').value=name;el('hit').onchange()
   for(const [i,b] of [...document.querySelectorAll('.compass button')].entries()){
    b.click();window.advanceFrames(n)
    const frame=capture()
    images[name+'-'+i]=frame
    click('prev');check(tick()===n-1,'seek prev')
    click('next')
    check(tick()===n&&frame===capture(),name+' '+i)
   }
  }
  for(const ix of [1,3]){
   el('actions').children[ix].click()
   window.advanceFrames(73)
   const frame=capture();click('prev');click('next')
   check(tick()===73&&frame===capture(),'stride or death')
  }
  return images
 })
 for(const [key,data] of Object.entries(result)){
  fs.writeFileSync(root+'/'+key+'.png',Buffer.from(data.split(',')[1],'base64'))
 }
 if(process.env.FRAMES){
  fs.mkdirSync(process.env.FRAMES,{recursive:true})
  await page.evaluate(()=>document.getElementById('actions').children[0].click())
  for(let i=0;i<155;i++){
   const data=await page.evaluate(()=>{
    window.advanceFrames(4)
    return document.querySelector('.desk canvas').toDataURL()
   })
   fs.writeFileSync(process.env.FRAMES+'/'+i+'.png',Buffer.from(data.split(',')[1],'base64'))
  }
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
