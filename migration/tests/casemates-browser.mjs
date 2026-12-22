import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-gpu','--no-sandbox']})
const page=await browser.newPage({viewport:{width:1300,height:840}})
const errors=[]
page.on('pageerror',e=>{if(errors.length<4)console.error(e.message,e.stack?.slice(0,320));errors.push(e.message)})
page.on('requestfailed',r=>console.error('request failed',r.url().slice(0,120)))
const dir=process.env.CASE_SHOTS||'/tmp/case'
mkdirSync(dir,{recursive:true})
const shot=async n=>page.screenshot({path:dir+'/'+n+'.jpg',quality:92})
try{
 await page.goto(process.env.CASE_URL||pathToFileURL('dist/Casemates.html').href+'?inspect&seed=109')
 await page.waitForTimeout(1200)
 await shot('boot')
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme,null,{timeout:10000})
 await page.keyboard.down('d');await page.waitForTimeout(330);await page.keyboard.up('d')
 assert((await page.evaluate(()=>scene.expedition.game.snapshot().p.x))>480)
 const cases=await page.locator('#cellKind option').evaluateAll(nodes=>nodes.map(q=>q.value))
 const primary=['start','treasure','shop','trial','boss','SECRET','fight','hazard','bend','quad','double','long']
 for(const [index,k] of [...primary,...cases.filter(k=>!primary.includes(k))].entries()){
  await page.keyboard.press('F8')
  await page.selectOption('#cellDepth',index%2?'2':'1')
  await page.selectOption('#cellKind',k)
  await page.click('#goRoom')
  await page.waitForTimeout(240)
  const info=await page.evaluate(()=>{const r=scene.expedition;return [r.seed,r.space.type,r.space.form,r.space.depth,r.debris.blocks(r.space).length,r.traps.tiles.length,...r.debris.blocks(r.space).map(b=>'prop-'+b.art),...r.traps.tiles.map(t=>'prop-'+t.kind),'plan-'+r.space.plan?.architecture?.name]})
  console.log(k,info)
  if(k.startsWith('gate')){
   assert(await page.evaluate(side=>scene.expedition.space.segments.some(e=>e.side===side&&e.target==='boss'&&e.state==='open'),Number(k[4])))
   await shot(k);continue
  }
  assert(info.includes(k)||k==='hazard'&&info[5])
  if(primary.includes(k)||k.startsWith('plan-')||['prop-bones','prop-barrel','prop-jar'].includes(k))await shot(k)
 }
 await page.keyboard.press('F8')
 await page.click('#viewSheets')
 assert.equal(await page.locator('#cellMenu figure').count(),159)
 await page.keyboard.press('Escape')
 const perf=await page.evaluate(async()=>{
  const start=performance.now(),frames=[]
  let prev=start
  while(prev-start<3200){
   await new Promise(requestAnimationFrame)
   const t=performance.now();frames.push(t-prev);prev=t
  }
  return {fps:frames.length*1000/(prev-start),p95:frames.sort((a,b)=>a-b)[Math.floor(.95*frames.length)],heap:performance.memory?.usedJSHeapSize}
 })
 console.log(perf)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
