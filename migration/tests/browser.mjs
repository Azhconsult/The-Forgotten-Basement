import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createCanvas,loadImage} from '@napi-rs/canvas'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']})
const errors=[]
async function open(url){
 const page=await browser.newPage({viewport:{width:1280,height:920}})
 page.on('pageerror',err=>{if(errors.length<4)console.error(err.message,err.stack?.slice(0,320));errors.push(err.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 page.on('requestfailed',r=>errors.push(r.url().slice(0,90)))
 await page.goto(url,{timeout:60000})
 return page
}
const folder=process.env.REPORT_DIR||'migration/reports/duel'
fs.mkdirSync(folder,{recursive:true})
const url=process.env.PREVIEW||pathToFileURL('dist/Forgotten.html').href
const save=(name,data)=>fs.writeFileSync(folder+'/'+name,data)
const snap=async(page,sel)=>Buffer.from((await page.evaluate(s=>document.querySelector(s).toDataURL(),sel)).split(',')[1],'base64')
const state=`({p,slots,health:HurtRig.state(),rogue:RogueActions.state(),idle:IdleRig.state(),death:DeathRig.state(),fx:FX.state(),projectiles,attack,chargeState,shots,hits,cd,lastRelease,actors:WolfLab.room.actors,kills:WolfLab.room.kills,time:WolfLab.room.time,zones:WolfLab.room.zones,arrows:WolfLab.room.arrows,pending:WolfLab.room.pending})`
const frames=[]
async function compare(a,b,i){
 const arr=await Promise.all([a,b].map(async png=>{
  const c=createCanvas(960,540).getContext('2d')
  c.drawImage(await loadImage(png),0,0)
  return c.getImageData(0,0,960,540).data
 }))
 let different=0
 for(let j=0;j<arr[0].length;j+=4)if([0,1,2,3].some(k=>arr[0][j+k]!==arr[1][j+k]))different++
 frames.push({i,different})
 console.log('frame',i,different)
 if(i===28||i===90){save('phaser-'+i+'.png',b);if(different)save('archive-'+i+'.png',a)}
}
try{
 console.log(browser.version(),url)
 const port=await open(url+'?replay')
 await port.waitForFunction(()=>window.lab&&lab.snapshot().p.x===480,null,{timeout:30000})
 const meta=await port.evaluate(()=>({sha:document.querySelector('#build').title,version:document.querySelector('#build').textContent,ua:navigator.userAgent,renderer:scene.game.renderer.type,canvas:document.querySelectorAll('canvas').length,sprites:scene.children.list.filter(x=>x.type==='Sprite').length,assets:scene.textures.getTextureKeys(),ready:performance.now(),heap:performance.memory?.usedJSHeapSize}))
 console.log(meta.version,meta.sprites,meta.ready)
 assert(meta.sprites>=6&&meta.canvas===1)
 const old=await open(pathToFileURL('fantasy/dist/preview.html').href)
 await old.waitForFunction('window.__test?.ready&&WolfArt.ready()&&Heath.ready()')
 await old.evaluate(`window.requestAnimationFrame=()=>0`)
 await old.waitForTimeout(100)
 await old.evaluate(`$('landscape').value='0';chooseRoom('duel');clearInput();reset();draw()`)
 const script=[
  [0,'',false],[9,'d',true],[17,'d',false],[20,'gear',true],[28,'arrowright',true],
  [46,'',false],[65,'',false],[90,'',false],[125,'',false],[180,'arrowright',false],[240,'',false]]
 let prev=0
 const digest=createHash('sha256')
 for(const [i,k,down] of script){
  const n=i-prev;prev=i
  const expected=await old.evaluate(`(()=>{const log=[];for(let i=0;i<${n};i++){update(1/60);log.push(JSON.stringify(${state}))} return log})()`)
  const actual=await port.evaluate(n=>{const log=[];for(let i=0;i<n;i++){lab.step();log.push(JSON.stringify(lab.snapshot()))}return log},n)
  for(const [j,x] of expected.entries()){
   assert.deepEqual(JSON.parse(actual[j]),JSON.parse(x),'step '+(i-n+j+1))
   digest.update(x)
  }
  if(k==='gear'){
   await old.evaluate("wear('hood',true)")
   await port.locator('[data-key=hood]').click()
  }else if(k){
   const code=k==='d'?'d':'ArrowRight'
   for(const p of [old,port])await p.keyboard[down?'down':'up'](code)
  }
  await old.evaluate('draw()')
  await port.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
  await compare(await snap(old,'#scene'),await snap(port,'#play canvas'),i)
 }
 const end=await port.evaluate(()=>lab.snapshot())
 console.log('end',end.hits,end.kills,errors.slice(0,2))
 assert(end.kills===1&&end.hits>0)
 const bench=async p=>p.evaluate(async()=>{
  const times=[]
  let prev=performance.now()
  for(let i=0;i<60;i++){await new Promise(r=>requestAnimationFrame(r));const t=performance.now();times.push(t-prev);prev=t}
  times.sort((a,b)=>a-b)
  return {median:times[30],p95:times[56],heap:performance.memory?.usedJSHeapSize}
 })
 await old.close()
 await port.setViewportSize({width:720,height:700})
 await port.locator('#restart').click()
 await port.keyboard.down('a')
 await port.waitForFunction(()=>lab.snapshot().p.x<478)
 await port.keyboard.up('a')
 await port.keyboard.down('p')
 // Phaser consumes DOM key events at the next PRE_UPDATE. Start measuring after the pause event.
 await port.waitForFunction(()=>scene.clock.paused&&document.getElementById('pause').textContent==='Продолжить')
 await port.keyboard.up('p')
 const freeze=await port.evaluate(()=>lab.snapshot().time)
 await port.waitForTimeout(160)
 assert.equal(await port.evaluate(()=>lab.snapshot().time),freeze)
 await port.locator('#step').click()
 assert.equal(await port.evaluate(()=>lab.snapshot().time),freeze+1/60)
 await port.setViewportSize({width:1280,height:920})
 await port.locator('#restart').click()
 const timing=await bench(port)
 assert.equal(errors.length,0)
 const report={meta,steps:prev,digest:digest.digest('hex'),frames,hits:end.hits,kills:end.kills,timing,errors}
 console.log(JSON.stringify(report))
 save('report.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
