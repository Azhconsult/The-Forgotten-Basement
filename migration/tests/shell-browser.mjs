// Real Phaser combat. Drive only the game inputs, not health, gear or timers.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 for(const rank of [0,4]){
 await page.goto(pathToFileURL('dist/Forgotten.html').href+'?duel=shell&rank='+rank)
 await page.waitForFunction(()=>window.scene?.expedition?.guardian?.shell)
 const result=await page.evaluate(()=>{
  scene.game.loop.sleep()
  const run=scene.expedition,b=run.guardian
  let phase2=false,frames=0,cooling=0
  for(let i=0;i<9600&&!b.s.defeated&&!lab.snapshot().health.dead;i++){
   const {p,arrows}=lab.snapshot(),s=b.s,m=b.shell
   const side=p.x<s.x?-1:1,dx=Math.abs(s.x-p.x)
   const threat=arrows.find(a=>Math.abs(a.x-p.x)<110&&Math.abs(a.y-p.y)<38&&Math.cos(a.a)*(p.x-a.x)>0)
   let dest=s.y-28
   if(threat)dest=p.y+(p.y>=threat.y?80:-80)
   if(m.stage==='wind'&&m.kind==='rush'&&m.time>7)dest=s.y+134
   if(m.stage==='active'&&m.kind==='rush')dest=s.y+134
   if(m.stage==='cool')cooling++
   const cross=(s.x<242&&side<0||s.x>718&&side>0)&&Math.abs(s.y-p.y)>60
   const k=cross?-side:dx<190?side:dx>290?-side:0
   const inputs={arrowright:side<0,arrowleft:side>0,w:p.y>dest+3,s:p.y<dest-3,a:k<0,d:k>0}
   for(const [key,val] of Object.entries(inputs))lab.key(key,val)
   run.step()
   if(i%4===0){scene.game.step(performance.now(),0);frames++}
   if(s.phase===2)phase2=true
  }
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
