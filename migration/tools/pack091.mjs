import {createCanvas,loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
const root='migration/art/091/'
const manifest={}
for(const name of ['rat','crow','boar','garden','prison']){
 const img=await loadImage(root+'source/'+name+'.png')
 const boss=img.width!==img.height,cols=boss?5:6,rows=boss?4:6,size=boss?112:name==='rat'?64:96
 const sheet=createCanvas(cols*size,rows*size),ctx=sheet.getContext('2d')
 const cuts=boss?[0,280,560,841,1120,1402]:[0,219,430,620,823,1034,1254]
 const lines=boss?(name==='garden'?[0,275,540,811,1122]:[0,265,543,810,1122]):[0,210,417,622,826,1040,1254]
 const frames=[]
 for(let i=0;i<rows*cols;i++){
  const col=i%cols,row=Math.floor(i/cols)
  const x=cuts[col],y=lines[row],w=cuts[col+1]-x,h=lines[row+1]-y
  const cv=createCanvas(w,h),c=cv.getContext('2d');c.drawImage(img,-x,-y)
  const data=c.getImageData(0,0,w,h),a=data.data
  let l=w,r=0,t=h,b=0
  for(let j=0;j<w*h;j++){
   if(a[j*4+3]<120){a[j*4+3]=0;continue}
   const xx=j%w,yy=Math.floor(j/w)
   l=Math.min(l,xx);r=Math.max(r,xx);t=Math.min(t,yy);b=Math.max(b,yy)
  }
  if(r-l<60||b-t<40)throw Error(name+i)
  c.putImageData(data,0,0)
  const s=(size-4)/Math.max(w,h-10)
  const dx=col*size+Math.round((size-(r-l+1)*s)/2),dy=row*size+size-2-Math.round((b-t+1)*s)
  ctx.drawImage(cv,l,t,r-l+1,b-t+1,dx,dy,Math.round((r-l+1)*s),Math.round((b-t+1)*s))
  frames.push({source:[x+l,y+t,r-l+1,b-t+1],rect:[col*size,row*size,size,size],anchor:[size/2,size-2]})
 }
 manifest[name]={cols,rows,size,frames}
 fs.writeFileSync(root+name+'.png',sheet.toBuffer('image/png'))
}
const world=await loadImage(root+'source/world.png')
const cv=createCanvas(640,640),c=cv.getContext('2d')
c.drawImage(world,0,0,640,640)
fs.writeFileSync(root+'world.png',cv.toBuffer('image/png'))
for(const name of ['gardenStrike','prisonStrike','mobStrike']){
 const img=await loadImage(root+'source/'+name+'.png')
 const mob=name==='mobStrike',cols=mob?4:5,size=mob?64:112
 const sheet=createCanvas(cols*size,4*size),ctx=sheet.getContext('2d')
 const rows=mob?[0,309,625,935,1254]:name==='gardenStrike'?[0,277,555,824,1122]:[0,273,548,824,1122]
 const frames=[]
 for(let i=0;i<cols*4;i++){
  const col=i%cols,row=Math.floor(i/cols)
  const x=Math.round(col*img.width/cols),y=rows[row]
  const source=[x,y,Math.round((col+1)*img.width/cols)-x,rows[row+1]-y]
  const rect=[col*size,row*size,size,size]
  ctx.drawImage(img,...source,rect[0]+2,rect[1]+2,size-4,size-4)
  frames.push({source,rect,anchor:[size/2,size-2]})
 }
 const pixels=ctx.getImageData(0,0,sheet.width,sheet.height)
 for(let i=3;i<pixels.data.length;i+=4)if(pixels.data[i]<135)pixels.data[i]=0
 ctx.putImageData(pixels,0,0)
 manifest[name]={cols,rows:4,size,frames}
 fs.writeFileSync(root+name+'.png',sheet.toBuffer('image/png'))
}
fs.writeFileSync(root+'frames.json',JSON.stringify(manifest))
