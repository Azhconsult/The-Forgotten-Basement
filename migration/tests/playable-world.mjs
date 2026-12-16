import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']})
const p=await b.newPage({viewport:{width:1280,height:1000}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))})
const out=process.env.REPORT_DIR||'dist/playthrough'
fs.mkdirSync(out,{recursive:true})
const shot=name=>p.locator('#play canvas').screenshot({path:out+'/'+name+'.png'})
const until=(condition,arg)=>p.waitForFunction(condition,arg,{timeout:32000})
const press=k=>p.keyboard.press(k)
async function walk(key,axis,to){
 await p.keyboard.down(key)
 await until(([axis,to,d])=>(scene.hub.pos[axis]-to)*d>=0,[axis,to,'aw'.includes(key)?-1:1])
 await p.keyboard.up(key)
}
try{
 await p.goto(pathToFileURL('dist/Forgotten.html').href+'?replay&world')
 await until(()=>window.lab)
 assert.equal(await p.locator('#mode').isVisible(),false)
 await shot('start')
 await until(()=>scene.hub?.area==='city')
 await walk('d','x',1777);await walk('w','y',987);await shot('river')
 await walk('w','y',525);await walk('a','x',1202);await walk('w','y',347);await press('e')
 await until(()=>scene.hub.area==='lodge');await shot('hall')
 await press('e');await until(()=>scene.hub.area==='city')
 await walk('s','y',520);await walk('d','x',1778);await walk('s','y',1315)
 await walk('a','x',1202);await walk('s','y',1399);await press('e')
 await until(()=>scene.hub.area==='woodland')
 console.log('City, bridge, stairs, lodge and gate OK')
 await until(()=>scene.frontier.view.snapshot().health.hp<5)
 await p.keyboard.down('ArrowRight')
 await until(()=>scene.frontier.safe)
 assert(await p.evaluate(()=>scene.frontier.view.snapshot().hits>0))
 await shot('edge')
 console.log('Wolf',await p.evaluate(()=>scene.frontier.view.snapshot().health.hp))
 await p.keyboard.down('d')
 for(const i of [1,2]){
  await until(i=>scene.frontier.sector===i,i)
  await until(()=>scene.frontier.safe)
  console.log('Clear',i,await p.evaluate(()=>scene.frontier.view.snapshot().health.hp))
 }
 await until(()=>scene.hub.nearby()?.kind==='dungeon')
 await p.keyboard.up('d');await p.keyboard.up('ArrowRight');await shot('cave')
 const incomingHP=await p.evaluate(()=>scene.frontier.view.snapshot().health.hp)
 await press('e');await until(()=>scene.expedition?.room.id===84)
 assert.equal(await p.evaluate(()=>lab.snapshot().health.hp),incomingHP)
 await p.keyboard.down('w');await until(()=>scene.expedition.space.members.includes(71));await p.keyboard.up('w')
 // Aim only with arrow keys. The enemies close the gap themselves.
 await p.keyboard.down('s')
 let held=[]
 for(let i=0;i<200;i++){
  const [hp,keys]=await p.evaluate(()=>{
   const {actors,p,health}=lab.snapshot()
   const distance=a=>Math.hypot(a.x-p.x,a.y-p.y)
   const enemy=actors.filter(a=>a.hp>0).sort((a,b)=>distance(a)-distance(b))[0]
   if(!enemy)return [health.hp,[]]
   const x=enemy.x-p.x,y=enemy.y-p.y
   const aim=[]
   if(Math.abs(x)>=Math.abs(y)*.42)aim.push(x>0?'ArrowRight':'ArrowLeft')
   if(Math.abs(y)>=Math.abs(x)*.42)aim.push(y>0?'ArrowDown':'ArrowUp')
   return [health.hp,aim]
  })
  assert(hp>0,'fell in room 71')
  if(!keys.length)break
  // Don't hold a movement key after reaching the combat boundary: a clear opens the door.
  if(await p.evaluate(()=>lab.snapshot().p.y>=scene.expedition.space.height-75))await p.keyboard.up('s')
  for(const key of held)if(!keys.includes(key))await p.keyboard.up(key)
  for(const key of keys)if(!held.includes(key))await p.keyboard.down(key)
  held=keys
  await p.waitForTimeout(80)
 }
 for(const key of held)await p.keyboard.up(key)
 await p.keyboard.up('s');await shot('cleared')
 await until(()=>scene.expedition.room.cleared)
 console.log('Room 71 cleared',await p.evaluate(()=>lab.snapshot().health.hp))
 if(await p.evaluate(()=>scene.expedition.room.id!==84)){
  await p.keyboard.down('s');await until(()=>scene.expedition.room.id===84);await p.keyboard.up('s')
 }
 await p.click('#hub-return')
 await until(()=>scene.hub?.area==='city')
 await walk('s','y',1400);await press('e')
 await until(()=>scene.hub.area==='woodland')
 await until(()=>scene.frontier.dead)
 await press('r');await until(()=>scene.hub.area==='city')
 await p.click('#lab-toggle');await until(()=>!scene.hub&&!scene.expedition)
 assert(await p.locator('#gallery').isVisible())
 await p.click('#lab-toggle');await until(()=>scene.hub?.area==='city')
 console.log('Expedition return, outdoor death, R, laboratory and city OK')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
