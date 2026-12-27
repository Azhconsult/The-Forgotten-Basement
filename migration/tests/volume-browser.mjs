import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']})
const page=await browser.newPage({offline:true,viewport:{width:1080,height:720}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,600))})
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-340))})
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
const dir=process.env.CASE_SHOTS||'dist/volume'
mkdirSync(dir,{recursive:true})
const capture=!!process.env.FRAMES
let index=0
page.setDefaultTimeout(60000)
try{
 await page.goto(pathToFileURL('dist/Casemates.html').href+'?inspect&seed=29')
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme&&scene.game.canvas.dataset.volume)
 assert.match(await page.evaluate(()=>scene.game.canvas.dataset.volume),/^\d+ \/ \d+$/)
 await page.keyboard.press('F9')
 await page.uncheck('#volume');await page.keyboard.press('Escape')
 await page.waitForFunction(()=>!scene.expedition.art.volume)
 await page.keyboard.press('F9')
 await page.check('#volume');await page.selectOption('#volumeMode',process.env.BACKEND||'auto');await page.selectOption('#quality','economy');await page.keyboard.press('Escape')
 await page.waitForFunction(()=>scene.expedition.art.volume&&scene.game.canvas.width===960)
 for(const kind of ['volume','boss']){
  await page.keyboard.press('F8')
  await page.fill('#cellMenu input','29')
  if(kind==='volume')await page.click('[data-pack=volume]')
  else{await page.selectOption('#cellDepth','1');await page.selectOption('#cellKind','boss');await page.click('#goRoom')}
  await page.waitForFunction(()=>!document.querySelector('#cellMenu').open&&scene.expedition.space.type!=='start')
  const info=await page.evaluate(()=>{
   scene.clock.paused=true
   return scene.expedition.game.snapshot().actors.map(w=>w.type)
  })
  console.log(kind,info)
  if(kind==='volume')assert.deepEqual(info.sort(),['cen012','cen050','cen090','cen094'])
  const perf=await page.evaluate(async()=>{
   const r=scene.expedition,frame=()=>new Promise(requestAnimationFrame)
   const g=r.game,first=g.snapshot().p.x
   let last=await frame(),ms=[]
   g.key('d',true)
   for(let i=0;i<32;i++){
    r.step()
    let now=await frame()
    if(i>2)ms.push(now-last)
    last=now
   }
   g.key('d',false)
   ms.sort((a,b)=>a-b)
   return {median:ms[14],p95:ms[27],fps:1000*ms.length/ms.reduce((a,b)=>a+b),heap:performance.memory?.usedJSHeapSize,
    backend:scene.game.canvas.dataset.backend,stats:scene.game.canvas.dataset.volume,dx:g.snapshot().p.x-first,boss:r.art.volumeBoss}
  })
  console.log(JSON.stringify(perf))
  assert.equal(perf.boss,kind==='boss')
  assert.ok(perf.dx>0)
  await page.screenshot({path:dir+'/'+kind+'.png'})
  const total=capture?(kind==='boss'?64:100):5
  for(let n=0;n<total;n++){
   const data=await page.evaluate(async({n,kind,capture})=>{
    const r=scene.expedition,g=r.game
    const keys=kind==='boss'?['d','s','d','w']:['a','w','d','s','a']
    g.clearInput();g.key(keys[Math.floor(n/20)%keys.length],true)
    if(n>11)g.key(kind==='boss'?'arrowright':n<58?'arrowup':'arrowleft',true)
    for(let i=0;i<3;i++)r.step()
    await new Promise(resolve=>scene.game.events.once('postrender',resolve))
    return capture?scene.game.canvas.toDataURL('image/jpeg',.95).split(',')[1]:''
   },{n,kind,capture})
   if(capture)writeFileSync(dir+'/'+String(index++).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
  }
  assert.deepEqual(errors,[])
 }
 console.log('offline OK',index)
}finally{await browser.close()}
