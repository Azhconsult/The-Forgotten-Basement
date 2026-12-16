const assert=require('node:assert/strict'),{chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/tmp/chromium',args:['--no-sandbox']})
 try{
 const p=await b.newPage({viewport:{width:1200,height:910}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const url=require('node:url').pathToFileURL(process.argv[2]||'TFB-City-006.html').href+'#test'
 await p.goto(url);await p.waitForFunction(()=>window.trial?.key,null,{timeout:20000})
 const state=()=>p.evaluate(()=>JSON.parse(JSON.stringify(trial.progress)))
 const move=async()=>{if(await p.isVisible('#go')){await p.click('#go');const n=await p.evaluate(()=>{let n=0;while(trial.route.length&&n++<4000)trial.tick();return n});assert(n<4000)}await p.waitForTimeout(160)}
 const use=async()=>{await move();await p.keyboard.press('e')}
 const button=(a,id)=>p.click('button[data-action="'+a+'"]'+(id?'[data-id="'+id+'"]':''))
 const esc=()=>p.keyboard.press('Escape')
 await use();await button('close');assert.equal((await state()).quest,'available')
 await p.keyboard.press('e');await button('accept');assert.equal((await state()).quest,'active')
 await use();await button('learn','mining');await esc()
 await use();await button('buy','pickaxe');await button('buy','hammer');await esc()
 await p.keyboard.press('b');assert.equal(await p.locator('.item-slot').count(),16);await button('equip','pickaxe');await esc()
 await use();assert.equal((await state()).bag.ore,1)
 await use();await button('learn','smithing');await esc()
 await p.keyboard.press('c');await button('equip','hammer');await esc()
 await move();await p.keyboard.press('e');assert.equal(await p.evaluate(()=>trial.job),0)
 await p.keyboard.press('p');await button('craft');await p.evaluate(()=>{for(let i=0;i<160;i++)trial.tick()})
 assert.equal((await state()).bag.ingot,1);assert.equal((await state()).bag.ore,undefined)
 await use();assert.equal(await p.evaluate(()=>trial.world.area),'lodge')
 await use();await button('turnIn');assert.equal((await state()).quest,'complete');assert.equal((await state()).coins,22)
 await p.reload();await p.waitForFunction(()=>window.trial?.key);assert.equal((await state()).quest,'complete')
 assert.deepEqual(errors,[]);console.log('PASS city progression with actual movement and UI')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
