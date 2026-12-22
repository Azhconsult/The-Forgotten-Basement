// Repack material from the RC3 chasm + the original campaign chest frames.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const root='migration/art/casemates/rim/'
mkdirSync(root+'frames',{recursive:true})
const rock=await loadImage('migration/art/casemates/thresholds/frames/chasm.png')
const chest=await loadImage('migration/art/campaign/treasury-source.png')
const sheet=createCanvas(768,320),out=sheet.getContext('2d'),frames={}
function pack(id,cv,x,y){
 const w=cv.width,h=cv.height
 frames[id]={rect:[x,y,w,h],page:6}
 out.drawImage(cv,x,y)
 writeFileSync(root+'frames/'+id+'.png',cv.toBuffer('image/png'))
}
const cuts=[[178,11,68,31],[16,106,52,29],[251,193,51,21],[114,240,23,17]]
for(const [i,cut] of cuts.entries()){
 const cv=createCanvas(96,44),c=cv.getContext('2d')
 c.beginPath()
 const points=[[2,10+i],[10+i,3],[56,1+i],[85,3],[93,8],[95,28+i],[87,39],[53-i*5,42],[10,41],[1,31]]
 points.forEach(([x,y])=>c.lineTo(x,y))
 c.closePath();c.save();c.clip()
 c.fillStyle='#775347';c.fillRect(0,0,96,44);c.drawImage(rock,...cut,0,0,96,44)
 const glaze=c.createLinearGradient(0,2,0,42)
 for(const [t,col] of [[0,'#29151e99'],[.2,'#43212026'],[.76,'#3922304f'],[.82,'#eeb384ab'],[1,'#48262b']])glaze.addColorStop(t,col)
 c.fillStyle=glaze;c.fillRect(0,0,96,44)
 c.restore();c.lineWidth=4;c.strokeStyle='#321e24';c.stroke()
 pack('lip'+i,cv,4+100*i,4)
 const wall=createCanvas(96,108),a=wall.getContext('2d')
 a.drawImage(rock,172+5*i,54,51,77,0,0,96,108)
 const shade=a.createLinearGradient(0,0,0,102)
 shade.addColorStop(0,'#110912ad');shade.addColorStop(.24,'#421d2c22');shade.addColorStop(1,'#170e14')
 a.fillStyle=shade;a.fillRect(0,0,96,108)
 a.strokeStyle='#150c1380';a.lineWidth=6;a.beginPath();a.moveTo(2,0);a.lineTo(i*4,78);a.stroke()
 pack('cliff'+i,wall,4+i*100,54)
}
for(const [i,{source:[x,y,w,h]}] of JSON.parse(readFileSync('migration/art/campaign/treasury.json')).frames.slice(0,4).entries()){
 const cv=createCanvas(172,144),c=cv.getContext('2d'),s=Math.min(164/w,138/h)
 c.imageSmoothingQuality='high';c.drawImage(chest,x-3,y-3,w+6,h+6,86-(w+6)*s/2,142-(h+6)*s,(w+6)*s,(h+6)*s)
 pack('vault'+i,cv,4+i*180,172)
}
writeFileSync(root+'atlas.png',sheet.toBuffer('image/png'))
writeFileSync(root+'frames.json',JSON.stringify(frames,null,2)+'\n')
