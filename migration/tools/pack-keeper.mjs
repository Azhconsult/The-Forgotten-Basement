import {createCanvas,loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const root='migration/art/093/keeper/'
const src=await loadImage(root+'source.png')
if(src.width!==1254||src.height!==1254)throw Error('wrong source dimensions')
const keys=['south','southWest','west','northWest','north','shoulder','rock','boot','fist','raised','punch','knuckles','chain','buds','broken','fallen']
const tile=192
const sheet=createCanvas(tile*4,tile*4),out=sheet.getContext('2d')
const parts={}
const temp=createCanvas(src.width,src.height),c=temp.getContext('2d')
c.drawImage(src,0,0)
const xs=[0,318,625,922,1254],ys=[0,317,630,941,1254]
for(const [id,key] of keys.entries()){
 const u=id%4,v=Math.floor(id/4)
 const x=xs[u],y=ys[v],w=xs[u+1]-x,h=ys[v+1]-y
 const im=c.getImageData(x,y,w,h),a=im.data
 let l=w,r=0,t=h,b=0
 for(let j=0;j<w*h;j++){
  const alpha=j*4+3
  if(a[alpha]<82){a[alpha]=0;continue}
  const i=j%w,k=Math.floor(j/w)
  l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,k);b=Math.max(b,k)
 }
 c.putImageData(im,x,y)
 const sw=r-l+1,sh=b-t+1,k=188/Math.max(sw,sh)
 const dw=Math.round(sw*k),dh=Math.round(sh*k)
 const rect=[tile*u+Math.floor((tile-dw)/2),tile*v+Math.floor((tile-dh)/2),dw,dh]
 const source=[x+l,y+t,sw,sh]
 out.imageSmoothingQuality='high'
 out.drawImage(temp,...source,...rect)
 parts[key]={source,rect}
}
const bytes=sheet.toBuffer('image/png')
const manifest={id:'prison-1-0',source:'source.png',atlas:'keeper.png',cell:192,size:[768,768],parts,sha256:createHash('sha256').update(bytes).digest('hex'),directionOrder:['west/mirror','southWest/mirror','south','southWest','west','northWest','north','northWest/mirror'],anchor:'world feet at s.x, s.y',timeline:'../../../src/keeper-motion.js',builder:'node migration/tools/pack-keeper.mjs'}
fs.writeFileSync(root+'keeper.png',bytes)
fs.writeFileSync(root+'manifest.json',JSON.stringify(manifest,null,2)+'\n')
