// Take an unscaled, four-view contact sheet of the actual entrances in the offline build.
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
 await page.goto(pathToFileURL('dist/Casemates.html').href+'?inspect&seed=109')
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme)
 const views=[]
 for(const side of [0,2,3,1]){
  await page.keyboard.press('F8')
  await page.selectOption('#cellDepth',side%2?'2':'1')
  await page.selectOption('#cellKind','gate'+side)
  await page.click('#goRoom')
  await page.waitForFunction(n=>scene.expedition.space.segments.some(e=>e.side===n&&e.target==='boss'&&e.state==='open'),side)
  await page.waitForTimeout(150)
  const {x,y,width,height}=await page.locator('#play').boundingBox()
  const [cx,cy]=await page.evaluate(()=>{
   const r=scene.expedition,p=r.game.snapshot().p
   return [p.x-Math.max(0,Math.min(r.space.width-960,p.x-480)),p.y-Math.max(0,Math.min(r.space.height-540,p.y-270))]
  })
  const u=side===1?width-460:side===3?0:cx*width/960-230
  const v=side===0?0:side===2?height-306:cy*height/540-153
  const view=await page.screenshot({clip:{x:Math.round(x+u),y:Math.round(y+v),width:460,height:306}})
  views.push('data:image/png;base64,'+view.toString('base64'))
  const key=['w','d','s','a'][side]
  await page.keyboard.down(key)
  await page.waitForFunction(()=>scene.expedition.room.type==='boss',null,{timeout:3500})
  await page.keyboard.up(key)
  assert.equal(await page.evaluate(()=>scene.expedition.space.ports.length),1)
 }
 const sheet=await browser.newPage({offline:true,viewport:{width:926,height:618}})
 await sheet.setContent('<body style="display:grid;grid-template-columns:460px 460px;gap:6px;margin:0;background:#20191c">'+views.map(src=>'<img src="'+src+'">').join('')+'</body>')
 await sheet.screenshot({path:out+'/Boss-Gates-rc3.png'})
 assert.deepEqual(errors,[])
 console.log('All four thresholds crossed by keyboard. One entry on each arena.')
}finally{await browser.close()}
