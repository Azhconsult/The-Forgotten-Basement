import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-gpu','--no-sandbox']})
const page=await browser.newPage({offline:true,viewport:{width:1366,height:840}})
const errors=[]
page.on('pageerror',e=>{if(errors.length<2)console.error(e.stack?.slice(0,320));errors.push(e.message)})
const dir=process.env.CASE_SHOTS||'/tmp/encounters'
mkdirSync(dir,{recursive:true})
const shot=async n=>{
 await page.waitForTimeout(300)
 await page.screenshot({path:dir+'/'+n+'.jpg',quality:94})
 assert.deepEqual(errors,[])
}
try{
 await page.goto(pathToFileURL('dist/Casemates.html').href+'?inspect&seed=29')
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme)
 assert.equal(await page.inputValue('#framing'),'follow')
 async function start(kind,seed=29){
  await page.keyboard.press('F8')
  await page.fill('#cellMenu input',String(seed))
  if(['boss','bend'].includes(kind)){
   await page.selectOption('#cellDepth','1')
   await page.selectOption('#cellKind',kind);await page.click('#goRoom')
  }else if(kind==='web'){
   await page.selectOption('#cenPick','cen050');await page.click('#cenFight')
  }else await page.click('[data-pack="'+kind+'"]')
  await page.waitForFunction(()=>!document.querySelector('#cellMenu').open&&scene.expedition.space.type!=='start')
  return page.evaluate(kind=>{
   scene.clock.paused=true
   const r=scene.expedition,s=r.game.snapshot()
   return {id:r.seed,form:r.space.form,group:s.actors.map(w=>w.type),boss:r.guardian.variant.name}
  },kind)
 }
 for(const pack of ['swarm','worms','rats','shots']){
  const info=await start(pack,pack==='shots'?30:29)
  console.log(pack,info.group)
  assert(info.group.length>=4&&new Set(info.group).size<=2)
  await page.evaluate(()=>{const r=scene.expedition;for(let i=0;i<60;i++)r.step()})
  await shot(pack)
  await page.evaluate(pack=>{
   const r=scene.expedition
   for(let i=0;i<360;i++){
    r.step()
    const {actors,arrows}=r.game.snapshot()
    if(pack==='shots'?arrows.length>=2:actors.some(w=>w.phase==='active'&&w.age>.18))break
   }
  },pack)
  await shot(pack+'-active')
 }
 const g=await start('bend')
 assert.equal(g.form,'bend')
 await shot('bend')
 await page.keyboard.press('F9')
 await page.selectOption('#framing','overview');await page.keyboard.press('Escape')
 await shot('overview')
 await page.keyboard.press('F9')
 await page.selectOption('#framing','follow');await page.keyboard.press('Escape')
 await start('web')
 const web=await page.evaluate(()=>{
  scene.clock.paused=true
  const r=scene.expedition
  for(let i=0;i<550&&r.game.snapshot().silk!==1;i++)r.step()
  return r.game.snapshot().silk
 })
 assert.equal(web,1)
 await shot('web')
 const boss=await start('boss',106)
 assert(boss.boss.includes('споронос'))
 const hp=await page.evaluate(()=>{
  const r=scene.expedition,b=r.guardian.s
  for(let i=0;i<600&&!(b.attack==='roots'&&b.ticks===30&&b.state==='windup');i++)r.step()
  if(b.attack!=='roots')throw Error('no root cast')
  return r.game.snapshot().health.hp
 })
 await shot('spore')
 const exit=await page.evaluate(()=>{
  const r=scene.expedition,g=r.game
  g.key('w',true)
  for(let i=0;i<33;i++)r.step()
  g.key('w',false)
  const s=g.snapshot()
  return {hp:s.health.hp,buds:s.actors.filter(w=>w.type==='runner').length}
 })
 console.log('roots',hp,exit)
 assert.equal(exit.hp,hp);assert.equal(exit.buds,2)
 await shot('dodged')
}finally{await browser.close()}
