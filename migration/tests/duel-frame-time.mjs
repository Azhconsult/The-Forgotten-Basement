import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-precise-memory-info']})
try{
 const page=await browser.newPage()
 await page.goto(pathToFileURL('migration/reports/duo/Boss-Duels.html').href)
 await page.waitForSelector('#start:enabled')
 for(const i of [0,1]){
  const stats=await page.evaluate(async i=>{
   const el=id=>document.getElementById(id)
   el('boss').selectedIndex=i;el('boss').onchange()
   el('form').selectedIndex=4;el('form').onchange()
   el('start').click()
   const times=[]
   for(let j=0;j<=210;j++)times.push(await new Promise(requestAnimationFrame))
   el('start').click()
   const deltas=times.slice(31).map((v,j)=>v-times[j+30]).sort((a,b)=>a-b)
   return {i,fps:180000/(times[210]-times[30]),p95:deltas[170],heap:performance.memory?.usedJSHeapSize}
  },i)
  console.log(stats)
 }
}finally{await browser.close()}
