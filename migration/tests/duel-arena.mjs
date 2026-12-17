import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(pathToFileURL('dist/Forgotten.html').href+'?arena&boss=shell')
 await page.waitForFunction(()=>document.querySelector('#phase')?.textContent)
 const n=await page.evaluate(()=>{
  const el=id=>document.getElementById(id)
  const cv=document.querySelector('canvas'),snap=()=>cv.toDataURL()
  const select=(id,i)=>{const s=el(id);s.selectedIndex=i;s.dispatchEvent(new Event('change'))}
  const tick=n=>{for(let j=0;j<n;j++)el('next').click()}
  function check(){
   const a=snap()
   el('prev').click();tick(1)
   if(snap()!==a||el('phase').textContent.includes('undefined'))throw Error(el('who').textContent+' '+el('phase').textContent)
  }
  for(const [rank,t] of [550,810,923,409,451,1000].entries()){
   select('morelRank',rank);el('pauseBtn').click();tick(t);check()
  }
  select('morelRank',0)
  for(const i of [1,3]){
   el('model').value=i;el('model').dispatchEvent(new Event('change'))
   for(const [j,t] of (i===1?[60,60,75,75]:[90,72,98,105]).entries()){
    select('hit',j)
    for(const dir of document.querySelectorAll('.compass button')){
     dir.click();el('pauseBtn').click();tick(t);check()
    }
   }
  }
  return 6+2*4*8
 })
 console.log('Arena pixel comparisons',n)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
