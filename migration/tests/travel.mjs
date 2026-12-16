import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']})
const folder=process.env.REPORT_DIR||'dist/qa'
fs.mkdirSync(folder,{recursive:true})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1280,height:920}})
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>{errors.push(e.message);if(errors.length<3)console.error(e.message)})
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.goto(pathToFileURL('dist/Forgotten.html').href+'?replay')
 await page.waitForFunction(()=>window.lab)
 await page.click('#dungeon')
 await page.waitForFunction(()=>scene.expedition?.room.id===84)
 const shot=async label=>{await page.locator('#play canvas').screenshot({path:folder+'/'+label+'.png'})}
 assert.deepEqual(await page.evaluate(()=>scene.expedition.doorStates()),['open','open','open','open'])
 await shot('map')
 const check=await page.evaluate(()=>{
  const count=()=>[scene.input.keyboard.listenerCount('keydown'),scene.input.keyboard.listenerCount('keyup'),scene.game.scene.scenes.length,scene.game.events.listenerCount('blur')]
  const before=count(),r=scene.expedition
  for(let i=0;i<48;i++){
   if(!r.move(1)||!r.move(-1))throw Error('locked')
  }
  for(let i=0;i<12;i++)document.querySelector('#restart').click()
  return {before,after:count(),visits:Object.values(r.map.rooms).filter(q=>q.visited).length}
 })
 console.log(check)
 assert.deepEqual(check.before,check.after);assert.equal(check.visits,2)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>scene.expedition.room.id===84&&lab.snapshot().p.y<=100)
 await page.keyboard.up('w')
 await page.keyboard.press('e')
 assert.equal(await page.evaluate(()=>scene.expedition.room.id),84)
 await shot('door-approach')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>scene.expedition.room.id===71)
 await page.keyboard.up('w')
 const arrived=await page.evaluate(()=>lab.snapshot().p)
 assert(Math.abs(arrived.x-480)<2&&arrived.y>400&&arrived.y<=436,'must enter from south, not room center')
 await shot('battle')
 assert.deepEqual(await page.evaluate(()=>scene.expedition.doorStates()),['shut','shut','shut','wall'])
 // Force only the visual-state input, then restore it before the unchanged death test.
 const gates=await page.evaluate(()=>{
  const r=scene.expedition,old=r.room.cleared
  r.room.cleared=true
  const states=r.doorStates()
  r.room.cleared=old
  return states
 })
 assert.deepEqual(gates,['open','open','open','wall'])
 await page.evaluate(()=>lab.action('kill'))
 await page.waitForFunction(()=>lab.snapshot().health.dead)
 await page.keyboard.press('r')
 await page.waitForFunction(()=>scene.expedition.room.id===84&&!lab.snapshot().health.dead)
 await page.selectOption('#mode','duel')
 await page.waitForFunction(()=>!scene.expedition&&lab.snapshot().actors.length===1)
 assert.deepEqual(errors,[])
 fs.writeFileSync(folder+'/travel.json',JSON.stringify({browser:browser.version(),check,seed:2093922135,transitions:96,errors},null,2))
 console.log('Chromium W through door, E cannot bypass, death, R, lab return OK')
}finally{await browser.close()}

await import('./profile-browser.mjs')

await import('./hub-browser.mjs')
