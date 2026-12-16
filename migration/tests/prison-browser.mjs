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
 await p.goto(process.env.GAME_URL||pathToFileURL('dist/Forgotten.html').href)
 await p.locator('#track').waitFor()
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
 await p.reload();await p.locator('#track').waitFor()
 assert((await state()).state.prisonOpen)
 await enter()
 assert.deepEqual(errors,[])
 console.log('City, vendor, blast, crossing and second crossing after reload OK')
}finally{
 console.log(await state(),errors)
 await shot('prison-end')
 await b.close()
}
