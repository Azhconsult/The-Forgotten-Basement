const fs=require('node:fs'),sharp=require('sharp'),{execFileSync}=require('node:child_process')
const path='migration/art/c10/'
const sheets=[
 ['bull',[0,298,575,850,1114,1402],[0,288,566,837,1122]],
 ['demon',[0,298,565,834,1106,1402],[0,274,542,797,1122]],
 ['shark',[0,303,584,854,1106,1402],[0,302,548,824,1122]],
 ['leather',[0,309,580,814,1080,1402],[0,291,568,850,1122]],
 ['limbs',[0,301,554,794,1127],[0,285,555,832,1102,1395]],
 ['extras',[0,362,724,1086,1448],[0,362,724,1086]]]
const parts={},layers=[],width=2048
let x=2,y=2,line=0
// Flood exterior only. Light regions inside enclosed outlines (e.g. the knife) stay opaque.
function matte(buf,w,h,j){
 const q=[],visited=new Set()
 for(let u=0;u<w;u++)q.push(u,(h-1)*w+u)
 for(let v=0;v<h;v++)q.push(v*w,v*w+w-1)
 while(q.length){
  const k=q.pop()
  if(k<0||k>=w*h||visited.has(k))continue
  visited.add(k)
  const i=k*4,r=buf[i],g=buf[i+1],b=buf[i+2]
  if(j===5?(Math.min(r,g,b)<(b-r>25?178:144)||b-r>46||r-g>52):buf[i+3]>65)continue
  buf[i+3]=0
  q.push(k-1,k+1,k-w,k+w)
 }
}
async function pack(key,input,size){
 const cleaned=await sharp(input).trim({threshold:8}).png().toBuffer()
 fs.writeFileSync(path+'parts/'+key+'.png',cleaned)
 const {data,info:{width:w,height:h}}=await sharp(cleaned).resize(size,size,{fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true})
 if(x+w+2>width){x=2;y+=line+4;line=0}
 parts[key]=[x,y,w,h]
 layers.push({input:data,left:x,top:y})
 x+=w+4;line=Math.max(line,h)
}
;(async()=>{
 for(const dir of ['atlas','parts'])fs.mkdirSync(path+dir,{recursive:true})
 for(const [j,[file,xs,ys]] of sheets.entries()){
  const image=sharp(path+'masters/'+file+'.png').ensureAlpha()
  for(let a=0;a<ys.length-1;a++)for(let d=0;d<xs.length-1;d++){
   let left=xs[d],top=ys[a],w=xs[d+1]-left,h=ys[a+1]-top
   if(j===1&&a===1&&d===2){left=565;w=269}
   if(j===2&&a<2&&d===2)w=283
   if(j===2&&a<2&&d===3){left+=7;w-=7}
   const buf=await image.clone().extract({left,top,width:w,height:h}).raw().toBuffer()
   matte(buf,w,h,j)
   const raw={width:w,height:h,channels:4}
   const id=j*4+a+10
   const key=j<3?'head'+id+'_'+d:j===3?'coat'+a+d:j===4?['arm','fist','foot','side'][d]+a:['wing0','wing1','wing2','wing3','tuft','fin','arm5','fist5','shard','wisp','knife','pad'][4*a+d]
   const png=await sharp(buf,{raw}).png().toBuffer()
   await pack(key,png,j<3?158:j===5?168:118)
  }
 }
 const height=y+line+2
 await sharp({create:{width,height,channels:4,background:'#0000'}}).composite(layers).png({palette:true,colours:256,dither:0,effort:5}).toFile(path+'atlas/kin.png')
 fs.writeFileSync(path+'atlas/kin.json',JSON.stringify(parts))
 for(let i=0;i<layers.length;i+=20)execFileSync('zip',['-q','-X','-0','../parts-'+i+'.zip',...Object.keys(parts).slice(i,i+20).map(k=>k+'.png')],{cwd:path+'parts'})
 console.log(width,height,layers.length)
})()
