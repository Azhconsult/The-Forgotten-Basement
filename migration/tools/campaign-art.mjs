import {createCanvas,loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
const root='migration/art/campaign/'
const sheets={
 rewards:'cap vial cuff pick feather apple acorn ring boots fang heart hourglass hollow descent spikes fruit',
 monsters:'twins thorn ember sovereign apple boar raven widow curse fly0 fly1 rat shoot runner burst jailer',
 props:'coin key bomb lock cluster rock pot altar cap cap_cast puff puff_cast spore charm wind gem',
 treasury:'locked unlocked lifting open portal0 portal1 portal2 portal3 boots bracers crown vest hood monocle mask pendant'
}
for(const [name,names] of Object.entries(sheets)){
 const source=name==='props'?'../prison-082/props-source.png':name+'-source.png'
 const image=await loadImage(root+source),width=image.width
 const sheet=createCanvas(256,256),out=sheet.getContext('2d')
 const raw=createCanvas(image.width,image.height),c=raw.getContext('2d')
 c.drawImage(image,0,0)
 const data=c.getImageData(0,0,image.width,image.height).data,frames=[]
 for(let i=0;i<16;i++){
  const col=i%4,row=i>>2,unit=image.width/4
  const x0=Math.round(col*unit),y0=Math.round(row*unit),w=Math.round((col+1)*unit)-x0,h=Math.round((row+1)*unit)-y0
  const mask=new Uint8Array(w*h),groups=[]
  for(let j=0;j<w*h;j++)mask[j]=Number(data[4*((y0+Math.floor(j/w))*width+x0+j%w)+3]>=110)
  for(let j=0;j<mask.length;j++)if(mask[j]){
   const group=[j];mask[j]=0
   for(let p=0;p<group.length;p++){
    const a=group[p]
    for(const n of [a-1,a+1,a-w,a+w])if(mask[n]&&Math.abs(n%w-a%w)<=1){mask[n]=0;group.push(n)}
   }
   groups.push(group)
  }
  groups.sort((a,b)=>b.length-a.length)
  const cell=createCanvas(w,h),cc=cell.getContext('2d'),pixels=cc.createImageData(w,h)
  let l=w,t=h,r=0,b=0
  for(const g of groups){
   if(g.length<groups[0].length*.035)continue
   for(const a of g){
    const x=a%w,y=Math.floor(a/w),off=4*((y0+y)*width+x0+x)
    pixels.data.set(data.subarray(off,off+4),a*4)
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
   }
  }
  cc.putImageData(pixels,0,0)
  const sw=r-l+1,sh=b-t+1,k=60/Math.max(sw,sh),dw=Math.round(sw*k),dh=Math.round(sh*k)
  if(sw<48||sh<48)throw Error(name+i)
  const frame=[col*64,row*64,64,64]
  out.drawImage(cell,l,t,sw,sh,frame[0]+Math.floor((64-dw)/2),frame[1]+Math.floor((64-dh)/2),dw,dh)
  frames.push({id:names.split(' ')[i],source:[x0+l,y0+t,sw,sh],frame})
 }
 const pixels=out.getImageData(0,0,256,256)
 for(let i=0;i<pixels.data.length;i+=4){
  const a=pixels.data[i+3]=pixels.data[i+3]<110?0:255
  for(let j=0;j<3;j++)pixels.data[i+j]=a?Math.round(pixels.data[i+j]/12)*12:0
 }
 out.putImageData(pixels,0,0)
 if(name==='props'){
  const old=await loadImage(root+'../prison-082/props.png')
  // Preserve accepted bomb exactly.
  out.clearRect(128,0,64,64);out.drawImage(old,128,0,64,64,128,0,64,64)
 }
 fs.writeFileSync(root+name+'.png',sheet.toBuffer('image/png'))
 fs.writeFileSync(root+name+'.json',JSON.stringify({source,frames},null,2)+'\n')
}
