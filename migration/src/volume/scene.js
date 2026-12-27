import {createRaster} from './raster.js'
import {bossBody} from './boss.js'
import {createBatch} from './batch.js'
import {hero} from './hero.js'
import {enemy} from './bestiary.js'
import {scenery,solid,treasure} from './world.js'
const tracks=new WeakMap()
export function track(key,p,time){
 let s=tracks.get(key)
 const d=s?Math.hypot(s.x-p.x,s.y-p.y):0
 if(!s||d>48||time<s.clock){
  s={distance:0,clock:time,x:p.x,y:p.y,speed:0}
  tracks.set(key,s)
 }
 s.dt=Math.min(.1,time-s.clock)
 if(s.dt>0){
  s.distance+=d;s.speed+=(Math.min(1,d/s.dt/80)-s.speed)*Math.min(1,s.dt*16)
  s.x=p.x;s.y=p.y;s.clock=time
 }
 return s
}
export class Volume{
 batch
 boss=false
 constructor(canvas){this.canvas=canvas}
 get active(){
  if(globalThis.document?.getElementById('volume')?.checked===false)return false
  const mode=globalThis.document?.getElementById('volumeMode')?.value||'auto'
  if(mode!==this.mode){
   this.dispose();this.mode=mode;this.batch=null
   if(mode!=='cpu'){
    try{this.batch=createBatch(mode==='auto')}catch(e){console.warn(e)}
   }
   this.batch??=createRaster()
   this.canvas.dataset.backend=this.batch.software?'cpu':'webgl'
  }
  return this.batch.software||!this.batch.canvas.getContext('webgl2').isContextLost()
 }
 dispose(){this.batch?.dispose()}
 /** @param {{kind:string, phase:number}|null} [work] @param {object} [boss] @param {object[]} [items] */
 draw(s,o,look,g,blocks,traps,zoom,work=null,boss=undefined,items=[]){
  if(!this.active)return
  const b=this.batch
  b.clear()
  const {p,time}=s
  this.boss=!!(g?.type==='boss'&&bossBody(b,boss))
  if(g){
   treasure(b,items,time)
   scenery(b,blocks,g,time,s,traps)
   for(const w of s.actors)if(w.spec?.cen)enemy(b,w,track(w,w,time))
  }
  if(!s.health.dead&&!g?.fallTicks)hero(b,s,look,track(g?p:look,p,time),zoom,work)
  const cv=b.draw(this.canvas.width,o,time,p,!g)
  this.canvas.dataset.volume=cv.dataset.calls+' / '+cv.dataset.triangles
  return cv
 }
}
export {solid}
