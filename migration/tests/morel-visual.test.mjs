import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {parts} from '../src/morel-parts.js'
import {paintMorelBody,morelVent} from '../src/morel-paint.js'
import {MorelMotion} from '../src/morel-motion.js'
import {Guardian} from '../src/guardian.js'
import {morelSeeds,morelShots,lockMorel} from '../src/morel-combat.js'
import {morelPalette} from '../src/morel-palette.js'
const root='migration/art/095/morel/'
const atlas=await loadImage(root+'morel-atlas.png')
const meta=JSON.parse(readFileSync(root+'manifest.json'))
globalThis.document={createElement:()=>createCanvas(1,1)}
const boss=r=>{
 const b=new Guardian()
 b.configure({region:'prison',depth:1},morelSeeds[r],true)
 return b
}
test('morel: isolated, padded sprites agree with atlas and the embedded duel',async()=>{
 const html=readFileSync('migration/reports/duo/Boss-Duels.html','utf8')
 const embedded=JSON.parse(html.split('const atlas=')[1].split(';\n')[0]).morelParts
 assert.equal(embedded,'data:image/png;base64,'+readFileSync(root+meta.image,'base64'))
 const n=meta.size
 assert.equal(Object.keys(parts).length,18)
 for(const [name,{index,origin:[x,y],rect:[,,w,h]}] of Object.entries(meta.frames)){
  const sprite=await loadImage(root+'parts/'+name+'.png')
  assert.ok(x>=4&&y>=4&&x+w<=n-4&&y+h<=n-4)
  const u=index%meta.columns*n,v=Math.floor(index/meta.columns)*n
  assert.deepEqual(parts[name],[u+x,v+y,w,h])
  const c=createCanvas(n,n).getContext('2d')
  c.drawImage(sprite,0,0)
  const a=c.getImageData(0,0,n,n).data
  c.clearRect(0,0,n,n);c.drawImage(atlas,u,v,n,n,0,0,n,n)
  assert.ok(Buffer.from(a).equals(Buffer.from(c.getImageData(0,0,n,n).data)),name)
 }
})
// Flood only solid model pixels, excluding floor, shadow, sector and missiles.
// A disconnected foot or cap must fail even if another layer fills the gap.
const w=320,h=270,ctx=createCanvas(w,h).getContext('2d')
const stack=new Int32Array(w*h),used=new Uint8Array(w*h)
function connected(b,tag){
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(160,218)
 paintMorelBody(ctx,b,atlas);ctx.restore()
 const a=ctx.getImageData(0,0,w,h).data
 used.fill(0)
 const id=(x,y)=>(218+Math.round(y))*w+160+Math.round(x)
 const start=id(b.morel.body.bx,b.morel.body.by-31)
 let count=1
 stack[0]=start;used[start]=1
 for(let i=0;i<count;i++){
  const k=stack[i]
  for(const p of [k-1,k+1,k-w,k+w])if(!used[p]&&a[p*4+3]>150){
   used[p]=1;stack[count++]=p
  }
 }
 for(const p of b.morel.legs.feet)assert.ok(used[id(p.x-b.s.x+p.side*11,p.y-b.s.y-p.z-9)],tag+' ankle '+p.side)
 for(const p of b.morel.heads)assert.ok(used[id(p.x,p.y-10)],tag+' cap '+p.side)
}
test('morel: a single connected body through eight walk cycles and a reversal',()=>{
 const b=boss(0)
 for(let row=0;row<8;row++){
  b.s.aim=row*Math.PI/4;b.morel=new MorelMotion(b.s)
  for(let t=0;t<44;t++){
   if(t===21)b.s.aim+=Math.PI
   b.s.x+=Math.cos(b.s.aim)*1.32;b.s.y+=Math.sin(b.s.aim)*1.32
   b.morel.age++;b.morel.update(b)
   connected(b,'walk '+row+' '+t)
  }
 }
})
test('morel: both sides of each strike stay attached across windup, contact and recovery',()=>{
 for(let row=0;row<8;row++)for(const side of [-1,1])for(const kind of ['head','overhead','triple']){
  const b=boss(0),{s}=b
  s.aim=row*Math.PI/4
  const m=b.morel=new MorelMotion(s)
  m.stage=kind==='triple'?'window':'head';m.side=-side;m.open=Number(kind==='triple')
  lockMorel(b,{x:s.x+190*Math.cos(s.aim),y:s.y+190*Math.sin(s.aim)},kind,side)
  const q=m.cue
  for(const f of [0,.38,.7,.84,.9,.95,1,1.08,1.29,1.6,1.99]){
   q.elapsed=Math.round(f<=1?q.wind*f:q.wind+q.recovery*(f-1))
   m.age=q.elapsed;m.update(b)
   connected(b,[kind,side,row,q.elapsed].join(' '))
  }
 }
})
test('morel: every volley leaves the illuminated gills of the firing cap, never the exposed one',()=>{
 for(let rank=0;rank<6;rank++)for(const side of [-1,1]){
  const b=boss(rank),{s,morel:m}=b
  m.open=1;m.side=-side;m.stage='window';m.update(b)
  lockMorel(b,{x:s.x+side*100,y:s.y-145},'triple',side)
  const q=m.cue
  for(q.elapsed=0;q.elapsed<=q.wind;q.elapsed++){
   m.update(b)
   const v=morelVent(b)
   assert.equal(v.h.side,side);assert.equal(v.h.plate,0)
   if(q.elapsed!==q.wind)continue
   connected(b,'rank '+rank+' '+side)
   for(const a of morelShots(q))assert.ok(Math.hypot(s.x+v.x-a.x,s.y+v.y-a.y+30)<1e-6)
   const pixel=ctx.getImageData(160+Math.round(v.x),218+Math.round(v.y),1,1).data
   assert.ok(pixel[0]>230&&pixel[1]>165,'unlit vent '+rank+' '+side)
  }
 }
})
test('morel: no unmapped lemon speckles on azure cap tops',()=>{
 const blue=morelPalette(atlas,1)
 assert.equal(blue,morelPalette(atlas,1))
 for(const [id,[x,y,W,H]] of Object.entries(parts))if(id.startsWith('cap-')){
  const a=blue.getContext('2d').getImageData(x,y,W,Math.floor(H*.54)).data
  for(let i=0;i<a.length;i+=4)if(a[i+3]>230&&a[i+1]>150)assert.ok(a[i+2]>=a[i],id)
 }
})
