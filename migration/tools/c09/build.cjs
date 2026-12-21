"use strict";
const fs=require('node:fs'),sharp=require('sharp')
const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas')
const document={createElement:()=>createCanvas(1,1)}
const dir='migration/art/c09/',src='migration/src/c09/',tools='migration/tools/c09/',dest='migration/reports/c09/'
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(p,s)
const url=p=>'data:image/png;base64,'+fs.readFileSync(p,'base64')
const plain=p=>read(p).replace(/^import .*$/gm,'').replace(/^export /gm,'')
;(async()=>{
 fs.mkdirSync(dir+'parts',{recursive:true});fs.mkdirSync(dest,{recursive:true})
 const {frames,url:kit}=eval(plain(tools+'paint.js')+';wardrobe()')
 await sharp(Buffer.from(kit.split(',')[1],'base64')).extract({left:0,top:0,width:2048,height:Math.max(...Object.values(frames).map(f=>f[1]+f[3]))}).png({palette:true,dither:0}).toFile(dir+'atlas/kit.png')
 write(dir+'atlas/kit.json',JSON.stringify(frames))
 for(const [name,[left,top,width,height]] of Object.entries(frames)){
  if(name==='arm2')continue
  await sharp(Buffer.from(kit.split(',')[1],'base64')).extract({left,top,width,height}).png().toFile(dir+'parts/'+name+'.png')
 }
 const heads=read(dir+'atlas/heads.json')
 const urls=Object.fromEntries(['hair','skin','face','kit'].map(k=>[k,url(dir+'atlas/'+k+'.png')]))
 const runtime=plain(src+'actor.js')+'\nconst heads='+heads+',parts='+JSON.stringify(frames)+';\n'+
 'async function load(urls){const images={};await Promise.all(Object.entries(urls).map(async ([k,u])=>{const im=new Image();im.src=u;await im.decode();images[k]=im}));return images}\n'

 const actorKit=eval(plain(src+"actor.js")+";actorKit"),defaultLook=eval(plain(src+"actor.js")+";defaultLook")
 const sheet=await (async urls=>{
 const kit=actorKit(Object.fromEntries(await Promise.all(Object.entries(urls).map(async ([k,v])=>[k,await loadImage(v)]))),JSON.parse(heads),frames)
 let a=document.createElement('canvas');a.width=1500;a.height=1800;let c=a.getContext('2d')
 for(let i=0;i<10;i++)for(let d=0;d<5;d++)kit.paint(c,{...defaultLook,id:i},'idle',d,0,150+300*d,175+i*180,164)
 return a.toDataURL()
 })(urls)
 write(dest+'roster.png',Buffer.from(sheet.split(',')[1],'base64'))
 if(!fs.existsSync(src+'index.html'))return
 const bosses=['spore','keeper'].map(k=>'const '+k+'View=(()=>{const ATTACKS={};\n'+(k==='spore'?plain('migration/src/spore-motion.js'):'')+'\n'+plain('migration/src/'+k+'-paint.js')+'\nreturn paint'+k[0].toUpperCase()+k.slice(1)+'})()').join('\n')
 urls.spore=url('migration/art/092/arena/spore.png')
 urls.keeper=url('migration/art/093/keeper/keeper.png')
 const html=read(src+'index.html').replace('/*CODE*/',()=>runtime+bosses+'\nconst urls='+JSON.stringify(urls)+';\n'+read(src+'studio.js'))
 write(dest+'Paperdoll-0.9.7-rc.1.html',html)

})()
