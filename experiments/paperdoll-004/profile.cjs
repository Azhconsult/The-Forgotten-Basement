const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/tmp/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1180,height:910}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.goto(require('node:url').pathToFileURL(process.argv[2]).href+(process.argv[3]||''))
 await p.waitForFunction(()=>document.querySelector('#mem').textContent.length,null,{timeout:10000})
 console.log(await p.locator('#renderer').innerText())
 await p.waitForFunction(()=>document.querySelector("#fps").textContent.match(/[0-9]/))
 if(process.env.SHOT)await p.screenshot({path:process.env.SHOT})
 if(process.env.PAIR_ONLY)await p.uncheck('#mix')
 for(const n of [2,100,300,600,2,2]){
  if(await p.inputValue('#amount')!==String(n))await p.selectOption('#amount',String(n))
  await p.waitForFunction(n=>actors.length===n&&(!window.busy),n)
  const v=await p.evaluate(async()=>{
    const builds=cache.builds,wait=()=>new Promise(r=>scene.events.once('postupdate',r))
    const sample=async(ms)=>{
     const t=performance.now();let frames=0
     do{await wait();frames++}while(performance.now()-t<ms)
     return +(1000*frames/(performance.now()-t)).toFixed(1)
    }
    const early=await sample(850),stable=await sample(2200)
    return {visible:scene.children.length,looks:new Set(actors.map(a=>a.texture.key)).size,extra:cache.builds-builds,early,stable,bytes:cache.bytes}
  })
  console.log(JSON.stringify(v));assert.equal(v.visible,n);assert.equal(v.extra,0)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
