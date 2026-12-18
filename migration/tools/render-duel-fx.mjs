import {createCanvas,loadImage} from '@napi-rs/canvas'
import {mkdirSync,writeFileSync} from 'node:fs'
const root='migration/art/095/duel-fx/'
const sheet=await loadImage(root+'source.png')
const size=160,atlas=createCanvas(size*3,size*4),ctx=atlas.getContext('2d')
const frames=[],rows=['meteor','pool','flame','seed']
const yy=[32,283,571,922,sheet.height]
const source=createCanvas(sheet.width,sheet.height),c=source.getContext('2d')
c.drawImage(sheet,0,0)
const alpha=c.getImageData(0,0,sheet.width,sheet.height).data
mkdirSync(root+'parts',{recursive:true})
for(const [row,id] of rows.entries())for(let j=0;j<3;j++){
 let l=sheet.width,r=0,t=sheet.height,b=0
 for(let y=yy[row];y<yy[row+1];y++)for(let x=Math.floor(j*sheet.width/3);x<Math.floor((j+1)*sheet.width/3);x++){
  if(alpha[4*(y*sheet.width+x)+3]<64)continue
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 const w=r-l+1,h=b-t+1,name=id+'-'+j
 if(w<160||h<150||w>420||h>320)throw Error(name+' '+[l,t,w,h])
 const part=createCanvas(w+4,h+4)
 part.getContext('2d').drawImage(sheet,2-l,2-t)
 writeFileSync(root+'parts/'+name+'.png',part.toBuffer('image/png'))
 // Transparent gutters prevent neighbouring frames bleeding at game scale.
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(part,j*size+4,row*size+4,size-8,size-8)
 frames.push({name,source:[l-2,t-2,w+4,h+4],frame:[j*size+4,row*size+4,size-8,size-8]})
}
writeFileSync(root+'atlas.png',atlas.toBuffer('image/png'))
writeFileSync(root+'manifest.json',JSON.stringify({version:'0.9.5-rc.4',source:'source.png',atlas:'atlas.png',rows,frames},null,2)+'\n')
