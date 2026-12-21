import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {Review} from '../src/rogue/review.js'
import {foot,pose,Motion} from '../src/rogue/motion.js'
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
 assert.equal(Object.keys(parts).length,46)
 for(const [key,rect] of Object.entries(parts))assert.deepEqual(rect,manifest.parts[key].frame)
 const meta=JSON.parse(readFileSync(root+'motion.json')),sheet=await loadImage(root+meta.sheet)
 const [w,h]=meta.cell
 assert.equal(sheet.height,36*h);assert.equal(sheet.width,12*w)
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
 for(let i=0;i<20;i++)assert.ok(Math.abs(foot(i/40,40)[0]+i-10)<1e-8)
 assert.equal(foot(.75,40)[1],4.6)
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
test('C08 RC2: lower body follows travel across all 64 aim combinations',()=>{
 for(let dir=0;dir<8;dir++)for(let frame=0;frame<24;frame++){
  const m=Object.assign(new Motion(),{walk:1,phase:frame/24,heading:dir})
  const ref=pose(m,{dir},null).legs
  for(let aim=0;aim<8;aim++){
   const q=pose(m,{dir},{dir:aim,age:.076})
   assert.deepEqual(q.legs,ref)
   for(const {toe,knee,hip} of q.legs){
    assert.ok(Math.abs(Math.hypot(toe[0]-knee[0],toe[1]-knee[1])-14)<1e-6)
    assert.ok(Math.hypot(hip[0]-knee[0],hip[1]-knee[1])<17)
   }
  }
  const f=pose(m,{dir},null,{air:1})
  assert.deepEqual(f.legs,pose({...m,phase:.91},{dir},null,{air:1}).legs)
 }
})
test('C08 RC2: glide clears a low prop, delays landing, stops at columns and walls',()=>{
 const v=new Review(images)
 v.input('KeyS');step(v,69);v.input('KeyS',false)
 v.input('KeyD');step(v,140);assert.ok(v.p.x<692)
 v.input('KeyV');step(v,35);v.input('KeyD',false)
 assert.ok(v.p.x>725&&v.p.x<740&&v.glide.blocked)
 assert.doesNotThrow(()=>structuredClone(v.p))
 v.input('KeyV');step(v,26)
 assert.ok(v.glide.air>.65&&!v.glide.requested)
 v.input('KeyD');step(v,60)
 assert.equal(v.glide.air,0)
 v.game.bindBlocks([{kind:'column',radius:22,x:866,y:405}],()=>{})
 v.input('KeyV');step(v,100)
 assert.ok(v.p.x<829&&v.glide.air===1)
 v.game.bindBlocks([],()=>{});step(v,80)
 assert.equal(v.p.x,880)
 v.input('KeyD',false)
 v.input('KeyF');step(v,430)
 assert.equal(v.glide.ticks,0);assert.equal(v.seat,24)
})
test('C08 RC2: air casts keep the gameplay trajectory and end on death',()=>{
 for(const mode of [1,2]){
  const ground=new Review(images,mode),air=new Review(images,mode)
  air.input('KeyV')
  for(const v of [air,ground]){
   step(v,30);v.input('ArrowRight');step(v,7);v.draw(c)
  }
  assert.equal(air.glide.air,1)
  const shots=v=>v.game.snapshot().projectiles.map(({x,y,angle,damage})=>[x,y,angle,damage])
  assert.ok(shots(air).length)
  assert.deepEqual(shots(air),shots(ground))
  air.input('ArrowRight',false);step(air,6400)
  assert.equal(air.prompt,'Поражение')
  assert.equal(air.glide.air,0)
 }
})
