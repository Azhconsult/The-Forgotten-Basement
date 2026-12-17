import {createCanvas,loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
const root='migration/art/092/'
const manifest={size:192,anchor:[96,189],rows:['s','sw','w','nw','n'],mirror:['se','e','ne']}
for(const name of ['walk','attack','death']){
 const img=await loadImage(root+'source/'+name+'.png')
 const sheet=createCanvas(1152,960),ctx=sheet.getContext('2d')
 const rows=name==='attack'?[0,222,449,678,902,1145]:[0,231,457,687,915,1145]
 const cols=name==='attack'?[0,234,451,665,902,1140,1374]:[0,229,458,687,916,1145,1374]
 const frames=[]
 for(let i=0;i<30;i++){
  const row=Math.floor(i/6),col=i%6
  const x=cols[col],y=rows[row],w=cols[col+1]-x,h=rows[row+1]-y
  const tile=createCanvas(w,h),c=tile.getContext('2d')
  c.drawImage(img,-x,-y)
  const data=c.getImageData(0,0,w,h),a=data.data
  let l=w,r=0,t=h,b=0
  for(let j=0;j<w*h;j++){
   if(a[j*4+3]<100){a[j*4+3]=0;continue}
   const xx=j%w,yy=Math.floor(j/w)
   if(name==='attack'&&col===3&&xx<4){a[j*4+3]=0;continue}
   l=Math.min(l,xx);r=Math.max(r,xx);t=Math.min(t,yy);b=Math.max(b,yy)
  }
  c.putImageData(data,0,0)
  const k=Math.min(name==='attack'?.86:.81,187/(r-l+1),186/(b-t+1))
  const dw=Math.round((r-l+1)*k),dh=Math.round((b-t+1)*k)
  if(dw<90||dh<60)throw Error(name+i)
  ctx.drawImage(tile,l,t,r-l+1,b-t+1,col*192+Math.round((192-dw)/2),row*192+189-dh,dw,dh)
  frames.push({source:[x+l,y+t,r-l+1,b-t+1],rect:[col*192,row*192,192,192]})
 }
 manifest[name]=frames
 fs.writeFileSync(root+name+'.png',sheet.toBuffer('image/png'))
}
fs.writeFileSync(root+'frames.json',JSON.stringify(manifest))
