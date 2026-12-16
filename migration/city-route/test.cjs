const assert=require('node:assert/strict'),{chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/tmp/chromium',args:['--no-sandbox']})
 try{
 const p=await b.newPage({viewport:{width:1200,height:910}}),errors=[]
 p.on('pageerror',e=>{if(!errors.length)console.error(e.message.slice(0,200));errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const url=require('node:url').pathToFileURL(process.argv[2]||'TFB-City-005.html').href+'#test'
 await p.goto(url);await p.waitForFunction(()=>window.trial?.key,null,{timeout:10000})
 const state=()=>p.evaluate(()=>[trial.step,trial.world.area,trial.world.pos,trial.key,trial.world.mounted])
 console.log(process.env.FOOT?'On foot':'Mounted to cart',await state());assert.match(await p.innerText('#use'),/Взять заказ/)
 await p.evaluate(()=>{for(let i=0;i<130;i++)trial.tick()})
 await p.screenshot({path:'preview.png'})
 await p.keyboard.down('d');await p.keyboard.down('w')
 await p.waitForFunction(()=>trial.key.endsWith('3'))
 await p.keyboard.up('w');await p.keyboard.up('d')
 await p.keyboard.press('i');await p.selectOption('#fit','troll');await p.selectOption('#kit','sage')
 await p.waitForFunction(()=>trial.key.startsWith('trollsage'))
 await p.keyboard.press('i')
 for(let i=0;i<5;i++){
  if(i===1&&!process.env.FOOT)await p.keyboard.press('m')
  if(i===1&&!process.env.FOOT)assert((await state())[4])
  if(await p.isVisible('#go'))await p.click('#go')
  const n=await p.evaluate(()=>{let n=0;while(trial.route.length&&n++<4000)trial.tick();return n})
  assert(n<4000);await p.keyboard.press('e')
  if(i===2){await p.evaluate(()=>{for(let j=0;j<160;j++)trial.tick()})}
  const a=await state();console.log(n,a);assert.equal(a[0],[1,2,3,3,4][i])
 }
 await p.waitForFunction(()=>trial.key.startsWith('trollorder'))
 assert(await p.evaluate(()=>trial.cache.bytes<=trial.cache.limit))
 await p.reload();await p.waitForFunction(()=>window.trial?.key)
 assert.equal((await state())[0],4)
 assert((await state())[3].startsWith('trollorder'))
 await p.evaluate(()=>{trial.walk({x:480,y:485});for(let i=0;i<150;i++)trial.tick()})
 await p.keyboard.press('e')
 assert.equal((await state())[1],'city')
 assert.deepEqual(errors,[])
 console.log('OK: restored reward, return, offline')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
