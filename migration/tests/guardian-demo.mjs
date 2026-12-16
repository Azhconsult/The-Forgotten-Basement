import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:1360,height:940}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('dist/Guardian.html').href)
 await page.waitForFunction(()=>window.scene?.expedition?.room.type==='boss')
 await page.keyboard.down('ArrowRight')
 await page.waitForFunction(()=>scene.expedition.guardian.s.hp<138)
 await page.keyboard.up('ArrowRight')
 await page.keyboard.press('r')
 await page.waitForFunction(()=>scene.expedition.guardian.s.hp===138)
 const out=process.env.REPORT_DIR||'dist/qa'
 fs.mkdirSync(out,{recursive:true})
 for(const name of ['sweep','roots','charge']){
  await page.waitForFunction(n=>{
   const s=scene.expedition.guardian.s
   return s.attack===n&&s.state==='windup'&&s.ticks<30
  },name)
  await page.locator('#play').screenshot({path:out+'/'+name+'.png'})
 }
 assert.deepEqual(errors,[])
 console.log('Guardian demo OK')
}finally{await browser.close()}
