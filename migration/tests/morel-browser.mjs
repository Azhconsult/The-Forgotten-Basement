// Run after npm run build on the current two-boss integration.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(pathToFileURL('dist/Forgotten.html').href+'?duel=morel')
 await page.waitForFunction(()=>window.scene?.expedition?.guardian?.morel)
 const result=await page.evaluate(()=>{
  scene.game.loop.sleep()
  const run=scene.expedition,b=run.guardian
  let phase2=false,frames=0
  // Only game inputs change the fight. Render every third step.
  for(let i=0;i<7200&&!b.s.defeated&&!lab.snapshot().health.dead;i++){
   const {p,arrows}=lab.snapshot(),s=b.s,m=b.morel
   const side=p.x<s.x?-1:1,dx=Math.abs(s.x-p.x)
   const threat=arrows.find(a=>Math.abs(a.x-p.x)<85&&Math.abs(a.y-p.y)<35&&Math.cos(a.a)*(p.x-a.x)>0)
   let dest=s.y-(m.stage==='window'&&m.side===side?59:27)
   if(threat)dest=p.y+(p.y>=threat.y?80:-80)
   const k=dx<190?side:dx>290?-side:0
   const inputs={arrowright:side<0,arrowleft:side>0,w:p.y>dest+3,s:p.y<dest-3,a:k<0,d:k>0}
   for(const [key,val] of Object.entries(inputs))lab.key(key,val)
   run.step()
   if(i%3===0){scene.game.step(performance.now(),0);frames++}
   if(s.phase===2)phase2=true
  }
  const coins=run.drops.coins
  for(let i=0;i<210;i++)run.step()
  return {key:b.variant.key,phase2,dead:b.s.defeated,hp:lab.snapshot().health.hp,
   shots:lab.snapshot().shots,frames,coins,after:run.drops.coins,arrows:lab.snapshot().arrows.length,
   rewards:run.drops.list(run.space.id).filter(d=>d.id==='guardian').length}
 })
 console.log(result)
 assert.equal(result.key,'prison-1-1')
 assert.ok(result.phase2&&result.dead&&result.hp>0)
 assert.deepEqual([result.coins,result.after,result.arrows,result.rewards],[2,2,0,1])
 await page.goto(pathToFileURL('dist/Forgotten.html').href+'?arena&boss=morel')
 await page.waitForFunction(()=>document.querySelector('#phase')?.textContent)
 const matches=await page.evaluate(()=>{
  const el=id=>document.getElementById(id)
  return [0,1,2,3,4,5].map(rank=>{
   const sel=el('morelRank')
   sel.selectedIndex=rank;sel.dispatchEvent(new Event('change'))
   el('pauseBtn').click()
   for(let i=0;i<62;i++)el('next').click()
   const canvas=document.querySelector('canvas'),frame=canvas.toDataURL()
   el('prev').click();el('next').click()
   return frame===canvas.toDataURL()
  })
 })
 console.log('Rewind pixel matches',matches)
 assert.ok(matches.every(Boolean))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
