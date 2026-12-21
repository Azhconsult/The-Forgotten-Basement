import {kit} from './review.mjs'
import {createCanvas} from '@napi-rs/canvas'
import {clips,defaultLook} from '../../src/c09/actor.js'
import {builds} from '../../src/c10/kin.js'
import fs from 'node:fs'
import sharp from 'sharp'
const root='migration/art/c10/'
const actors=['tauren','troll','demon','stag','shark','aether'].flatMap(x=>[x+'-m',x+'-f'])
const motion={idle:[0,12,24,36],walk:[0,3,6,9,12,15,18,21],run:[0,3,6,9,12,15],strike:[0,4,7,10,12,15,18,21],throw:[0,5,9,13,15,18,22,26],pick:[0,6,9,12,15,18,22,26],take:[0,6,12,17,20,24,28,32],drink:[0,6,12,18,24,30,36,39],fly:[0,3,5,9,12,15,18,21,23,27,30,33],shift:[0,6,12,18,24,30,36,42]}
const framesPerDirection=Object.values(motion).flat().length
const manifest={version:'0.9.8-rc.1',baseId:10,actors,builds,clips,framesPerDirection,order:['S','SE','E','NE','N','NW','W','SW'],cell:[128,128],columns:24,animations:{},atlas:'atlas/kin.png',regions:'atlas/kin.json',shared:'../c09/atlas/kit.png'}
fs.mkdirSync(root+'frames',{recursive:true})
for(const [i,name] of actors.entries()){
 const a=createCanvas(24*128,Math.ceil(framesPerDirection*8/24)*128),c=a.getContext('2d')
 c.imageSmoothingQuality='high'
 let n=0
 for(let dir=0;dir<8;dir++)for(const [action,keys] of Object.entries(motion)){
  const [size,foot]=({throw:[39,78],strike:[56,101],pick:[56,101],fly:[70,107],take:[71,103]})[action]||[79,107]
  if(!dir)manifest.animations[action]={first:n,keys,size,anchor:[64,foot]}
  for(const frame of keys){
   kit.paint(c,{...defaultLook,id:i+10},action,dir,frame,n%24*128+64,Math.floor(n/24)*128+foot,size)
   n++
  }
 }
 const data=c.getImageData(0,0,a.width,a.height).data,cuts=new Set()
 for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if(data[(y*a.width+x)*4+3]>35&&((x%128===0||x%128===127)||(y%128===0||y%128===127)))cuts.add((Math.floor(y/128)*24+Math.floor(x/128))%framesPerDirection)
 if(cuts.size){console.log(name,'edge',Array.from(cuts));process.exitCode=1}
 await sharp(a.toBuffer('image/png')).png({palette:true,colours:256,dither:0,effort:3}).toFile(root+'frames/'+name+'.png')
 console.log(name,n)
}
fs.writeFileSync(root+'manifest.json',JSON.stringify(manifest,null,2))
