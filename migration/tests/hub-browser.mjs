import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']})
const folder=process.env.REPORT_DIR||'dist/qa';fs.mkdirSync(folder,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1280,height:1000}});page.setDefaultTimeout(60000)
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('dist/Forgotten.html').href+'?replay')
 await page.waitForFunction(()=>window.lab)
 await page.selectOption('#mode','hub');await page.waitForFunction(()=>scene.hub?.area==='city')
 const shot=async n=>page.locator('#play canvas').screenshot({path:folder+'/'+n+'.png'})
 await shot('hub-city')
 await page.keyboard.down('s');await page.waitForFunction(()=>scene.hub.pos.y>=1360);await page.keyboard.up('s');await page.keyboard.press('e')
 await page.waitForFunction(()=>scene.hub?.area==='woodland');await shot('hub-woodland')
 await page.waitForFunction(()=>scene.frontier.view.snapshot().health.hp<5)
 await page.keyboard.down('ArrowRight')
 await page.waitForFunction(()=>scene.frontier.safe)
 await page.keyboard.up('ArrowRight')
 assert(await page.evaluate(()=>scene.frontier.view.snapshot().hits>0))
 await page.keyboard.down('d')
 await page.waitForFunction(()=>scene.frontier.sector===1)
 await page.keyboard.up('d')
 assert.equal(await page.evaluate(()=>scene.frontier.view.snapshot().actors.length),1)
 await shot('hub-road')
 await page.evaluate(()=>scene.hub.change('woodland',{x:1810,y:540}))
 await page.keyboard.press('e');await page.waitForFunction(()=>scene.expedition?.room.id===84);assert.equal(await page.evaluate(()=>lab.snapshot().slots.head),null)
 await page.click('#hub-return');await page.waitForFunction(()=>scene.hub?.area==='woodland')
 await page.evaluate(()=>scene.hub.change('woodland',{x:65,y:540}));await page.keyboard.press('e');await page.waitForFunction(()=>scene.hub?.area==='city')
 await page.evaluate(()=>scene.hub.change('city',{x:1200,y:345}));await page.keyboard.press('e');await page.waitForFunction(()=>scene.hub?.area==='lodge');await shot('hub-lodge')
 await page.evaluate(()=>scene.hub.change('lodge',{x:480,y:485}));await page.keyboard.press('e');await page.waitForFunction(()=>scene.hub?.area==='city')
 assert.deepEqual(errors,[]);console.log('HUB city → woodland → expedition → return → interior → city OK')
}finally{await browser.close()}
