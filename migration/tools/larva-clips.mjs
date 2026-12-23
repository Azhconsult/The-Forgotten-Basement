// Diagnostic export of runtime poses at native scale. Do not load these
// straight runs over the live rig: curved paths have their own joint history.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFileSync,mkdirSync,utimesSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {species} from '../src/bestiary/catalog.js'
import {rigs,drawCrawl} from '../src/bestiary/crawl.js'
import {advanceMotion} from '../src/bestiary/motion.js'
const dir='migration/art/bestiary/game/',dest='migration/.generated/cen09-motion'
mkdirSync(dest,{recursive:true})
const img=await loadImage(dir+'larva.png')
const frames=[],directions=['S','SE','E','NE','N','NW','W','SW']
const clips={ground_anchor:[64,114],size:[128,180],directions,source:'larva.png',clips:[]}
for(const [type,rig] of Object.entries(rigs)){
 const spec=species[type]
 for(const [i,dir] of directions.entries()){
  const w={id:1,spec,type,angle:Math.PI*(.5-i*.25),hp:1,phase:'chase',age:0,x:0,y:0,wind:spec.wind}
  const step=rig.stride/24
  const clip={type,dir,move_ms:1000*rig.stride/spec.speed/8,windup_ms:1000*w.wind/4,release:12,active_ms:1000*spec.active/4,settle_ms:70,frames:[]}
  clips.clips.push(clip)
  let tick=0
  function walk(){
   w.x+=step*Math.cos(w.angle);w.y+=step*Math.sin(w.angle)
   advanceMotion(w,++tick/60)
  }
  for(let n=0;n<90;n++)walk()
  for(let n=0;n<20;n++){
   const state=n<8?'move':n<12?'windup':n<16?'active':'recovery'
   if(n<8){for(let j=0;j<3;j++)walk()}
   else{
    w.phase=state;w.age=(n%4)*(state==='windup'?w.wind:state==='active'?spec.active:.28)/4
    advanceMotion(w,++tick/60)
   }
   const ctx=createCanvas(...clips.size).getContext('2d')
   ctx.translate(64-w.x,114-w.y)
   const hidden=state==='active'&&spec.skill==='dig'
   if(!hidden)drawCrawl(ctx,w,img,false)
   const filename=type+'-'+dir+'-'+String(n).padStart(2,'0')+'.png'
   if(!hidden){
    const pixels=ctx.getImageData(0,0,...clips.size).data
    if(!pixels.some((v,j)=>j%4===3&&v>190))throw Error('empty '+filename)
    for(let p=0;p<128*180;p++)if((p<128||p>=179*128||p%128===0||p%128===127)&&pixels[p*4+3])throw Error('clip '+filename)
    writeFileSync(dest+'/'+filename,ctx.canvas.toBuffer('image/png'))
    utimesSync(dest+'/'+filename,0,0)
    frames.push(filename)
   }
   clip.frames.push(hidden?null:filename)
  }
 }
}
writeFileSync(dir+'larva-clips.json',JSON.stringify(clips)+'\n')
const zip=resolve(dir+'larva-clips.zip')
execFileSync('zip',['-q','-X','-FS',zip,...frames],{cwd:dest})
console.log(frames.length,'transparent frames')
