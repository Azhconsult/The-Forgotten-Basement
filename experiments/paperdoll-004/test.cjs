const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/tmp/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 try{
 for(const hash of ['','#webgl']){
 const p=await b.newPage({viewport:{width:1180,height:910}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.goto(require('node:url').pathToFileURL(process.argv[2]||'PaperDoll-004.html').href+hash)
 await p.waitForFunction(()=>document.querySelector('#mem').textContent.length,null,{timeout:15000})
 const result=await p.evaluate(async()=>{
  const ok=(v,label)=>{if(!v)throw Error(label)}
  const check=()=>{
   ok(cache.bytes<=cache.limit,'budget')
   ok([...cache.pages.values()].reduce((s,v)=>s+v.refs,0)===held.length,'leaked references')
   ok(actors.every((a,i)=>a.texture.key===held[i%held.length]),'wrong texture')
  }
  $('play').click()
  for(let n=0;n<8;n++){
   dir=n;await refresh();check()
   for(let ms=0;ms<680;ms+=20){
    elapsed=ms;draw()
    actors.forEach((a,i)=>ok(a.frame.name===phase(i),'wrong phase'))
   }
  }
  for(const cut of ['base','guard','ranger','sage','auto']){
   $('cut').value=cut
   $('cape').checked=!$('cape').checked
   $('pads').checked=!$('pads').checked
   await refresh();check()
  }
  for(let n=0;n<45;n++){dir=n%8;dye=Object.keys(sets)[n%3];refresh()}
  dir=0;await refresh();check()
  $('amount').value='100';await refresh();check()
  ok(new Set(held).size===6,'mixed crowd')
  $('mix').checked=false;await refresh();check()
  ok(new Set(held).size===2,'pair crowd')
  $('solo0').checked=false;await refresh();check()
  $('amount').value='2';await refresh();check()
  ok(scene.children.length===2&&cache.evicted>0,'release')
  return {renderer:$('renderer').textContent,builds:cache.builds,evictions:cache.evicted,bytes:cache.bytes}
 })
 assert.equal(result.renderer,hash?'WebGL':'Canvas')
 console.log(JSON.stringify(result))
 await p.click('#bench')
 await p.waitForFunction(()=>measuring)
 await p.click('#bench')
 await p.waitForFunction(()=>!measuring)
 assert.equal(await p.inputValue('#amount'),'2')
 assert(await p.evaluate(()=>!playing&&!window.busy))
 if(!hash){
   await p.check('#mix')
   await p.check('#solo0')
   await p.waitForFunction(()=>!window.busy)
   await p.click('#bench')
   await p.waitForFunction(()=>!measuring&&document.querySelector('#report').textContent.includes('Возврат'),null,{timeout:90000})
   console.log(await p.locator('#report').innerText())
   assert(await p.evaluate(()=>!playing&&count===2&&actors.length===2))
 }
 await p.setViewportSize({width:390,height:844})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
