import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {readFileSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {actorKit,clips,rigs,defaultLook} from '../src/c09/actor.js'
import {C09Pool} from '../src/c09/scene.js'
const path='migration/art/c09/',read=name=>JSON.parse(readFileSync(path+name))
const images=Object.fromEntries(await Promise.all(['skin','hair','face','kit'].map(async name=>[name,await loadImage(path+'atlas/'+name+'.png')])))
const meta=read('atlas/heads.json'),parts=read('atlas/kit.json')
const file='migration/reports/c09/Paperdoll-0.9.7-rc.1.html'
const mock=()=>globalThis.document={createElement:()=>createCanvas(1,1)}
test('C09 · all views, action poses, clothing and cache limit',()=>{
 mock()
 try{
  let kit=actorKit(images,meta,parts)
  const c=createCanvas(160,160).getContext('2d')
  let count=0
  for(let id=0;id<rigs.length;id++)for(let d=0;d<8;d++)for(const [action,[n]] of Object.entries(clips)){
   const state={...defaultLook,id,coat:d%4,metal:id%2,scarf:(id+d)%2,shield:d%2,helmet:d>4,dye:id%4,expression:d%3,weapon:['sword','axe','hammer','none'][d%4]}
   for(const f of [0,Math.floor(n*.49),n-1]){
    c.clearRect(0,0,160,160)
    const result=kit.paint(c,state,action,d,f,80,100,48)
    assert.equal(result.contacts.length,2);assert.equal(result.hands.length,2)
    assert.ok([...result.contacts,...result.hands].flat().every(Number.isFinite))
    assert.equal(result.altitude>0,action==='fly')
    assert.ok(c.getImageData(75,72,11,15).data.filter((v,j)=>j%4===3&&v>128).length>46,'empty torso '+JSON.stringify([id,d,action,f]))
    count++
   }
  }
  assert.equal(count,2400);assert.ok(kit.count()<=32)
  kit.clear();assert.equal(kit.count(),0)
 }finally{delete globalThis.document}
})
test('C09 · Phaser scene texture ownership and release',()=>{
 mock()
 try{
  const keys=new Set(),scene={textures:{get:k=>({getSourceImage:()=>images[k.slice(4)]}),createCanvas(k){keys.add(k);return {getContext:()=>createCanvas(224,224).getContext('2d'),refresh(){}}},remove:k=>keys.delete(k)},cache:{json:{get:k=>k.endsWith('heads')?meta:parts}},sys:{settings:{key:'test'}},events:{once(){}}}
  const sprite=()=>({scene,setTexture(key){this.texture={key};return this},setOrigin(){return this},setScale(){return this}})
  const pool=new C09Pool(scene,3),a=sprite(),b=sprite()
  pool.display(a,{},'idle',0,0)
  for(let j=0;j<20;j++)pool.display(b,{id:5},'walk',3,j)
  assert.equal(keys.size,3);assert.ok(keys.has(a.texture.key))
  pool.destroy();assert.equal(keys.size,0)
 }finally{delete globalThis.document}
})
test('C09 · prepacked frames and offline bundle',async()=>{
 const manifest=read('manifest.json')
 assert.deepEqual(manifest.clips,clips)
 assert.deepEqual(manifest.rigs,rigs)
 for(const name of manifest.actors){
  const buf=readFileSync(path+'frames/'+name+'.png')
  assert.equal(buf.readUInt32BE(16),manifest.columns*128)
  assert.equal(buf.readUInt32BE(20),Math.ceil(manifest.framesPerDirection*8/manifest.columns)*128)
 }
 const html=readFileSync(file,'utf8')
 new Function(html.split('<script>')[1].split('</script>')[0])
 assert.equal(html.match(/data:image\/png;base64,/g).length,6)
})
const executablePath=process.env.BROWSER_PATH||['/usr/bin/google-chrome','/usr/lib/chromium/chromium','/usr/bin/chromium-browser'].find(existsSync)
test('C09 · offline studio in Chrome, swap, eight directions, bosses, rewind',{skip:!executablePath},async()=>{
 const browser=await chromium.launch({executablePath,headless:true})
 try{
  const page=await browser.newPage({offline:true}),errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('request',req=>{if(!/^(file|data|blob):/.test(req.url()))errors.push(req.url())})
  await page.goto(pathToFileURL(file).href)
  await page.waitForSelector('body[data-ready=true]',{timeout:10000})
  const result=await page.evaluate(()=>{
   const el=id=>document.getElementById(id),pic=()=>el('screen').toDataURL()
   el('play').click()
   const before=pic()
   document.querySelectorAll('#crew button')[9].click()
   el('shield').click();el('helmet').click()
   const swapped=pic()
   el('prev').click();el('next').click()
   const back=swapped===pic()
   for(const button of document.querySelectorAll('#actions button')){button.click();el('next').click()}
   el('views').children[1].click();const grid=pic()
   el('views').children[2].click()
   return [before!==swapped,back,grid!==pic(),document.querySelectorAll('#turn button').length,document.querySelectorAll('#crew button').length]
  })
  assert.deepEqual(errors,[]);assert.deepEqual(result,[true,true,true,8,10])
 }finally{await browser.close()}
})
