// Rebuild the CEN09 joint atlas from the approved, transparent game frames.
// The far half of a ring sits behind its neighbour on the source sheet.
// Complete it with the visible half, so a turn never opens a transparent slit.
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
import sheet from '../art/bestiary/game/frames.json' with {type:'json'}
const path='migration/art/bestiary/game/'
const src=await loadImage(path+'atlas.png')
const page=createCanvas(384,384),ctx=page.getContext('2d')
const parts={}
const sources=[
 ['cen090',2,'M0 70V21L15 25Q38 21 49 40Q58 60 41 71Z',26,48,66,2,23,61,83,56],
 ['cen091',0,'M0 62V14L32 14Q50 20 51 39Q50 57 29 62Z',26,39,65,1,16,38,86,40],
 ['cen092',0,'M0 66V8L23 7L22 18Q44 24 48 41Q52 56 34 66Z',24,44,49,17,18,40,85,54],
 ['cen093',0,'M0 80V18L29 16Q62 19 65 45Q69 68 45 80Z',32,50,67,0,21,59,84,48]
]
for(const [row,[id,pose,mask,hx,hy,cx,top,r,h,tx,ty]] of sources.entries()){
 const [u,v,w,height]=sheet.frames[id][pose],y=row*96+48
 const frame=()=>ctx.drawImage(src,u,v,w,height,0,0,w,height)
 const layer=(i,draw)=>{
  ctx.save();ctx.translate(i*96+48,y);draw();ctx.restore()
 }
 parts[id]=[]
 layer(0,()=>{
  ctx.translate(-hx,-hy)
  const shape=new Path2D(mask)
  ctx.clip(shape);frame()
  ctx.globalCompositeOperation='source-atop';ctx.lineWidth=3.4;ctx.strokeStyle='#2e1620';ctx.stroke(shape)
 })
 layer(1,()=>{
  const ring=new Path2D()
  ring.ellipse(0,0,r,h/2,0,0,2*Math.PI)
  ctx.fillStyle=['#a26a43','#913f2d','#693749','#913f2d'][row]
  ctx.fill(ring)
  ctx.save();ctx.clip(ring)
  for(const sign of [-1,1]){
   ctx.save();ctx.scale(sign,1)
   ctx.beginPath();ctx.rect(-.5,-h/2,r+1,h);ctx.clip()
   ctx.translate(-cx,-top-h/2);frame();ctx.restore()
  }
  ctx.restore()
  ctx.lineWidth=2.3;ctx.strokeStyle='#311821';ctx.stroke(ring)
 })
 layer(2,()=>{
  ctx.translate(-tx,-ty+16)
  ctx.beginPath();ctx.ellipse(tx,ty-16,22,22,0,0,2*Math.PI);ctx.clip()
  frame()
  ctx.globalCompositeOperation='source-atop';ctx.lineWidth=3;ctx.strokeStyle='#311821';ctx.stroke()
 })
 if(id==='cen092')layer(3,()=>{
  ctx.translate(-44,-16)
  ctx.clip(new Path2D('M31 19Q41 1 59 0Q49 12 48 23Q36 25 31 19Z'))
  frame()
 })
 for(let i=0;i<(id==='cen092'?4:3);i++)parts[id].push([i*96+2,row*96+2,92,92])
}
writeFileSync(path+'larva.png',page.toBuffer('image/png'))
writeFileSync(path+'larva.json',JSON.stringify(parts,null,1)+'\n')
