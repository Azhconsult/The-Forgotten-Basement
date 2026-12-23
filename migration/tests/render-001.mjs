import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.env.CASE_SHOTS||'/tmp/render001'
mkdirSync(dir,{recursive:true})
const url=pathToFileURL(process.env.CASE_FILE||'dist/Casemates.html').href+'?inspect&seed=10'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-gpu','--no-sandbox']})
try{
 const errors=[]
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:910}})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const wait=async()=>page.waitForFunction(()=>window.scene?.expedition?.space?.theme)
 const key=k=>page.keyboard.press(k)
 const shot=async n=>page.screenshot({path:dir+'/'+n+'.jpg',quality:94})
 const size=async width=>{
  await page.waitForFunction(w=>scene.game.canvas.width===w,width,{timeout:5000})
  assert(await page.evaluate(()=>{
   const c=scene.game.canvas,b=c.getBoundingClientRect()
   return Math.abs(b.width*9-b.height*16)<20&&b.left>=-1&&b.right<=innerWidth+1&&
    b.top>=-1&&b.bottom<=innerHeight+1&&c.getContext('2d').imageSmoothingEnabled&&
    scene.cameras.main.zoom===c.width/960
  }))
 }
 const select=async id=>{
  await key('F8');await page.click('#'+id)
  await page.waitForFunction(explore=>scene.expedition.space.plan?.architecture?.island&&!!scene.expedition.room.cleared===explore,id==='explore')
  await page.waitForTimeout(300)
 }
 const bench=async label=>{
  const data=await page.evaluate(async()=>{
   const r=scene.expedition,d=[],c=scene.game.canvas
   const first=scene.game.loop.frame,t0=performance.now()
   let t=t0
   do{
    await new Promise(requestAnimationFrame)
    const now=performance.now()
    d.push(now-t);t=now
   }while(t-t0<3200)
   d.sort((a,b)=>a-b)
   return {buffer:[c.width,c.height],native:!!document.fullscreenElement,fps:+((scene.game.loop.frame-first)*1000/(t-t0)).toFixed(1),p95ms:+d[Math.floor(d.length*.95)].toFixed(1),heapMiB:Math.round((performance.memory?.usedJSHeapSize||0)/1048576),live:r.game.snapshot().actors.filter(a=>a.hp>0).length,dead:r.game.snapshot().health.dead}
  })
  console.log(label,JSON.stringify(data))
  assert(data.fps>0&&data.live>0&&!data.dead)
 }
 console.log(browser.version())
 await page.goto(url);await wait();await size(1200)
 await select('islands');await shot('islands');await bench('window')
 await key('F9');await page.waitForSelector('#video[open]');await shot('settings')
 await page.selectOption('#quality','economy');await size(960)
 await page.selectOption('#quality','fine');await size(1440)
 await page.selectOption('#quality','ultra');await size(1920)
 await page.selectOption('#framing','follow')
 await page.uncheck('#highlight');await page.check('#counter')
 await key('Escape');await page.waitForTimeout(360);await shot('follow')
 await page.reload();await wait();await size(1920)
 assert.deepEqual(await page.evaluate(()=>[document.querySelector('#quality').value,document.querySelector('#framing').value,document.querySelector('#highlight').checked,document.querySelector('#fps').hidden]),['ultra','follow',false,false])
 await key('F9');await page.selectOption('#quality','auto');await page.selectOption('#framing','overview')
 await page.check('#highlight');await page.uncheck('#counter');await key('Escape')
 await page.setViewportSize({width:1920,height:1080});await key('F10')
 await page.waitForSelector('html.cinema');await size(1920)
 await select('islands');await shot('islands-HD');await bench('fullscreen')
 await select('explore')
 await page.waitForSelector('#status',{state:'visible'})
 assert.match(await page.innerText('#status'),/пробный полёт/)
 assert(await page.evaluate(()=>document.querySelector('#status').getBoundingClientRect().top>=0))
 await key('v')
 await page.waitForFunction(()=>scene.expedition.game.snapshot().p.clearLow,null,{timeout:3500})
 await page.evaluate(()=>{
  const r=scene.expedition,g=r.game,p=g.snapshot().p,island=r.space.plan.architecture.island
  for(const [axis,neg,pos] of [['x','a','d'],['y','w','s']]){
   const k=p[axis]<island[axis]?pos:neg
   g.key(k,true)
   for(let i=0;i<180&&Math.abs(p[axis]-island[axis])>4;i++)r.step()
   g.key(k,false)
  }
 })
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('E · Открыть сундук'))
 await key('e')
 await page.waitForFunction(()=>{const r=scene.expedition;return r.drops.list(r.space.id).some(d=>d.id==='island'&&d.opened)},null,{timeout:3500})
 await page.waitForTimeout(300);await shot('flight')
 await key('F10');await page.waitForSelector('html:not(.cinema)')
 await page.setViewportSize({width:1366,height:768});await page.waitForTimeout(300)
 await shot('laptop')
 // A denied fullscreen request uses the viewport while keeping prompts and Esc.
 await page.evaluate(()=>{document.documentElement.requestFullscreen=async()=>{throw Error('denied')}})
 await key('F10');await page.waitForSelector('html.cinema.expanded')
 assert(await page.isVisible('#status'))
 await key('Escape');await page.waitForSelector('html:not(.cinema):not(.expanded)')
 assert.deepEqual(errors,[])
 console.log('Offline video settings, persistence, fullscreen, flight and island reward OK')
}finally{await browser.close()}
