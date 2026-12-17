// Production Phaser renderer and seeded Campaign rooms. No profile writes.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const root=process.env.REPORT_DIR||'dist/browser/duel'
fs.mkdirSync(root,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true})
const errors=[],times={}
try{
 for(const [boss,title] of [['keeper','Страж грибницы'],['spore','Шипастый споронос']]){
  const page=await browser.newPage({viewport:{width:1280,height:820}})
  page.on('pageerror',err=>{errors.push(err.message.slice(0,200));console.error(errors.at(-1))})
  await page.goto(pathToFileURL('dist/Forgotten.html').href+'?duel='+boss)
  await page.waitForFunction(t=>document.getElementById('status')?.textContent.includes(t),title,{timeout:30000})
  const result=await page.evaluate(async()=>{
   const delta=[],next=()=>new Promise(requestAnimationFrame)
   const canvas=document.querySelector('#play canvas')
   const shots=[]
   let a=await next(),start=a
   while(a-start<11000){
    const b=await next()
    delta.push(b-a);a=b
    if(a-start>[1180,4040,6750,8910,10460][shots.length])shots.push(canvas.toDataURL())
   }
   delta.sort((x,y)=>x-y)
   return {shots,frames:delta.length,fps:1000*delta.length/(a-start),p95ms:delta[Math.floor(.95*delta.length)],heapBytes:performance.memory?.usedJSHeapSize}
  })
  const {shots,...timing}=result
  for(const [id,png] of shots.entries())fs.writeFileSync(root+'/'+boss+id+'.png',Buffer.from(png.split(',')[1],'base64'))
  times[boss]=timing;console.log(boss,timing)
  await page.keyboard.press('r')
  await page.waitForTimeout(300)
  await page.keyboard.press('p')
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Ⅱ'),null,{timeout:3000})
  assert.equal(await page.evaluate(()=>localStorage.length),0)
  await page.close()
 }
 assert.deepEqual(errors,[])
 fs.writeFileSync(root+'/duels.json',JSON.stringify({times,errors},null,2))
}finally{await browser.close()}
