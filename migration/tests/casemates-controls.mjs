import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-gpu','--no-sandbox']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1300,height:840}}),errors=[]
 const out=process.env.CASE_SHOTS||'/tmp/case3'
 mkdirSync(out,{recursive:true})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('dist/Casemates.html').href+'?inspect&seed=28')
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme)
 assert.equal(await page.locator('html[data-loading]').count(),0)
 const snapshot=()=>page.evaluate(()=>{const r=scene.expedition;return [r.seed,r.room.id,r.drops.keys,r.drops.bombs,r.testing.pace,r.testing.unlimited]})
 assert.deepEqual(await snapshot(),[28,84,0,0,1,false])
 await page.keyboard.press('F8')
 await page.click('#grantKeys');await page.click('#grantBombs');await page.click('#freeMana')
 await page.selectOption('#runSpeed','2')
 await page.screenshot({path:out+'/controls.jpg',quality:92})
 await page.click('#resumeRun')
 assert.deepEqual(await snapshot(),[28,84,50,50,2,true])
 await page.keyboard.press('q')
 await page.waitForFunction(()=>scene.expedition.drops.bombs===49)
 await page.keyboard.press('F8')
 await page.click('#goRun')
 await page.waitForFunction(()=>scene.expedition.drops.bombs===0)
 assert.deepEqual(await snapshot(),[28,84,0,0,1,false])
 await page.keyboard.press('F8')
 await page.selectOption('#cellKind','prop-pit');await page.click('#goRoom')
 await page.waitForFunction(()=>scene.expedition.space.plan.blocks.some(b=>b.art==='pit'))
 await page.waitForTimeout(170)
 await page.locator('#play').screenshot({path:out+'/pit.jpg',quality:93})
 assert.deepEqual(errors,[])
 console.log('Offline controls, current run, isolated reset and pit OK')
}finally{await browser.close()}
