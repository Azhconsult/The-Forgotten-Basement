import {installDuelDriver} from './duel-driver.mjs'
// Real Phaser combat. Drive only the game inputs, not health, gear or timers.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
try{
 const page=await browser.newPage(),errors=[]
 await page.addInitScript(installDuelDriver)
 page.on('pageerror',e=>errors.push(String(e)))
 for(const rank of [0,4]){
 await page.goto(pathToFileURL('dist/Forgotten.html').href+'?duel=shell&rank='+rank)
 await page.waitForFunction(()=>window.scene?.expedition?.guardian?.shell)
 const result=await page.evaluate(()=>{
  scene.game.loop.sleep()
  const run=scene.expedition,b=run.guardian
  let phase2=false,frames=0,cooling=0
  for(let i=0;i<9600&&!b.s.defeated&&!lab.snapshot().health.dead;i++){
   const s=b.s,{input,shift}=duelDriver(b,lab.snapshot())
   const map={ArrowRight:'arrowright',ArrowLeft:'arrowleft',KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'}
   for(const [key,val] of Object.entries(input))lab.key(map[key],val)
   if(shift)lab.action('smoke')
   if(b.shell.stage==='cool')cooling++
   run.step()
   if(i%4===0){scene.game.step(performance.now(),0);frames++}
   if(s.phase===2)phase2=true
  }
  lab.clearInput()
  const coins=run.drops.coins
  for(let i=0;i<210;i++)run.step()
  return {key:b.variant.key,phase2,dead:b.s.defeated,hp:lab.snapshot().health.hp,
   shots:lab.snapshot().shots,frames,coins,after:run.drops.coins,arrows:lab.snapshot().arrows.length,
   cooling,remaining:b.s.hp,rewards:run.drops.list(run.space.id).filter(d=>d.id==='guardian').length}
 })
 console.log(result)
 assert.equal(result.key,'prison-1-3')
 assert.ok(result.phase2&&result.dead&&result.hp>0&&result.cooling>=180)
 const bonus=rank?2:0
 assert.deepEqual([result.coins,result.after,result.arrows,result.rewards],[bonus,bonus,0,1])
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
