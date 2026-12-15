import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
const server=createServer((req,res)=>{
 if(req.url.startsWith('/?')||req.url==='/'){res.setHeader('content-type','text/html');res.end(fs.readFileSync('dist/Forgotten.html'));return}
 if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
 res.writeHead(404);res.end()
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
let browser
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']})
 const context=await browser.newContext({viewport:{width:1280,height:920}})
 const page=await context.newPage()
 page.setDefaultTimeout(60000)
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 const url='http://127.0.0.1:'+server.address().port+'/?replay'
 const open=async()=>{await page.goto(url);await page.waitForFunction(()=>window.lab);await page.locator('#profile-tools summary').click()}
 await open()
 await page.locator('[data-key=hood]').click()
 await page.evaluate(()=>lab.preset({shape:'orb',motion:'homing',emission:3,elements:['fire']}))
 await page.click('#profile-save')
 await page.waitForFunction(()=>document.querySelector('#profile-notice').textContent==='Сборка лаборатории сохранена.')
 await open()
 await page.click('#profile-load')
 await page.waitForFunction(()=>lab.snapshot().slots.head==='hood'&&lab.config().emission===3)
 await page.click('#profile-export')
 await page.waitForFunction(()=>document.querySelector('#profile-json').value.length>0)
 const saved=JSON.parse(await page.locator('#profile-json').inputValue())
 assert.deepEqual(saved.hub.gear,['hood']);assert.equal(saved.hub.attack.shape,'orb')
 await page.evaluate(()=>{window.labRef=lab;lab.settings.rate=5.1})
 await page.click('#dungeon')
 await page.waitForFunction(()=>scene.expedition?.room.id===84)
 assert.equal(await page.evaluate(()=>lab===window.labRef),false)
 assert.equal(await page.evaluate(()=>lab.settings.rate),3.9)
 assert.equal(await page.evaluate(()=>lab.snapshot().slots.head),null)
 assert.equal(await page.evaluate(()=>lab.config().emission),1)
 await page.evaluate(()=>{lab.wear('boots',true);lab.preset({shape:'hammer'});lab.settings.rate=6})
 await page.selectOption('#mode','duel')
 assert.equal(await page.evaluate(()=>lab===window.labRef),true)
 assert.equal(await page.evaluate(()=>lab.snapshot().slots.head),'hood')
 assert.equal(await page.evaluate(()=>lab.snapshot().slots.feet),null)
 assert.equal(await page.evaluate(()=>lab.config().shape),'orb')
 assert.equal(await page.evaluate(()=>lab.settings.rate),5.1)
 await page.click('#profile-load')
 await page.waitForFunction(()=>lab.snapshot().slots.head==='hood')
 // The two IndexedDB connections must serialize overlapping read/write transactions.
 const other=await context.newPage();await other.goto(url);await other.waitForFunction(()=>window.profileQA)
 await Promise.all([page.evaluate(()=>profileQA.grant('test:1','IT-011')),other.evaluate(()=>profileQA.grant('test:1','IT-011')),other.evaluate(()=>profileQA.grant('test:2','IT-012'))])
 const profile=await page.evaluate(()=>profileQA.read());assert.deepEqual([...profile.profile.collection].sort(),['IT-011','IT-012'])
 assert.equal(Object.keys(profile.profile.rewardLedger).length,2)
 await assert.rejects(page.evaluate(()=>profileQA.grant('test:1','IT-012')))
 assert.deepEqual(await other.evaluate(()=>profileQA.read()),profile)
 await other.close()
 await page.locator('#profile-json').fill('');await page.locator('#profile-json').pressSequentially('pr')
 assert.equal(await page.locator('#profile-json').inputValue(),'pr');assert.equal(await page.evaluate(()=>lab===window.labRef),true)
 await page.locator('#profile-json').fill('{');await page.click('#profile-import')
 await page.waitForFunction(()=>document.querySelector('#profile-notice').textContent.startsWith('Ошибка:'))
 assert.deepEqual(await page.evaluate(()=>profileQA.read()),profile)
 assert.deepEqual(errors,[])
 console.log('IndexedDB profile reload, isolated run, explicit hub restore OK')
}finally{await browser?.close();await new Promise(r=>server.close(r))}
