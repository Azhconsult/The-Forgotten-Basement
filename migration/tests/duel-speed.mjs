import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.addInitScript(()=>{window.requestAnimationFrame=f=>{window.tickFrame=f;return 1}})
 await page.goto(pathToFileURL('migration/reports/duo/Boss-Duels.html').href)
 await page.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:100})
 for(let i=Number(process.env.FIRST||0);i<2;i++){
  const result=await page.evaluate(i=>{
   const el=id=>document.getElementById(id)
   const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
   const hash=()=>{
    const pixels=new Uint32Array(ctx.getImageData(0,0,960,540).data.buffer)
    let h=0
    for(const n of pixels)h=Math.imul(h^n,16777619)
    return h
   }
   const passes=[]
   for(const div of [1,4]){
    el('boss').selectedIndex=i;el('boss').onchange()
    if(div===4)el('slow').click()
    tickFrame(0);el('start').click()
    const trace=[]
    const route={83:'S',100:'D',166:'W',190:'',286:'S',305:'A',370:'W',389:''}
    let key=''
    const set=(k,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'Key'+k}))
    for(let j=1;j<=520*div;j++){
     const t=(j-1)/div
     if(i&&Object.hasOwn(route,t)){
      if(key)set(key,false)
      key=route[t]
      if(key)set(key,true)
     }
     tickFrame(j*100)
     if(j%(10*div)===0)trace.push(hash())
     if(el('state').textContent)break
    }
    const end=el('state').textContent
    if(!end)el('start').click()
    passes.push({trace,end:el('state').textContent})
    if(div===4)el('slow').click()
   }
   return {count:passes[0].trace.length,match:JSON.stringify(passes[0])===JSON.stringify(passes[1]),end:passes[0].end}
  },i)
  console.log(i,result)
  assert.ok(result.match&&result.count>=42)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
