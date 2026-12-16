import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']})
const out=process.env.REPORT_DIR||'dist/qa';fs.mkdirSync(out,{recursive:true})
async function run(fit){
 const p=await b.newPage({viewport:{width:1360,height:940}})
 const errs=[]
 p.setDefaultTimeout(16000)
 p.on('pageerror',e=>{if(!errs.length)console.error(e.message.slice(0,200));errs.push(e.message)})
 p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,160))})
 const key=k=>p.keyboard.press(k),click=a=>p.locator('[data-do="'+a+'"]:visible').first().click()
 const pane=p.locator('#pane'),bag=p.locator('#tray')
 const shot=n=>p.locator('#play').screenshot({path:out+'/'+fit+'-'+n+'.png'})
 const contains=async (l,str)=>l.getByText(str,{exact:false}).first().waitFor()
 const approach=async name=>{
  console.log(fit,name)
  await p.click('#track [data-do=go]')
  await p.locator('#action').filter({hasText:name}).waitFor()
  await key('e')
 }
 try{
  await p.goto(process.env.GAME_URL||pathToFileURL('dist/Forgotten.html').href)
  await contains(p.locator('#guild'),'Гонец Радан')
  assert(await p.locator('.hot .ico').first().evaluate(async el=>{
   const url=getComputedStyle(el).backgroundImage
   if(!url.startsWith('url('))return false
   const image=new Image();image.src=url.slice(5,-2);await image.decode();return image.naturalWidth>1000
  }))
  for(const [k,l] of [['b',bag],['l',pane],['p',pane],['c',pane]]){
   await key(k);await l.waitFor();await key(k);await l.waitFor({state:'hidden'})
   await key(k);await l.locator('.close').click();await l.waitFor({state:'hidden'})
  }
  if(fit==='troll'){await key('c');await click('fit');await contains(pane,'Тролль');await key('Escape')}
  await key('e');await click('escape');await key('e');await shot('quest');await click('accept')
  await key('l');await contains(pane,'Медный слиток');await key('l')
  await approach('Бран');await click('learn');await contains(pane,'1 / 75');await key('Escape')
  await approach('Мирон');await click('buy pickaxe');await key('Escape')
  await key('b')
  await bag.locator('[data-alt="equip pickaxe"]').dragTo(bag.locator('[data-cell="14"]'))
  await bag.locator('[data-cell="14"][data-alt="equip pickaxe"]').waitFor()
  await key('c')
  await bag.locator('[data-cell="14"]').dragTo(pane.locator('[data-cell=tool]'))
  await pane.locator('[data-alt="remove tool"]').waitFor();await shot('gear')
  await click('cut');await contains(pane,'Короткая туника');await key('c');await key('b')
  await approach('Медная жила');await p.locator('#work').waitFor();await shot('mine')
  await p.locator('#work').waitFor({state:'hidden'})
  await approach('Торвин');await click('learn');await key('Escape')
  await key('p');await click('craft');await contains(p.locator('#guild'),'Экипируйте кузнечный молот');await key('p')
  await approach('Мирон');await click('buy hammer');await key('Escape');await key('b')
  await bag.locator('[data-alt="equip hammer"]').click({button:'right'});await bag.locator('[data-alt="equip pickaxe"]').waitFor();await key('b')
  await approach('Наковальня');await key('p');await pane.waitFor({state:'hidden'});await key('p')
  await contains(pane,'Можно изготовить');await shot('craft');await click(fit==='human'?'craft':'all')
  await p.locator('#work').waitFor();await shot('forge');await p.locator('#work').waitFor({state:'hidden'})
  await key('p');await contains(pane,'2 / 75');await click('tab mining');await contains(pane,'2 / 75');await key('p')
  await p.click('#track [data-do=go]');await p.locator('#track [data-do=stop]').waitFor({state:'hidden',timeout:22000})
  await contains(p.locator('#hub-content'),'Зал странников');await key('e')
  await approach('Эдрик');await click('deliver');await contains(p.locator('#track'),'Заказ выполнен')
  await p.reload();await contains(p.locator('#track'),'Заказ выполнен')
  await key('c');await contains(pane,fit==='human'?'Человек':'Тролль')
  await pane.locator('[data-tip^="Хранитель печати"]').waitFor()
  await key('b');await contains(bag,'22');assert.equal(await bag.locator('[data-tip^="Медн"]').count(),0)
  await shot('reward');assert.deepEqual(errs,[]);console.log(fit,'OK')
 }catch(e){console.error(fit,await p.locator('#guild').innerText({timeout:1500}).catch(()=>'-'));await p.screenshot({path:out+'/'+fit+'-fail.png'});throw e}
 finally{await p.close()}
}
try{const results=await Promise.allSettled(['human','troll'].map(run));for(const r of results)if(r.status==='rejected')throw r.reason}finally{await b.close()}
