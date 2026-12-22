// The lossless original sheets double as game atlases. Trim padding without resampling.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
const root='migration/art/casemates/fx/',frames={}
for(const [page,file,rows,xs,ys] of [
 [2,'effects',['goldSpin','bombFuse','blast','masonry'],[0,312,619,940,1254],[0,300,632,930,1254]],
 [3,'props',['clay','skullPile','powder','box'],[0,315,600,914,1254],[0,329,605,937,1254]]
]){
 const image=await loadImage(root+file+'.png'),c=createCanvas(1254,1254).getContext('2d')
 c.drawImage(image,0,0)
 const data=c.getImageData(0,0,1254,1254).data
 for(const [row,prefix] of rows.entries())for(let j=0;j<4;j++){
  const name=prefix+j
  let l=1254,t=1254,r=0,b=0
  for(let y=ys[row];y<ys[row+1];y++)for(let x=xs[j];x<xs[j+1];x++){
   if(data[(1254*y+x)*4+3]<8)continue
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  const w=r-l+1,h=b-t+1
  if(w<50||h<50)throw Error(name)
  const cut=createCanvas(w,h)
  cut.getContext('2d').drawImage(image,l,t,w,h,0,0,w,h)
  frames[name]={page,rect:[l,t,w,h],pivot:[.5,.5]}
  writeFileSync(root+'frames/'+name+'.png',cut.toBuffer('image/png'))
 }
}
writeFileSync(root+'frames.json',JSON.stringify(frames,null,1)+'\n')
