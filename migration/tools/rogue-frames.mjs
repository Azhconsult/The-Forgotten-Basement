// Fixed-step reference clips, independent of the wardrobe. The runtime
// composes the individual sprites so a new item needs no new full-body strip.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
import {Motion} from '../src/rogue/motion.js'
import {drawRogue} from '../src/rogue/paint.js'
const root='migration/art/096/rogue/',img=await loadImage(root+'rogue.png')
const w=120,h=134,pivot=[60,114],cols=12
const clips=[],directions='S SW W NW N NE E SE'.split(' ')
const cv=createCanvas(w*cols,36*h),c=cv.getContext('2d')
for(const action of ['walk','throw','gather','sit','eat','glide','rise','land']){
 const ticks={walk:23,throw:14,gather:40,sit:24,eat:108,glide:68,rise:23,land:23}[action]
 for(const [dir,view] of directions.entries()){
  if(dir&&['sit','eat','rise','land'].includes(action))break
  const row=clips.length
  clips.push({action,view,row,ticks,loop:action==='walk'||action==='glide'})
  for(let i=0;i<cols;i++){
   const m=new Motion(),u=i/(['walk','glide'].includes(action)?cols:cols-1),age=u*ticks/60
   m.clock=u*ticks;m.heading=dir;m.phase=u;m.walk=+['walk','glide'].includes(action)
   const attack=action==='throw'?{dir,age,release:.069,duration:.23,released:age>=.069,spec:{shape:'knife'}}:null
   const smooth=u*u*(3-2*u)
   const act={
    air:action==='glide'?1:action==='rise'?smooth:action==='land'?1-smooth:0,
    seat:action==='sit'?u*u*(3-2*u):+(action==='eat'),
    reach:action==='gather'?Math.sin(Math.PI*u)**2:0,
    meal:action==='eat'?Math.min(1,u*5,(1-u)*4)*(.9+.1*Math.sin(m.clock*.25)):0,
    food:action==='eat'&&u<.76
   }
   drawRogue(c,img,m,{x:i*w+pivot[0],y:row*h+pivot[1],dir},attack,{},act)
  }
 }
}
writeFileSync(root+'motion.png',cv.toBuffer('image/png'))
writeFileSync(root+'motion.json',JSON.stringify({id:'C08',sheet:'motion.png',cell:[w,h],pivot,cols,tickRate:60,clips},null,2)+'\n')
