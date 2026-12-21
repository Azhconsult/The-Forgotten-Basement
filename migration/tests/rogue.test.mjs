import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {Review} from '../src/rogue/review.js'
import {foot,pose} from '../src/rogue/motion.js'
import {parts} from '../src/rogue/parts.js'
import {knifeIndex,outfit} from '../src/rogue/player.js'
import {installDuelDriver} from './duel-driver.mjs'
const root='migration/art/096/rogue/'
const html=readFileSync('migration/reports/rogue/Rogue-Workshop.html','utf8')
const images=JSON.parse(html.split('const atlas=')[1].split(';\n')[0])
for(const k in images){
 assert.match(images[k],/^data:image\/(png|webp);base64,/)
 images[k]=await loadImage(Buffer.from(images[k].split(',')[1],'base64'))
}
globalThis.document={createElement:()=>createCanvas(1,1)}
const cv=createCanvas(960,540),c=cv.getContext('2d')
function step(v,n){for(let i=0;i<n;i++)v.tick()}
test('C08: source atlas, transparent borders and complete directed clips',async()=>{
 const manifest=JSON.parse(readFileSync(root+'manifest.json'))
 assert.equal(createHash('sha256').update(readFileSync(root+'rogue.png')).digest('hex'),manifest.sha256)
 assert.equal(Object.keys(parts).length,43)
 for(const [key,rect] of Object.entries(parts))assert.deepEqual(rect,manifest.parts[key].frame)
 const meta=JSON.parse(readFileSync(root+'motion.json')),sheet=await loadImage(root+meta.sheet)
 const [w,h]=meta.cell
 assert.equal(sheet.height,26*h);assert.equal(sheet.width,12*w)
 const cell=createCanvas(w,h).getContext('2d')
 for(const {row} of meta.clips)for(let i=0;i<12;i++){
  cell.clearRect(0,0,w,h);cell.drawImage(sheet,i*w,row*h,w,h,0,0,w,h)
  const px=cell.getImageData(0,0,w,h).data
  let visible=0
  for(let j=0;j<w*h;j++)if(px[4*j+3]>16){
   assert.ok(j%w>0&&j%w<w-1&&j>=w&&j<w*(h-1),[row,i,j].join())
   visible++
  }
  assert.ok(visible>950)
 }
})
test('C08: planted stance, foot lift, all eight world-space hand releases',()=>{
 for(let i=0;i<23;i++)assert.ok(Math.abs(foot(i/46)[0]+i-11.5)<1e-8)
 assert.ok(foot(.75)[1]>6)
 for(let dir=0;dir<8;dir++){
  const v=new Review(images)
  const a=dir*Math.PI/4,x=-Math.round(Math.sin(a)),y=Math.round(Math.cos(a))
  if(x)v.input(x>0?'ArrowRight':'ArrowLeft')
  if(y)v.input(y>0?'ArrowDown':'ArrowUp')
  step(v,6)
  const {p,attack,lastRelease:r}=v.game.snapshot()
  assert.equal(attack.dir,dir)
  const arm=pose(v.rig.motion,p,attack).arms.find(h=>h.use)
  assert.ok(Math.hypot(p.x+arm.wrist[0]-r.handX,p.y+arm.wrist[1]-r.handY)<.01,JSON.stringify([dir,r,arm.wrist]))
  v.draw(c)
 }
})
test('C08: separate layers, apple, stand, single gather, legacy switch',()=>{
 const v=new Review(images)
 for(const k of ['hood','vest','boots','bracers'])v.input('gear',k)
 assert.equal(v.gear.length,4)
 v.input('gear','crown')
 assert.ok(!v.gear.includes('hood'))
 v.input('KeyF');step(v,175);v.draw(c,2)
 assert.equal(v.seat,24);assert.ok(v.rig.action.food&&v.rig.action.meal>.7)
 v.input('take');step(v,350);v.draw(c)
 assert.equal(v.total,1);assert.equal(v.seat,0)
 v.input('art',true);v.draw(c)
 v.input('KeyD');v.input('ArrowRight')
 for(let i=0;i<38;i++){v.tick();v.draw(c)}
 v.input('art',false);assert.equal(v.gear.length,4)
 v.input('clear');assert.deepEqual(v.gear,[])
 assert.equal(outfit({coat:'ranger'}).head,'hood')
 assert.equal(outfit({coat:'guard'}).pads,false)
})
test('C08: knife elements and simulation parity when changing appearance',()=>{
 for(let i=0;i<4;i++){
  const v=new Review(images,0,0,[],i),old=new Review(images,0,0,[],i,true)
  for(const u of [v,old]){
   u.input('KeyW');u.input('ArrowRight');step(u,14);u.draw(c)
  }
  const a=v.game.snapshot(),b=old.game.snapshot()
  assert.equal(knifeIndex(a.projectiles[0].spec),i)
  assert.deepEqual(a.projectiles,b.projectiles)
  assert.deepEqual(a.health,b.health)
  assert.deepEqual(a.p,b.p)
 }
})
test('C08: dungeon raid gear, new run reset, no wardrobe injection, death',()=>{
 for(const mode of [1,2]){
  const v=new Review(images,mode,0,['hood','bracers'])
  assert.deepEqual(v.gear,[])
  v.input('gear','hood');assert.deepEqual(v.gear,[])
  v.input('KeyD');v.input('ArrowRight');step(v,112)
  assert.deepEqual(v.gear,['vest','boots'])
  v.draw(c)
  const idle=new Review(images,mode,4)
  step(idle,6500);idle.draw(c)
  assert.equal(idle.prompt,'Поражение')
 }
})
if(process.env.ROGUE_FULL){
 installDuelDriver()
 test('C08: full campaign duels with normal movement, dodge and attack inputs',()=>{
  for(const mode of [1,2])for(let rank=0;rank<6;rank++){
   const v=new Review(images,mode,rank)
   for(let i=0;i<18000&&!v.done;i++){
    const {input,shift}=duelDriver(v.run.guardian,v.game.snapshot())
    for(const [k,on] of Object.entries(input))if(on!==v.held[k.startsWith('Key')?k[3].toLowerCase():k.toLowerCase()])v.input(k,on)
    if(shift)v.input('ShiftLeft')
    v.tick();if(i%50===0)v.draw(c)
   }
   assert.equal(v.prompt,'Победа',[mode,rank,v.time].join())
   console.log(mode,rank,v.time,v.gear)
  }
 })
}
