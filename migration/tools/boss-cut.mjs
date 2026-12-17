// Named cut-outs in original source coordinates. Keep the pivot when packing.
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
export async function sheet(path,filename,x,y,w,h,foot,scale){
 const file='migration/art/campaign/monsters-source.png'
 const source=await loadImage(file),origin=createCanvas(w,h)
 const src=origin.getContext('2d')
 src.drawImage(source,-x,-y)
 const slots=[],cell=320
 function layer(key,draw){
  const cv=createCanvas(cell,cell),c=cv.getContext('2d')
  const cut=(d,pic=origin)=>{c.save();if(d)c.clip(new Path2D(d));c.drawImage(pic,0,0);c.restore()}
  draw(c,cut)
  slots.push({key,cv})
  return cv
 }
 function finish(id){
  const a=createCanvas(cell*4,cell*Math.ceil(slots.length/4)),c=a.getContext('2d')
  const parts={}
  for(const [i,{key,cv}] of slots.entries()){
   const x=i%4*cell,y=Math.floor(i/4)*cell
   c.drawImage(cv,x,y)
   parts[key]=[x,y,cell,cell]
  }
  fs.mkdirSync(path,{recursive:true})
  const bytes=a.toBuffer('image/png')
  fs.writeFileSync(path+'/'+filename,bytes)
  fs.writeFileSync(path+'/manifest.json',JSON.stringify({id,source:file,sourceRect:[x,y,w,h],foot,scale,parts,atlas:filename,sha256:createHash('sha256').update(bytes).digest('hex')},null,2)+'\n')
 }
 return {layer,finish,origin}
}
