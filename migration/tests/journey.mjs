import {guardianInput} from './guardian-input.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox']})
const p=await b.newPage({viewport:{width:1360,height:940}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const output=process.env.REPORT_DIR||'dist/qa'
fs.mkdirSync(output,{recursive:true})
const shot=name=>p.locator('#play').screenshot({path:output+'/'+name+'.png'})
const canvas=p.locator('#play canvas').first()
const map=async(x,y)=>{
 const r=await canvas.boundingBox()
 await p.mouse.click(r.x+(807+x*140/2400)*r.width/960,r.y+(16+y*140/2400)*r.height/540)
}
const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tfb.world.guild.v1')))
const wait=ms=>p.waitForTimeout(ms)
const enter=async()=>{
 await p.keyboard.down('w')
 await p.locator('#guide').waitFor({timeout:4000})
 await p.keyboard.up('w')
 await shot('prison-inside')
}
try{
 await p.goto((process.env.GAME_URL||pathToFileURL('dist/Forgotten.html').href)+'?world&replay')
 await p.locator('#track').waitFor()
 await p.locator('#seed').evaluate(e=>e.value='9979')
 await map(632,803)
 await p.locator('#action').filter({hasText:'Мирон'}).waitFor({timeout:17000})
 await p.keyboard.press('e')
 await p.locator('[data-do="charge"]').click()
 await p.keyboard.press('Escape')
 assert.equal((await state()).state.cityBombs,1)
 await map(620,1408)
 await p.locator('[data-do="stop"]').waitFor({state:"hidden",timeout:18000})
 await wait(500)
 await map(2015,1410)
 await wait(600)
 await p.locator('[data-do="stop"]').waitFor({state:"hidden",timeout:28000})
 await p.keyboard.down('w');await wait(450);await p.keyboard.up('w')
 await p.keyboard.press('e');await wait(250)
 await shot('prison-closed')
 assert(!(await state()).state.prisonOpen)
 await p.keyboard.press('q');await p.waitForFunction(()=>JSON.parse(localStorage.getItem("tfb.world.guild.v1")).state.prisonOpen,{},{timeout:5000});await wait(400)
 await shot('prison-open')
 assert((await state()).state.prisonOpen)
 assert.equal((await state()).state.cityBombs,0)
 await enter()

 await p.evaluate(()=>{window.times=[];let last=performance.now();requestAnimationFrame(function tick(t){times.push(t-last);last=t;requestAnimationFrame(tick)})})
 const info=()=>p.evaluate(()=>{
  const r=scene.expedition,s=lab.snapshot()
  return {x:s.p.x,y:s.p.y,hp:s.health.hp,id:r.room.id,clear:r.room.cleared,actors:s.actors.filter(a=>a.hp).map(a=>[a.x,a.y,a.hp]),keys:r.drops.keys}
 })
 const down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k),press=k=>p.keyboard.press(k)
 const until=async(k,fn,ms=12000)=>{
  await down(k)
  const start=Date.now()
  try{while(!fn(await info())){if(Date.now()-start>ms)throw Error('timeout '+k);await wait(22)}}finally{await up(k)}
  console.log(k,await info())
 }
 await up('w')
 await until('s',s=>s.y>=473)
 await press('q');await until('w',s=>s.y<350)
 await wait(1400)
 await until('s',s=>s.id===97);await shot('secret')
 await until('w',s=>s.id===84)
 await until('w',s=>s.y<=292)
 await until('d',s=>s.id===85)
 await until('d',s=>s.id===86,18000)
 await down('ArrowRight')
 await wait(6000);if(!(await info()).clear)await until("s",s=>s.y>=300)
 await p.waitForFunction(()=>scene.expedition.room.cleared,{},{timeout:20000})
 await up('ArrowRight')
 if((await info()).y>290)await until('w',s=>s.y<=288)
 await until('d',s=>s.id===87,18000)
 await shot('guardian-start')
 const started=Date.now()
 let held=[],phaseSeen=false
 const keyboard=k=>k.replace('arrowright','ArrowRight').replace('arrowleft','ArrowLeft')
 while(true){
  const {s,player,dead}=await p.evaluate(()=>({
   s:scene.expedition.guardian.s,player:{x:lab.snapshot().p.x,y:lab.snapshot().p.y},dead:lab.snapshot().health.dead
  }))
  assert(!dead&&Date.now()-started<180000,JSON.stringify(s))
  if(s.defeated)break
  const next=guardianInput(s,player).map(keyboard)
  for(const k of held)if(!next.includes(k))await up(k)
  for(const k of next)if(!held.includes(k))await down(k)
  held=next
  if(!phaseSeen&&s.phase===2){phaseSeen=true;await shot('guardian-phase')}
  await wait(32)
 }
 for(const k of held)await up(k)
 assert(phaseSeen)
 console.log('Guardian ms',Date.now()-started)
 await shot('guardian-defeated')
 if((await info()).y>295)await until('w',s=>s.y<=290)
 if((await info()).y<274)await until('s',s=>s.y>=277)
 await until('a',s=>s.id===86)
 await until('d',s=>s.id===87)
 await until('d',s=>s.x>338);await press('e');await wait(1000)
 await until('d',s=>s.x>641)
 await press('e');await wait(150);await press('e')
 await p.waitForFunction(()=>scene.hub?.area==='city')
 await shot('after-portal')
 const report=await p.evaluate(()=>({pos:scene.hub.pos,frames:times.length,mean:times.reduce((a,b)=>a+b)/times.length,p95:times.sort((a,b)=>a-b)[Math.floor(times.length*.95)],textures:scene.textures.getTextureKeys().length,objects:scene.children.length,memory:performance.memory?.usedJSHeapSize}))
 console.log(report)
 fs.writeFileSync(output+'/journey.json',JSON.stringify(report))
 assert.deepEqual(errors,[])
 console.log('Keyboard route OK')
}finally{
 console.log(await p.evaluate(()=>[scene.hub?.pos,scene.expedition?.room.id,lab.snapshot().p,lab.snapshot().health.hp]),errors.slice(0,2))
 await shot('prison-end')
 await b.close()
}
