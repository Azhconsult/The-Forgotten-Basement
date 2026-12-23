import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-gpu','--no-sandbox']})
const page=await browser.newPage({offline:true,viewport:{width:1366,height:840}})
const errors=[],out=process.env.CRAWL_FRAMES
if(out)mkdirSync(out,{recursive:true})
let index=0
page.on('pageerror',e=>errors.push(e.message))
try{
 await page.goto(pathToFileURL('dist/Casemates.html').href+'?inspect&seed=29')
 await page.waitForFunction(()=>window.scene?.expedition?.space?.theme)
 for(const [id,seed,skip,n] of [['cen090',29,74,155],['cen091',30,43,120],['cen092',30,212,104],['cen094',29,98,96],['cen012',6,0,60]]){
  await page.keyboard.press('F8')
  await page.fill('#cellMenu input',String(seed))
  await page.selectOption('#cenPick',id)
  await page.click('#cenFight')
  await page.waitForFunction(id=>scene.expedition.game.snapshot().actors[0]?.type===id,id)
  const t=await page.evaluate(()=>{
   scene.clock.paused=true
   return scene.expedition.game.snapshot().time
  })
  await page.keyboard.press('Period')
  await page.waitForFunction(t=>scene.expedition.game.snapshot().time>t,t,{timeout:3000})
  const dt=await page.evaluate(skip=>{
   const r=scene.expedition,time=r.game.snapshot().time
   for(let i=0;i<skip;i++)r.step()
   return time
  },skip)
  assert(Math.abs(dt-t-1/60)<1e-6)
  const result=await page.evaluate(async({n,capture})=>{
   const r=scene.expedition,g=r.game,w=g.snapshot().actors[0]
   const cv=document.createElement('canvas'),ctx=cv.getContext('2d')
   cv.width=960;cv.height=540
   const frames=[],phases=new Set()
   let hit=null,x=w.x,y=w.y,peak=0
   for(let i=0;i<n;i++){
    for(let j=0;j<2;j++){
     const {p}=g.snapshot()
     if(w.type==='cen012'){
      for(const [k,on] of [['a',w.x<p.x-3],['d',w.x>p.x+3],['w',w.y<p.y-3],['s',w.y>p.y+3]])g.key(k,!hit&&on)
     }
     r.step()
     if(w.contacts&&!hit)hit=[g.snapshot().health.hp,g.snapshot().arrows.length]
     phases.add(w.phase)
     peak=Math.max(peak,w.motion?.crawl?.amp??0)
    }
    if(!capture)continue
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const canvas=scene.game.canvas,scale=canvas.width/960
    x+=.12*(w.x-x);y+=.12*(w.y-y)
    const fly=w.type==='cen012'
    const a=fly?0:Math.max(0,Math.min(512,x-224))
    const b=fly?0:Math.max(0,Math.min(288,y-150))
    ctx.drawImage(canvas,a*scale,b*scale,(fly?960:448)*scale,(fly?540:252)*scale,0,0,960,540)
    frames.push(cv.toDataURL('image/jpeg',.96).split(',')[1])
   }
   return {frames,hit,peak,phases:[...phases]}
  },{n,capture:!!out})
  console.log(id,result.hit,result.peak,result.phases)
  if(id==='cen012')assert.deepEqual(result.hit,[4.5,0])
  else assert(result.peak>.8)
  for(const frame of result.frames)writeFileSync(out+'/'+String(index++).padStart(4,'0')+'.jpg',Buffer.from(frame,'base64'))
  assert.deepEqual(errors,[])
 }
}finally{await browser.close()}
