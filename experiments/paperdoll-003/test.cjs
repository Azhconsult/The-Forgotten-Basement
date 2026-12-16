const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/tmp/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 try{
 for(const mode of ['','#webgl']){
 const p=await b.newPage({viewport:{width:1180,height:830}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.goto(require('node:url').pathToFileURL(process.argv[2]||'PaperDoll-003.html').href+mode)
 await p.waitForFunction(()=>document.querySelector('#mem').textContent.length,null,{timeout:6000})
 await p.waitForFunction(()=>document.querySelector('#fps').textContent.match(/[0-9]/));if(!mode&&process.env.SHOT)await p.screenshot({path:process.env.SHOT})
 console.log(await p.locator('#renderer').innerText())
 await p.click('#play')
 const result=await p.evaluate(()=>{
  const ok=cond=>{if(!cond)throw Error('cache or phase invariant')}
  for(let n=0;n<8;n++){
   turn(n)
   for(let ms=0;ms<680;ms+=20){
    elapsed=ms;draw()
    actors.forEach((a,i)=>ok(a.frame.name===4*n+phase(i)))
   }
  }
  const first=cache.builds
  for(let i=0;i<20;i++)refresh()
  ok(cache.builds===first)
  for(const color of ['ranger','sage','guard']){
   document.querySelector('[data-dye="'+color+'"]').click()
   for(const id of ['solo0','solo0','pads','pads','cape','cape']){
    document.getElementById(id).click()
    ok(cache.bytes<=cache.limit&&cache.pages.size<=4)
    ok([...cache.pages.values()].reduce((s,v)=>s+v.refs,0)===2)
    ok(actors.every(a=>a.texture.key===held[actors.indexOf(a)]))
   }
  }
  ok(cache.evicted>0)
  return [cache.builds,cache.evicted,cache.bytes]
 })
 console.log('builds / evictions / bytes',result)
 await p.click('#play')
 for(const n of [100,300,600,2]){
  await p.selectOption('#amount',String(n))
  const v=await p.evaluate(async()=>{
    const builds=cache.builds
    for(let i=0;i<8;i++)await new Promise(r=>scene.events.once('postupdate',r))
    const t=performance.now()
    for(let i=0;i<18;i++)await new Promise(r=>scene.events.once('postupdate',r))
    return [actors.filter(a=>a.visible).length,cache.builds-builds,Math.round(18000/(performance.now()-t))]
  })
  console.log('visible / extra bakes / fps',v);assert.equal(v[0],n);assert.equal(v[1],0);assert.equal(await p.evaluate(()=>scene.children.length),n)
 }
 await p.setViewportSize({width:390,height:844})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
