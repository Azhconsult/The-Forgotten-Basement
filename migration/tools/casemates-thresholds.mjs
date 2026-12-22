import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFileSync,mkdirSync} from 'node:fs'
const root='migration/art/casemates/thresholds/',frames={}
mkdirSync(root+'frames',{recursive:true})
const image=await loadImage(root+'atlas.png')
const ctx=createCanvas(image.width,image.height).getContext('2d')
ctx.drawImage(image,0,0)
const data=ctx.getImageData(0,0,image.width,image.height).data
for(const [i,name] of ['bossSide','bossClosed','bossSouth','stairs','hatch','chasm','mint','mintTurn','silverKey'].entries()){
 const a=Math.floor(i/3)*418,b=(i%3)*418
 let l=1254,t=1254,r=0,d=0
 for(let y=a;y<a+418;y++)for(let x=b;x<b+418;x++){
  if(data[4*(y*image.width+x)+3]<12)continue
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y)
 }
 const w=r-l+1,h=d-t+1
 console.log(name,l,t,w,h)
 if(w<150||h<150||l===b||t===a||d===a+417||r===b+417)throw Error('Check gutter at '+name)
 const cut=createCanvas(w,h)
 cut.getContext('2d').drawImage(image,l,t,w,h,0,0,w,h)
 frames[name]={page:4,rect:[l,t,w,h],pivot:[.5,.5]}
 writeFileSync(root+'frames/'+name+'.png',cut.toBuffer('image/png'))
}
writeFileSync(root+'frames.json',JSON.stringify(frames,null,1)+'\n')
