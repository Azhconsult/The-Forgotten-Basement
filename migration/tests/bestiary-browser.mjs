import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pool} from '../src/bestiary/catalog.js'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-gpu','--no-sandbox']})
const page=await browser.newPage({offline:true,viewport:{width:1366,height:840}})
const errors=[]
page.on('pageerror',e=>{if(errors.length<2)console.error(e.stack?.slice(0,320));errors.push(e.message)})
const dir=process.env.CASE_SHOTS||'/tmp/bestiary'
mkdirSync(dir,{recursive:true})
const shot=async n=>page.screenshot({path:dir+'/'+n+'.jpg',quality:94})
try{
 await page.goto(pathToFileURL('dist/Casemates.html').href+'?inspect&seed=28')
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme)
 assert.equal(await page.locator('#cenPick option').count(),pool.length)
 for(const s of pool){
  await page.keyboard.press('F8')
  await page.selectOption('#cenPick',s.id)
  assert.equal(await page.locator('#play canvas').count(),1)
  assert.equal(await page.locator('#cenPanel canvas').count(),0)
  await page.waitForFunction(()=>document.querySelector('#cenPanel img').naturalWidth===112)
  if(s.id==='cen020')await shot('menu')
  await page.click('#cenFight')
  await page.waitForFunction(id=>scene.expedition.game.snapshot().actors[0]?.type===id,s.id,{timeout:3500})
  const result=await page.evaluate(()=>{
   scene.clock.paused=true
   const r=scene.expedition,actor=r.game.snapshot().actors[0]
   for(let i=0;i<480&&actor.phase!=='windup';i++)r.step()
   return [r.space.depth,actor.phase,r.game.snapshot().actors.length]
  })
  console.log(s.id,...result)
  assert.equal(result[0],s.floor)
  await page.waitForTimeout(100)
  await shot(s.id)
  await page.evaluate(()=>{
   const r=scene.expedition,actor=r.game.snapshot().actors[0]
   for(let i=0;i<90&&actor.phase==='windup';i++)r.step()
   for(let i=0;i<7;i++)r.step()
  })
  await page.waitForTimeout(110)
  assert.deepEqual(errors,[])
 }
}finally{await browser.close()}
