// Run from the repository root with Node 24. Decode unpremultiplied RGBA
// directly to preserve the shaded edges of the original PNGs.
import fs from 'node:fs'
import {inflateSync,deflateSync,crc32} from 'node:zlib'
import {parts} from './spore-parts.mjs'
const folder='migration/art/'
function read(file){
 const bytes=fs.readFileSync(folder+file+'.png'),w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20)
 if(bytes[24]!==8||bytes[25]!==6||bytes[28])throw Error('Expected non-interlaced RGBA8')
 const chunks=[]
 for(let i=8;i<bytes.length;){
  const n=bytes.readUInt32BE(i)
  if(bytes.toString('ascii',i+4,i+8)==='IDAT')chunks.push(bytes.subarray(i+8,i+8+n))
  i+=n+12
 }
 const raw=inflateSync(Buffer.concat(chunks)),pixels=Buffer.alloc(w*h*4)
 let k=0
 for(let y=0;y<h;y++){
  const mode=raw[k++]
  for(let x=0;x<w*4;x++){
   const t=y*w*4+x,b=pixels[t-w*4]||0,a=x<4?0:pixels[t-4],c=x<4?0:pixels[t-w*4-4]||0
   const da=Math.abs(b-c),db=Math.abs(a-c),dc=Math.abs(a+b-2*c)
   pixels[t]=raw[k++]+[0,a,b,(a+b)>>1,da<=db&&da<=dc?a:db<=dc?b:c][mode]
  }
 }
 return (x,y)=>pixels.subarray(4*(y*w+x),4*(y*w+x+1))
}
const walk=read('092/walk'),attack=read('092/attack'),minion=read('campaign/monsters')
const w=960,h=256,raw=Buffer.alloc(h*(1+w*4))
parts((i,x,y)=>walk(x,192*i+y),(i,x,y)=>attack(576+x,192*i+y),
 (x,y)=>minion(64+x,192+y),(x,y)=>minion(x,192+y),
 (x,y,p)=>{if(p[3])raw.set(p,1+4*x+y*(1+4*w))})
function int(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(type,data){
 const b=Buffer.concat([Buffer.from(type),data])
 return Buffer.concat([int(data.length),b,int(crc32(b))])
}
const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
 chunk('IHDR',Buffer.concat([int(w),int(h),Buffer.from([8,6,0,0,0])])),
 chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
fs.writeFileSync(folder+'092/arena/spore.png',png)
