import {createCanvas,loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
const root='migration/art/bestiary/',dir=root+'concepts/',out=root+'game/'
const names=fs.readdirSync(dir).filter(n=>n.startsWith('CEN')&&(!n.startsWith('CEN09')||n.includes('transparent'))).sort()
if(names.length!==12)throw Error('Missing CEN sources')
const canvas=(w,h)=>createCanvas(w,h)
const cuts='migration/.generated/cen-cuts/'
fs.rmSync(cuts,{recursive:true,force:true})
fs.mkdirSync(cuts,{recursive:true})
const page=canvas(2048,2048),ctx=page.getContext('2d'),frames={}
let slot=0
for(const [index,name] of names.entries()){
 const family=index+1,img=await loadImage(dir+name),W=img.width,H=img.height
 const src=canvas(W,H).getContext('2d');src.drawImage(img,0,0)
 const pixels=src.getImageData(0,0,W,H).data
 const width=[0,800,930,930][family]||540,k=W/width
 const X=x=>Math.round(x*k)
 if(family>=4){
  const runs=(size,take)=>{
   const a=[]
   for(let i=0;i<size;i++)if(take(i)){
    if(!a.length||i-a.at(-1)[1]>3)a.push([i,i]);else a.at(-1)[1]=i
   }
   return a.filter(([l,r])=>r-l>3).map(([l,r])=>[Math.round(l/k),Math.round(r/k)])
  }
  if(process.argv.includes('--measure')){
   console.log(family, Math.round(H/k))
   for(let row=0;row<3;row++){
    const top=Math.round(H*row/3),bot=Math.round(H*(row+1)/3),xs=new Uint16Array(W),ys=new Uint16Array(H)
    for(let y=top;y<bot;y++)for(let x=0;x<W;x++)if(pixels[(y*W+x)*4+3]>68){xs[x]++;ys[y]++}
    console.log(runs(H,y=>ys[y]>4).join(':'),runs(W,x=>xs[x]>4).join(' '))
   }
  }
 }
 // Coordinates use 800, 930 or 540 as the reference sheet width. Only the
 // connected painted silhouette is retained on the three parchment sheets.
 function cut([x,y,right,bottom]){
  const l=X(x),t=X(y),w=X(right)-l,h=X(bottom)-t
  const cv=canvas(w,h),c=cv.getContext('2d'),im=src.getImageData(l,t,w,h),a=im.data
  const mask=new Uint8Array(w*h),queue=new Int32Array(w*h)
  for(let i=0;i<mask.length;i++){
   const j=i*4
   mask[i]=family>3?Number(a[j+3]>35):Number(a[j]<146||a[j+1]<118||a[j+2]<93||a[j]-a[j+2]>61)
  }
  function flood(start,from,to){
   let end=1;queue[0]=start;mask[start]=to
   for(let i=0;i<end;i++){
    const u=queue[i]
    for(const n of [u-w,u+w,u%w?u-1:-1,(u+1)%w?u+1:-1])if(mask[n]===from){mask[n]=to;queue[end++]=n}
   }
   return end
  }
  let best=0,seed=0
  for(let i=0;i<mask.length;i++)if(mask[i]===1){
   const n=flood(i,1,2)
   if(n>best){best=n;seed=i}
  }
  if(best<50)throw Error('Empty frame '+name+' '+x+','+y)
  flood(seed,2,3)
  for(let i=0;i<mask.length;i++)if(mask[i]!==3)mask[i]=0
  if(family<=3){
   for(let i=0;i<mask.length;i++)if(!mask[i]&&(i<w||i>=w*(h-1)||i%w===0||i%w===w-1))flood(i,0,4)
  }
  let x0=w,x1=0,y0=h,y1=0
  for(let i=0;i<mask.length;i++){
   const u=i%w,v=Math.floor(i/w)
   if(mask[i]===4||family>3&&!mask[i])a[i*4+3]=0
   else{x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}
  }
  c.putImageData(im,0,0)
  return [cv,x0,y0,x1-x0+1,y1-y0+1]
 }
 function record(row,boxes){
  const id='cen'+String(family).padStart(2,'0')+row
  frames[id]=[]
  const used=new Map()
  for(const box of boxes){
   const key=box.join()
   if(used.has(key)){frames[id].push(used.get(key));continue}
   const [cv,x,y,w,h]=cut(box)
   const single=canvas(w,h)
   single.getContext('2d').drawImage(cv,x,y,w,h,0,0,w,h)
   fs.writeFileSync(cuts+id+'-'+frames[id].length+'.png',single.toBuffer('image/png'))
   const z=Math.min(106/w,106/h,1.25),a=Math.round(w*z),b=Math.round(h*z)
   const u=slot%18*112+3,v=Math.floor(slot/18)*112+3
   if(v+b>2048)throw Error('Atlas overflow')
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
   ctx.drawImage(cv,x,y,w,h,u,v,a,b)
   const rect=[u,v,a,b]
   frames[id].push(rect);used.set(key,rect);slot++
  }
 }
 // idle, stride, alternate, anticipation, release, recovery, death, accent
 if(family===1){
  for(let i=0;i<4;i++){
   const dx=i%2*400,dy=i>1?267:0
   const box=(l,t,r,b)=>[l+dx,t+dy,r+dx,b+dy]
   const face=box(188,58,277,134),side=box(188,137,277,206),rest=box(8,234,67,283)
   const attack=i===1?box(187,231,233,261):box(186,233,260,282)
   record(i,[face,side,rest,box(131,234,186,281),attack,rest,box(326,265,391,289),side])
  }
 }else if(family===2){
  for(let i=0;i<3;i++){
   const y=[469,535,609][i],end=[510,585,660][i]
   const strip=(a,b)=>[a,y,b,end]
   const side=[[289,121,418,174],[283,254,419,311],[286,384,414,439]][i]
   const face=[[290,62,369,120],[289,188,398,255],[294,319,382,384]][i]
   record(i,[side,strip(232,338),strip(107,208),i===2?strip(107,208):strip(353,461),strip(482,616),strip(637,746),i===2?[765,627,913,660]:strip(765,913),face])
  }
 }else if(family===3){
  for(const [i,boxes] of [
   [[256,66,317,119],[196,463,245,508],[253,463,311,508],[389,460,455,508],[458,467,533,508],[669,461,721,508],[803,476,906,505],[342,66,405,118]],
   [[262,186,343,245],[191,529,241,580],[244,529,296,580],[377,532,429,580],[501,530,561,578],[680,531,741,579],[811,540,914,579],[274,247,346,308]],
   [[244,320,305,378],[191,604,242,660],[246,606,300,660],[370,620,431,660],[538,603,595,650],[693,607,748,660],[812,617,917,661],[321,320,387,380]]
  ].entries())record(i,boxes)
 }else{
  const columns={
   4:[[0,81,128,178,228,284,331,380,427,481,540],[0,78,126,180,228,286,334,383,429,484,540],[0,80,128,180,228,283,333,391,435,486,510,540]],
   5:[[0,90,140,190,239,289,362,415,472,540],[0,90,142,196,252,304,368,425,477,540],[0,95,149,207,268,330,398,469,540]],
   6:[[0,88,144,200,254,316,368,419,477,540],[0,83,138,194,248,310,365,420,477,540],[0,85,139,192,246,302,365,418,479,540]],
   7:[[0,87,138,198,249,320,375,429,540],[0,88,138,198,246,317,374,438,470,540],[0,83,132,192,239,305,370,421,485,540]],
   8:[[0,92,150,209,270,347,409,468,540],[0,93,151,210,270,345,408,468,540],[0,93,151,210,270,358,413,468,540]],
   9:[[0,104,165,227,288,355,416,485,540],[0,105,167,229,285,354,421,484,540],[0,105,165,226,288,353,415,478,540]],
   10:[[0,88,135,188,244,302,365,417,474,540],[0,90,134,186,246,294,360,417,472,540],[0,91,138,188,243,294,370,415,474,540]],
   11:[[0,93,136,203,254,316,376,433,479,540],[0,93,135,187,253,306,373,426,481,540],[0,94,139,203,255,316,375,427,479,540]],
   12:[[0,79,158,235,306,389,458,540],[0,79,155,227,306,384,457,540],[0,74,157,226,305,383,453,540]]
  }[family]
  const order={
   4:['01245697','01245697','01234578'],
   5:['01234567','01234567','01234561'],
   6:['01234675','01234675','01234675'],
   7:['012345670','01234561','012345671'],
   8:['012345670','012345670','012345670'],
   9:['012346750','012345671','012345671'],
   10:['012345687','012345687','012345687'],
   11:['012345687','023145687','012345687'],
   12:['01234562','01234552','01234562']
  }[family]
  for(let i=0;i<3;i++){
   const edges=columns[i],h=family===10?90:60
   const row=n=>[edges[n],h*i,edges[n+1],h*(i+1)]
   record(i,[...order[i].slice(0,8)].map(n=>row(+n)))
   if(family===4&&i===2)record(3,[row(9),row(10)])
   if(family===5&&i===2)record(3,[[471,149,494,180],[490,124,518,155]])
   if(family===7&&i===1)record(3,[row(7),row(8)])
   if(family===9&&i===1)record(3,[[425,85,453,117],[451,71,482,105]])
   if(family===12&&i===1)record(3,[[460,83,491,112],[485,66,516,92]])
  }
 }
}
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(out+'atlas.png',page.toBuffer('image/png'))
fs.writeFileSync(out+'frames.json',JSON.stringify({pivot:'bottom-center',phases:['idle','move','stride','wind','attack','recover','death','accent'],frames},null,1))
console.log(Object.keys(frames).length,slot)
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
for(let n=1;n<=12;n++){
 const prefix='cen'+String(n).padStart(2,'0')
 const list=fs.readdirSync(cuts).filter(f=>f.startsWith(prefix)).sort()
 for(const f of list)fs.utimesSync(cuts+f,1797984000,1797984000)
 const target=resolve(out+prefix+'.zip')
 fs.rmSync(target,{force:true})
 execFileSync('zip',['-qX',target,...list],{cwd:cuts,env:{...process.env,TZ:'UTC'}})
}
