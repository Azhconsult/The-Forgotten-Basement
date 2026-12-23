import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {drive} from './casemates-play.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const {seed,tape,bosses}=drive(28,0,true)
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-gpu','--no-sandbox']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1300,height:840}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('dist/Casemates.html').href+'?inspect&seed='+seed)
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme)
 await page.evaluate(()=>scene.clock.paused=true)
 const dir=process.env.CASE_SHOTS||'/tmp/case'
 mkdirSync(dir,{recursive:true})
 for(const [i,commands] of tape.entries()){
  const info=await page.evaluate(frames=>{
   const r=scene.expedition,g=r.game
   for(const events of frames){
    for(const ev of events){
     if(ev==='drink'){g.action('drink');continue}
     const [x,y,aim]=ev
     for(const [k,on] of [['a',x<0],['d',x>0],['w',y<0],['s',y>0]])g.key(aim?({a:'arrowleft',d:'arrowright',w:'arrowup',s:'arrowdown'})[k]:k,on)
    }
    r.step()
   }
   return {id:r.room.id,depth:r.space.depth,name:r.guardian.variant.name,hp:g.snapshot().health.hp,won:r.guardian.s.defeated}
  },commands)
  console.log(info);assert(info.won&&info.hp>0)
  await page.waitForTimeout(240)
  assert.deepEqual(errors,[])
  await page.screenshot({path:dir+'/cleared-'+i+'.jpg',quality:94})
  await page.evaluate(()=>{const r=scene.expedition;r.game.clearInput();r.use();r.use()})
  if(!i)await page.waitForFunction(()=>scene.campaign.floor===2&&!scene.crossing)
 }
 await page.waitForSelector('#cellMenu[open]',{timeout:4000})
 const message=await page.textContent('#cellMenu p')
 assert(message.includes('Оба этажа пройдены'))
 assert.equal(bosses.length,2)
 await page.screenshot({path:dir+'/won.jpg',quality:94})
 await page.click('#goRun')
 await page.waitForFunction(()=>scene.campaign.floor===1&&scene.expedition.room.id===84)
 assert.deepEqual(errors,[])
 console.log(message)
}finally{await browser.close()}
