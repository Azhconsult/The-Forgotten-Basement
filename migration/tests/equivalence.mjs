import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox']})
const folder=process.env.REPORT_DIR||'dist/qa'
fs.mkdirSync(folder,{recursive:true})
const reports=[],errors=[]
const state=`({p,slots,health:HurtRig.state(),rogue:RogueActions.state(),idle:IdleRig.state(),death:DeathRig.state(),fx:FX.state(),projectiles,attack,chargeState,shots,hits,cd,lastRelease,actors:WolfLab.room.actors,kills:WolfLab.room.kills,time:WolfLab.room.time,zones:WolfLab.room.zones,arrows:WolfLab.room.arrows,pending:WolfLab.room.pending})`
try{
 const old=await browser.newPage(),port=await browser.newPage()
 for(const page of [old,port])page.on('pageerror',e=>{if(!errors.length)console.error(e.message);errors.push(e.message)})
 await old.goto(pathToFileURL('fantasy/dist/preview.html').href)
 await old.waitForFunction('window.__test?.ready&&WolfArt.ready()&&Heath.ready()')
 await old.evaluate('window.requestAnimationFrame=()=>0')
 await port.goto(pathToFileURL('dist/Forgotten.html').href+'?replay')
 await port.waitForFunction(()=>window.lab)
 async function compare(name,archive,modern,steps,shot=false){
  const run=(page,init,step,record)=>page.evaluate(`(async()=>{${init};const log=[];for(let i=0;i<${steps};i++){${step};log.push(JSON.stringify(${record}))}
   const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(log.join('\\n')))
   return [...new Uint8Array(data)].map(x=>x.toString(16).padStart(2,'0')).join('')})()`)
  const a=await run(old,archive,'update(1/60)',state)
  const b=await run(port,modern,'lab.step()','lab.snapshot()')
  console.log(name,steps,a===b)
  assert.equal(b,a,name)
  let pixels=null
  if(shot){
   await old.evaluate('draw()')
   await port.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
   const png=await port.evaluate(()=>document.querySelector('#play canvas').toDataURL())
   const ref=await old.evaluate('cv.toDataURL()')
   const buf=Buffer.from(png.split(',')[1],'base64')
   fs.writeFileSync(folder+'/'+name+'.png',buf)
   const rgba=async url=>{
    const c=createCanvas(960,540).getContext('2d')
    c.drawImage(await loadImage(Buffer.from(url.split(',')[1],'base64')),0,0)
    return c.getImageData(0,0,960,540).data
   }
   const a=await rgba(png),b=await rgba(ref)
   pixels=0
   for(let j=0;j<a.length;j+=4)if([0,1,2,3].some(k=>a[j+k]!==b[j+k]))pixels++
   if(pixels)fs.writeFileSync(folder+'/'+name+'-ref.png',Buffer.from(ref.split(',')[1],'base64'))
   console.log('pixels',name,pixels)
  }
  reports.push({name,steps,sha256:a,pixels})
 }
 const start="clearInput();$('landscape').value='0';chooseRoom('duel');preset({});"
 const fresh="lab.settings.layout=0;lab.start('duel');lab.preset({});"
 await compare('smoke',start+"keys.add('a');smokeStep()",fresh+"lab.key('a',true);lab.action('smoke')",8,true)
 await compare('hit',start+"directHurt()",fresh+"lab.action('hit')",8,true)
 await compare('fatal',start+"fatalHit()",fresh+"lab.action('kill')",43,true)
 await compare('fallen','','',60)
 for(const [i,spec] of [
 {shape:'hammer',elements:['fire','cold'],emission:2,split:true,pierce:true,profile:'rapid'},
 {shape:'triangle',elements:['storm','light'],motion:'wave',emission:3},
 {shape:'orb',motion:'homing',elements:['shadow','poison'],profile:'heavy'},
 {delivery:'ring',elements:['storm']},{delivery:'field',emission:2,motion:'homing',elements:['fire','cold']},
 {delivery:'beam',emission:3,charge:true,elements:['shadow','fire']}
 ].entries()){
  const cfg=JSON.stringify(spec)
  await compare('cast'+i,start+'preset('+cfg+');attackKeys.add("arrowright");queuedAim=aimInput()',fresh+'lab.preset('+cfg+');lab.key("arrowright",true)',i===5?90:23,i===0)
  await compare('release'+i,'attackKeys.clear()','lab.key("arrowright",false)',90)
 }
 await compare('lab',"clearInput();chooseRoom('targets');preset({})","lab.start('targets');lab.preset({})",20,true)
 assert.deepEqual(errors,[])
 fs.writeFileSync(folder+'/comparison.json',JSON.stringify(reports,null,2))
}finally{await browser.close()}
