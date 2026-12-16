import {createCanvas,loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
const root='migration/art/prison-082/'
const manifest={
 props:'coin key bomb lock cluster rock pot altar cap cap_cast puff puff_cast spore charm wind gem'.split(' '),
 items:JSON.parse(fs.readFileSync('fantasy/data/relics.json')).cells,
 boss:['idle','windup','slam'].flatMap(p=>['s','sw','w','nw'].map(d=>p+'-'+d)).concat(['idle-n','windup-n','slam-n','fallen'])
}
for(const [name,ids] of Object.entries(manifest)){
 const image=await loadImage(root+name+'-source.png')
 const sheet=createCanvas(256,256),out=sheet.getContext('2d')
 const raw=createCanvas(image.width,image.height),c=raw.getContext('2d')
 c.drawImage(image,0,0)
 const data=c.getImageData(0,0,image.width,image.height).data
 const frames=[]
 for(let i=0;i<16;i++){
  const col=i%4,row=i>>2,unit=image.width/4
  let l=image.width,t=image.height,r=0,b=0
  for(let y=Math.round(row*unit);y<Math.round((row+1)*unit);y++)
   for(let x=Math.round(col*unit);x<Math.round((col+1)*unit);x++){
    if(data[(y*image.width+x)*4+3]<145)continue
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
   }
  const w=r-l+1,h=b-t+1,k=60/Math.max(w,h)
  if(w<50||h<50)throw Error(ids[i])
  const dw=Math.round(w*k),dh=Math.round(h*k),x=col*64,y=row*64
  out.drawImage(raw,l,t,w,h,x+Math.floor((64-dw)/2),y+(name==='boss'?62-dh:Math.floor((64-dh)/2)),dw,dh)
  frames.push({id:ids[i],source:[l,t,w,h],frame:[x,y,64,64]})
 }
 const pixels=out.getImageData(0,0,256,256)
 for(let i=0;i<pixels.data.length;i+=4){
  const a=pixels.data[i+3]=pixels.data[i+3]<110?0:255
  for(let j=0;j<3;j++)pixels.data[i+j]=a?Math.round(pixels.data[i+j]/12)*12:0
 }
 out.putImageData(pixels,0,0)
 fs.writeFileSync(root+name+'.png',sheet.toBuffer('image/png'))
 manifest[name]=frames
}
fs.writeFileSync(root+'manifest.json',JSON.stringify(manifest,null,2)+'\n')
