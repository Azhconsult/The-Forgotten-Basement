import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-gpu','--no-sandbox']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1300,height:840}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(process.argv[2]||'dist/Casemates.html').href+'?inspect&seed=28')
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme)
 await page.evaluate(()=>scene.clock.paused=true)
 await page.waitForTimeout(500)
 const result=await page.evaluate(async()=>{
  const r=scene.expedition,frame=()=>new Promise(requestAnimationFrame),times=[],work=[]
  const start=r.art?.paints
  for(let i=0;i<32;i++){
   const to=i%2?84:83,port=r.space.ports.find(p=>p.to===to)
   if(port?.state!=='open')throw Error('Missing open port '+to)
   const p=r.game.snapshot().p,dir=port.sign<0?'a':'d'
   Object.assign(p,{x:port.plane-port.sign*.3,y:port.center})
   r.game.key(dir,true)
   for(let j=0;j<16;j++)r.step()
   r.game.key(dir,false)
   if(r.room.id!==to)throw Error('Missed port '+to)
   const now=performance.now()
   scene.update(now,0)
   work.push(performance.now()-now)
   const a=await frame(),b=await frame()
   times.push(b-a)
  }
  const metrics=a=>{a.sort((a,b)=>a-b);return {median:a[16],p95:a[30],max:a[31]}}
  return {crossings:times.length,repaints:r.art?r.art.paints-start:null,sceneMs:metrics(work),nextFrameMs:metrics(times)}
 })
 console.log(JSON.stringify(result))
 assert.equal(result.crossings,32)
 if(!process.argv[2])assert(result.repaints<=1)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
