// Use an offline 0.9.2 build (publication #8) and the new build on one host.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const root=process.env.REPORT_DIR||'dist/browser/keeper'
fs.mkdirSync(root,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true})
const out=[]
try{
 for(const file of [process.env.OLD_BUILD,'dist/Forgotten.html']){
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  // The archived build calls decode on all town textures simultaneously.
  // Wait for a successful load event instead. Never substitute missing pixels.
  await page.addInitScript(()=>{
   HTMLImageElement.prototype.decode=function(){
    if(this.complete)return this.naturalWidth?Promise.resolve():Promise.reject(Error('invalid image'))
    return new Promise((ok,fail)=>{this.addEventListener('load',ok,{once:true});this.addEventListener('error',fail,{once:true})})
   }
  })
  await page.goto(pathToFileURL(file).href+'#arena')
  await page.waitForFunction(()=>document.querySelector('#model')?.options.length>1)
  const metrics=await page.evaluate(async()=>{
   const select=document.querySelector('#model')
   select.value='0';select.onchange()
   const next=()=>new Promise(requestAnimationFrame)
   const start=await next(),samples=[]
   let last=start
   while(last-start<10500){
    const t=await next();samples.push(t-last);last=t
   }
   samples.sort((a,b)=>a-b)
   return {version:document.querySelector('.top .tag').textContent,model:select.selectedOptions[0].textContent,fps:1000*samples.length/(last-start),p95ms:samples[Math.floor(.95*samples.length)],heapBytes:performance.memory?.usedJSHeapSize}
  })
  console.log(metrics,errors)
  if(errors.length||metrics.model!=='Страж грибницы')throw Error('invalid baseline')
  out.push(metrics)
  await page.close()
 }
 fs.writeFileSync(root+'/baseline.json',JSON.stringify(out,null,2))
}finally{await browser.close()}
