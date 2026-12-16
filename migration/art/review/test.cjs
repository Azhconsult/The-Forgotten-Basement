const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
 const p=await b.newPage({viewport:{width:1250,height:850}}),errors=[],requests=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 const f=process.argv[2]||'TFB-Professions-0.1.html'
 const url=require('node:url').pathToFileURL(f).href
 try{await p.goto(url)}catch{await p.setContent(fs.readFileSync(f,'utf8'))}
 await p.waitForSelector('#actions button',{timeout:5000})
 await p.keyboard.press('Space')
 await p.locator('#frames button').nth(3).click()
 if(process.env.SHOT)await p.screenshot({path:process.env.SHOT})
 assert.equal(await p.locator('#props canvas').count(),9)
 const count=await p.evaluate(()=>{
   let n=0
   for(const [id,b] of [...document.querySelectorAll('#actions button')].entries()){
    b.click()
    for(const [j,dir] of [...document.querySelectorAll('#compass button')].entries()){
     dir.click()
     for(const [k,f] of [...document.querySelectorAll('#frames button')].entries()){
      f.click()
      if(f.getAttribute('aria-pressed')!=='true'||dir.getAttribute('aria-pressed')!=='true'||!document.querySelector('#code').textContent.includes('ANIM-00'+(id+1)))throw Error([id,j,k])
      n++
     }
    }
   }
   return n
 })
 assert.equal(count,192)
 await p.keyboard.press('Digit3');await p.keyboard.down('KeyW');await p.keyboard.press('KeyD');await p.keyboard.up('KeyW')
 assert.match(await p.locator('#direction').innerText(),/NE$/)
 await p.keyboard.press('ArrowRight');assert.match(await p.locator('#count').innerText(),/^2 /)
 await p.locator('#station').click();assert.equal(await p.locator('#station').getAttribute('aria-pressed'),'false')
 await p.locator('#rate').selectOption('1.5')
 await p.locator('#play').click()
 await p.waitForFunction(()=>!document.querySelector('#count').textContent.startsWith('2 '),null,{timeout:2500})
 await p.setViewportSize({width:390,height:844})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 console.log('OK',p.url().split(':')[0],count,'views, play, pause, controls, 390px layout, no page errors or network')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
