import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {dungeon} from '../src/dungeon-core.ts'
import {buildFootprints} from '../src/dungeon-footprints.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
// Isolated photographic fixtures. The real keyboard path is journey.mjs.
const out=process.env.REPORT_DIR||'dist/qa'
fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox']})
try{
 const page=await b.newPage({viewport:{width:1280,height:940}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('dist/Forgotten.html').href+'?replay')
 await page.waitForFunction(()=>window.scene)
 const load=async seed=>{
  await page.fill('#seed',String(seed));await page.click('#dungeon');await page.click('#pause')
 }
 const snap=async id=>{await page.waitForTimeout(120);await page.locator('#play canvas').screenshot({path:out+'/'+id+'.png'})}
 const seen=new Set()
 for(let n=0;n<100&&seen.size<4;n++){
  const m=dungeon(n,1,0),l=buildFootprints(m,n)
  for(const a of Object.values(l.rooms)){
   const shape=a.cols+'x'+a.rows
   if(m.rooms[a.anchor].type!=='fight'||seen.has(shape))continue
   await load(n)
   await page.evaluate(id=>{const r=scene.expedition;r.enter(r.map.rooms[id]);r.largeMap=true},a.anchor)
   await snap('shape-'+shape);seen.add(shape)
  }
 }
 assert.equal(seen.size,4)
 await load(2093922135)
 for(const d of [1,-1,13,-13]){
  await page.evaluate(d=>{const r=scene.expedition;r.enter(r.map.rooms[84]);r.move(d)},d)
  await snap('door-'+d)
 }
 for(const type of ['trial','shop','treasure','boss']){
  await page.evaluate(type=>{const r=scene.expedition;r.enter(Object.values(r.map.rooms).find(a=>a.type===type))},type)
  await snap(type)
 }
 await page.evaluate(()=>{const r=scene.expedition;lab.key('arrowright',true);for(let n=0;n<60;n++)r.step()})
 await snap('telegraph')
 assert.deepEqual(errors,[])
}finally{await b.close()}
