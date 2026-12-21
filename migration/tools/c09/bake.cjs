'use strict'
const fs=require('node:fs'),sharp=require('sharp'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const document={createElement:()=>createCanvas(1,1)}
const path='migration/art/c09/'
const {actorKit,defaultLook,clips,rigs}=eval(fs.readFileSync('migration/src/c09/actor.js','utf8').replace(/^export /gm,'')+';({actorKit,defaultLook,clips,rigs})')
const samples={idle:[0,12,24,34],walk:[0,3,6,9,12,15,18,21],run:[0,3,6,9,12,15],strike:[0,4,7,10,12,15,18,21],throw:[0,5,9,13,15,18,22,26],pick:[0,6,9,12,15,18,22,26],take:[0,6,12,17,20,24,28,32],drink:[0,6,12,18,24,30,36,39],fly:[0,6,12,18,24,30],shift:[0,6,12,18,24,30,36,42]}
;(async()=>{
 const kit=actorKit(Object.fromEntries(await Promise.all(['kit','skin','hair','face'].map(async k=>[k,await loadImage(path+'atlas/'+k+'.png')]))),...['heads','kit'].map(x=>JSON.parse(fs.readFileSync(path+'atlas/'+x+'.json'))))
 const actors=['human','undead','elf','orc','goblin'].flatMap(x=>[x+'-m',x+'-f'])
 const n=Object.values(samples).flat().length,col=16,w=128,h=128
 const manifest={version:'0.9.7-rc.1',actors,rigs,clips,defaultLook,order:['S','SE','E','NE','N','NW','W','SW'],cell:[w,h],columns:col,framesPerDirection:n,animations:{}}
 fs.mkdirSync(path+'frames',{recursive:true})
 for(const [id,name] of actors.entries()){
  const a=createCanvas(w*col,h*Math.ceil(8*n/col)),c=a.getContext('2d')
  for(let d=0;d<8;d++){
   let i=d*n
   for(const [action,keys] of Object.entries(samples)){
    const size=action==='throw'?43:action==='strike'||action==='pick'?62:82,anchor=action==='throw'?76:106
    if(!id&&!d)manifest.animations[action]={first:i,keys,size,anchor:[64,anchor]}
    for(const frame of keys){
     const x=i%col*w,y=Math.floor(i/col)*h
     kit.paint(c,{...defaultLook,id},action,d,frame,x+64,y+anchor,size)
     i++
    }
   }
  }
  const pixels=c.getImageData(0,0,a.width,a.height).data
  let cuts=new Set()
  for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if(pixels[(y*a.width+x)*4+3]>35&&(!((x+1)%w)||!(x%w)||!(y%h)||!((y+1)%h)))cuts.add((y/h|0)*col+(x/w|0))
  if(cuts.size)console.log('edge',name,[...cuts])
  await sharp(a.toBuffer('image/png')).png({palette:true,colours:256,dither:0,effort:3}).toFile(path+'frames/'+name+'.png')
  console.log(name,n*8)
 }
 fs.writeFileSync(path+'manifest.json',JSON.stringify(manifest,null,2))
})()
