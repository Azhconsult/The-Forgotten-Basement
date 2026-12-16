import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox','--enable-precise-memory-info']})
try{
 const p=await b.newPage()
 await p.goto(pathToFileURL('dist/Forgotten.html').href+'?replay')
 await p.waitForFunction(()=>window.scene)
 await p.click('#dungeon')
 const metrics=await p.evaluate(async()=>{
  const counts=()=>({objects:scene.children.length,textures:scene.textures.getTextureKeys().length,heap:performance.memory?.usedJSHeapSize})
  const samples=[]
  for(let i=0;i<100;i++){
   if(!scene.expedition.move(i%2?-1:1))throw Error('locked')
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   if(i===3||i===51||i===99)samples.push(counts())
  }
  return samples
 })
 console.log(metrics)
 assert.equal(metrics[0].textures,metrics[2].textures)
 assert.equal(metrics[1].objects,metrics[2].objects)
 fs.writeFileSync('dist/qa/transition-perf.json',JSON.stringify(metrics))
}finally{await b.close()}
