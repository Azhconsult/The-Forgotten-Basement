import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox']})
try{
 const p=await b.newPage({viewport:{width:1360,height:940}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const out=process.env.REPORT_DIR||'dist/qa'
 fs.mkdirSync(out,{recursive:true})
 const shot=async n=>{await p.waitForTimeout(250);await p.locator('#play').screenshot({path:out+'/review-'+n+'.png'})}
 await p.goto(pathToFileURL('dist/Prison.html').href)
 await p.waitForFunction(()=>window.scene?.expedition)
 for(const [i,t] of ['start','fight','treasure','shop','SECRET','boss','start'].entries()){
  await p.keyboard.press(String(i%6+1))
  await p.waitForFunction(t=>scene.expedition?.room.type===t,t)
  await shot(i+1)
 }
 await p.goto(pathToFileURL('dist/Forgotten.html').href)
 await p.waitForSelector('#track')
 await p.keyboard.down('d');await shot('walk');await p.keyboard.up('d')
 await shot('city')
 assert.deepEqual(errors,[])
 console.log('Six rooms and city OK')
}finally{await b.close()}
