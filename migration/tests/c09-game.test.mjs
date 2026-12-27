import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {equipment,gameHeroes,opponent,direction} from '../src/c09/game.js'
import {fresh,valid} from '../src/guild.ts'
import {Campaign} from '../src/campaign.ts'
import {create} from '../.generated/combat.js'
const game=()=>create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
test('C09 · saves before model selection and isolation of the two wardrobes',()=>{
 const s=fresh()
 delete s.model;delete s.dye
 assert.ok(valid(s))
 Object.assign(s,{model:22,dye:1});assert.equal(valid(s),false)
 for(let model=0;model<22;model++){
  Object.assign(s,{model,dye:model%4})
  assert.ok(valid(s))
  s.wear.tool='pickaxe';s.wear.coat='order'
  const hub=equipment(s),run=equipment(s,{}),plate=equipment(s,{torso:'vest',legs:'boots',head:'crown'})
  assert.equal(hub.id,model);assert.equal(run.id,model);assert.equal(run.weapon,'none')
  assert.equal(hub.weapon,'pick');assert.equal(hub.coat,2);assert.equal(run.coat,0)
  assert.ok(plate.crown&&plate.metal===+(model<20)&&plate.coat===2)
 }
 assert.deepEqual(Array.from({length:8},(_,d)=>direction(d)),[0,7,6,5,4,3,2,1])
})
test('C09 · 24 actual first-floor fights resolve the chosen boss, rank, art and one world step',()=>{
 for(let i=0;i<4;i++)for(let rank=0;rank<=5;rank++){
  const g=game(),{seed,name}=opponent(i,rank),campaign=new Campaign(g,seed,'prison'),e=campaign.current
  e.startGuardianDemo()
  const b=e.guardian
  assert.ok(b[['keeper','morel','spore','shell'][i]])
  assert.equal(b.variant.name,name);assert.equal(b.variant.rank,rank)
  const before=g.snapshot().time
  e.step()
  assert.ok(Math.abs(g.snapshot().time-before-1/60)<1e-8)
  assert.equal(campaign.purse.transferable,0)
 }
})
test('C09 · 22 actors in the world and while firing. Cache stays bounded',async()=>{
 globalThis.document={createElement:()=>createCanvas(1,1)}
 try{
  const images=Object.fromEntries(await Promise.all(['skin','hair','face','kit'].map(async k=>['c09'+k,await loadImage('migration/art/c09/atlas/'+k+'.png')])))
  images.c10kin=await loadImage('migration/art/c10/atlas/kin.png')
  images.rogue096=await loadImage('migration/art/096/rogue/rogue.png')
  const town={s:fresh()},wardrobe={},g=game(),heroes=gameHeroes(images,town,wardrobe,g)
  const c=createCanvas(960,540).getContext('2d')
  for(let i=0;i<22;i++){
   town.s.model=i
   for(const job of ['mining','smithing',null]){
    town.s.wear.tool=job==='mining'?'pickaxe':'hammer'
    c.save();c.translate(130,150)
    wardrobe.player(c,town.s,{dir:i%8,moving:!job,phase:.5,elapsed:.2},job,.5)
    c.restore()
   }
   const e=new Campaign(g,opponent(i%4,i%6).seed,'prison').current
   g.setDoll(heroes.dungeon(g));e.startGuardianDemo()
   g.key('arrowright',true)
   for(let j=0;j<24;j++){
    e.step();const s=g.snapshot(),p=s.p
    c.clearRect(0,0,960,540)
    g.hero(c)
    assert.ok(c.getImageData(p.x-18,p.y-54,36,46).data.some(v=>v>128))
   }
   assert.ok(g.snapshot().shots>0)
  }
  assert.ok(heroes.cacheSize<=64);heroes.clear();assert.equal(heroes.cacheSize,0)
 }finally{delete globalThis.document}
})
const file='dist/Forgotten.html'
const timeScale=Math.max(1,Number(process.env.TFB_BROWSER_TIMEOUT_SCALE)||1)
const executablePath=process.env.BROWSER_PATH||['/usr/bin/google-chrome','/usr/lib/chromium/chromium'].find(existsSync)
test('C09 · boot offline, choose all 22, save, reload, fire, fight, retry, return to city',{skip:!executablePath||!existsSync(file),timeout:120000*timeScale},async()=>{
 const b=await chromium.launch({executablePath,headless:true,args:['--disable-gpu','--no-sandbox']})
 const errors=[]
 try{
  const p=await b.newPage({offline:true,viewport:{width:1360,height:910}})
  p.setDefaultTimeout(15000*timeScale)
  p.on('pageerror',err=>{errors.push(err.message);console.log(String(err).slice(0,200))})
  p.on('request',req=>{if(!/^(file|data|blob):/.test(req.url()))errors.push(req.url())})
  await p.goto(pathToFileURL(file).href)
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tfb.world.guild.v1')).state)
  const open=()=>p.click('#choose-hero')
  mkdirSync('dist/c09',{recursive:true})
  const snap=async name=>p.screenshot({path:'dist/c09/'+name+'.png'})
  for(let i=0;i<22;i++){
   await open();if(i===10)await p.click('#hero-new');await p.click('[data-model="'+i+'"]')
   await p.selectOption('#hero-class',String(i%8))
   if(i===4)await snap('lineup')
   if(i===14){
    await snap('kindred')
    await p.click('#hero-studio summary')
    await p.selectOption('#hero-clip','fly')
    await p.click('#hero-prev')
    await p.click('#hero-next')
    await p.click('#hero-left')
    assert.match(await p.textContent('#hero-name'),/СЗ|ЮЗ/)
    await p.selectOption('#hero-outfit',{index:1})
    await snap('wing')
    await p.click('#hero-studio summary')
   }
   await p.click('#hero-apply')
   assert.equal((await state()).model,i)
  }
  const saved=await state()
  await p.reload();await p.waitForSelector('#choose-hero')
  await p.keyboard.press('c');await p.waitForSelector('#figure');await snap('town');await p.keyboard.press('c')
  for(let i=0;i<4;i++){
   const rank=i===1||i===3?5:0
   await open();await p.selectOption('#hero-boss',String(i));await p.selectOption('#hero-rank',String(rank))
   await p.click('#hero-fight')
   await p.locator('h1').filter({hasText:opponent(i,rank).name}).waitFor()
   await p.keyboard.down('ArrowRight');await p.waitForTimeout(380);await p.keyboard.up('ArrowRight')
   await snap('duel-'+i)
   await p.keyboard.press('r');await p.keyboard.press('Escape')
   await p.waitForSelector('#choose-hero')
  }
  assert.deepEqual(await state(),saved)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})
