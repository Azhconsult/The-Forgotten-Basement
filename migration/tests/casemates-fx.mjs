import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-gpu','--no-sandbox']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1300,height:840}}),errors=[]
 const out=process.env.CASE_SHOTS||'/tmp/case'
 mkdirSync(out,{recursive:true})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('dist/Casemates.html').href+'?inspect&seed=28')
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme)
 async function open(k){
  await page.keyboard.press('F8')
  await page.selectOption('#cellDepth','2')
  await page.selectOption('#cellKind',k)
  await page.click('#goRoom')
  await page.waitForSelector('#cellMenu',{state:'hidden'})
  await page.evaluate(()=>scene.clock.paused=true)
 }
 const snap=async name=>{
  await page.waitForTimeout(140)
  await page.locator('#play').screenshot({path:out+'/'+name+'.jpg',quality:92})
 }
 await open('hazard')
 for(const [clock,name] of [[35,'pads'],[110,'warning'],[140,'spikes']]){
  await page.evaluate(n=>{const r=scene.expedition;r.traps.clock=n;r.step()},clock)
  await snap(name)
 }
 await open('prop-barrel')
 const state=await page.evaluate(()=>{
  const r=scene.expedition,b=r.debris.blocks(r.space).find(b=>b.art==='barrel')
  r.debris.strike(r.space,r.drops,b)
  r.drops.add(r.space.id,'sample','coin',1,131,{x:b.x-85,y:b.y})
  return b.state
 })
 assert.equal(state,'damaged')
 await snap('fuse')
 await page.evaluate(()=>{
  const r=scene.expedition,b=r.debris.blocks(r.space).find(b=>b.art==='barrel')
  r.debris.strike(r.space,r.drops,b);r.game.pruneBlocks()
  for(let i=0;i<17;i++)r.step()
 })
 await snap('blast')
 await open('start')
 assert(await page.evaluate(()=>scene.expedition.plant()))
 await snap('bomb')
 assert.deepEqual(errors,[])
 console.log('Six phases captured without page errors.')
}finally{await browser.close()}
