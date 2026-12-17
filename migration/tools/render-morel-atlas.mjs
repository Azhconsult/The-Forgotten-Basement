// Regenerate the layered atlas from the same source used by the game. Run from repository root.
import fs from 'node:fs'
import {chromium} from 'playwright-core'
const source=fs.readFileSync('migration/src/morel-paint.js','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage()
 await page.setContent('<!doctype html><meta charset=utf-8><script>'+source+'\nwindow.exportMorel=()=>morelAtlas().toDataURL()</script>')
 const uri=await page.evaluate(()=>window.exportMorel())
 fs.writeFileSync('migration/art/094/morel/morel-atlas.png',Buffer.from(uri.split(',')[1],'base64'))
}finally{await browser.close()}
