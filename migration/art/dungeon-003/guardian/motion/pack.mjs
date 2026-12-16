import {createCanvas,loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const src=await loadImage('source.png'),atlas=createCanvas(2048,1024),meta={anchor:[128,224],frames:{}}
const xs=[0,216,441,662,884,1111,1335,1553,1774],ys=[0,219,450,657,887]
for(let j=0;j<4;j++)for(let i=0;i<8;i++){
 const id=['strideA','strideB','rush','hurt'][j]+'-'+['s','sw','w','nw','n','ne','e','se'][i]
 const t=createCanvas(256,256),g=t.getContext('2d')
 g.drawImage(src,xs[i],ys[j],xs[i+1]-xs[i],ys[j+1]-ys[j],0,0,xs[i+1]-xs[i],ys[j+1]-ys[j])
 const a=g.getImageData(0,0,256,256).data
 let l=256,r=0,b=0
 for(let k=3;k<a.length;k+=4)if(a[k]>48){const x=(k>>2)%256;l=Math.min(l,x);r=Math.max(r,x);b=Math.max(b,k>>10)}
 const f=createCanvas(256,256);f.getContext('2d').drawImage(t,128-Math.round((l+r)/2),223-b)
 fs.writeFileSync(id+'.png',f.toBuffer('image/png'))
 atlas.getContext('2d').drawImage(f,i*256,j*256);meta.frames[id]=[i*256,j*256,256,256]
}
fs.writeFileSync('atlas.png',atlas.toBuffer('image/png'));fs.writeFileSync('manifest.json',JSON.stringify(meta,null,2))
