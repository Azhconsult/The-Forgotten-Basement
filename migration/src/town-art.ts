import {LookCache,spec} from '../.generated/doll.js'
import relics from '../../fantasy/data/relics.json' with {type:'json'}
import clip from '../art/ANIM-002/manifest.json'
import rig from '../art/guild/rig.json'
import type {State,Trade} from './guild'
import type {Display} from './render'
import {places,type Place} from './town'
import type {HubWorld} from './hub-world'
type C=CanvasRenderingContext2D
export const artURLs={
 station:new URL('../art/workshop/atlas.png?no-inline',import.meta.url).href,
 atlas:new URL('../../experiments/paperdoll-003/gear.png?no-inline',import.meta.url).href,
 cuts:new URL('../../experiments/paperdoll-004/cuts.png?no-inline',import.meta.url).href,
 ha:new URL('../../experiments/paperdoll-003/human-arms.png?no-inline',import.meta.url).href,
 ta:new URL('../../experiments/paperdoll-003/troll-arms.png?no-inline',import.meta.url).href,
 hb:new URL('../../experiments/paperdoll-002/human/base.png?no-inline',import.meta.url).href,
 tb:new URL('../../experiments/paperdoll-002/troll/base.png?no-inline',import.meta.url).href,
 hc:new URL('../../experiments/paperdoll-002/human/cloth.png?no-inline',import.meta.url).href,
 tc:new URL('../../experiments/paperdoll-002/troll/cloth.png?no-inline',import.meta.url).href
}
const npcs:Record<string,string[]>={courier:['troll','ranger'],keeper:['human','sage'],mining:['troll','guard'],smithing:['human','ranger'],vendor:['troll','sage']}
const cycle=clip.frame_ms.reduce((a,b)=>a+b,0)
export const duration=(k:Trade)=>cycle*rig.cycles[k]
export function phase(ms:number,times:number[]){
 let t=ms%times.reduce((a,b)=>a+b,0)
 for(let i=0;i<times.length;i++){if(t<times[i])return i;t-=times[i]}
 return 0
}
export class TownArt{
 player?: (c:C,s:State,w:HubWorld|undefined,job:Trade|undefined,progress:number)=>void
 private cache
 private assets
 constructor(private images:Record<string,HTMLImageElement>,textures:Phaser.Textures.TextureManager,private display:Display){
  const i=images
  this.assets={human:{base:i.hb,cloth:i.hc,arms:i.ha},troll:{base:i.tb,cloth:i.tc,arms:i.ta},shared:i}
  this.cache=new LookCache(textures)
 }
 private badges=new Map<string,string>()
 badge(id:string){
  if(!this.badges.has(id)){
   const canvas=document.createElement('canvas'),i=relics.cells.indexOf(id)
   canvas.width=canvas.height=48
   const c=canvas.getContext('2d')!
   if(i>=0)c.drawImage(this.images.relics,i%4*64,Math.floor(i/4)*64,64,64,0,0,48,48)
   else{
    const gear=this.images[relics.gear[id as keyof typeof relics.gear]+'_icon']
    if(gear)c.drawImage(gear,0,0,48,48)
   }
   this.badges.set(id,canvas.toDataURL())
  }
  return this.badges.get(id)!
 }
 private page(fit:string,look:string,d:number){
  const id=this.cache.get(fit,look,this.assets,d)
  const img=this.cache.textures.get(id).getSourceImage() as HTMLCanvasElement
  this.display.register(img,id)
  this.cache.release(id)
  return img
 }
 // Combat uses dungeon slots only. Direction order is reversed between the two atlases.
 combatTroll=(c:C,p:{x:number,y:number,dir:number,moving:boolean},
  attack:{age:number,duration:number,dir:number,ux:number,uy:number,released:boolean,spec:{shape:string}}|null,
  hurt:{age:number,dead:boolean,hitDir:number[]},time:number,slots:Record<string,string|null>)=>{
  const dir=(8-(attack?.dir??p.dir))%8
  const k=attack?Math.min(1,attack.age/attack.duration):0
  const frame=hurt.dead?1:p.moving?phase(time*1000,spec.fits.troll.ms):attack?Math.round(k*3):1
  const coat=slots.torso?'guard':'linen'
  const page=this.page('troll',coat+':'+Number(!!slots.arms)+':0:'+(slots.torso?'auto':'base'),dir)
  const impact=Math.max(0,1-hurt.age/.32),fall=hurt.dead?Math.min(1,hurt.age/.56):0
  c.save();c.translate(Math.round(p.x),Math.round(p.y))
  if(fall){c.translate(0,-12*fall);c.rotate((hurt.hitDir[0]<0?-1:1)*fall*1.48);c.globalAlpha=1-.6*fall}
  if(impact>.5)c.filter='brightness(1.65)'
  const bob=attack?Math.round(4*Math.sin(k*2*Math.PI)):0
  c.drawImage(page,frame*112,0,112,112,-54,-100+bob,108,108)
  if(attack&&!hurt.dead){
   const [x,y]=rig.troll.grip[dir],reach=12*Math.sin(k*Math.PI)
   c.translate(x+attack.ux*reach,y+bob+attack.uy*reach)
   c.rotate(Math.atan2(attack.uy,attack.ux))
   c.fillStyle='#283123';c.fillRect(-6,-5,13,11);c.fillStyle='#92ad5b';c.fillRect(-4,-4,9,7)
   if(!attack.released){
    if(attack.spec.shape==='orb'){c.fillStyle='#69dcdb';c.fillRect(4,-6,12,12);c.fillStyle='#d9fff3';c.fillRect(6,-4,5,5)}
    else if(attack.spec.shape==='hammer'){c.fillStyle='#996039';c.fillRect(0,-2,15,4);c.fillStyle='#b9b3a5';c.fillRect(11,-8,8,16)}
    else c.drawImage(this.images.dagger,0,-5,23,10)
   }
  }
  c.restore()
 }
 portrait(id:string){
  const [fit,kit]=npcs[id]
  const c=document.createElement('canvas');c.width=c.height=64
  c.getContext('2d')!.drawImage(this.page(fit,kit+':1:1:auto',0),112+27,fit==='human'?17:6,58,58,0,0,64,64)
  return c.toDataURL()
 }
 stamp(c:C,i:number,x:number,y:number,w:number){
  c.drawImage(this.images.station,i%3*344,Math.floor(i/3)*344,344,344,x-w/2,y-w/2,w,w)
 }
 object(c:C,id:Place,s:State,goal:Place|null,job?:Trade){
  const {x,y,name}=places[id]
  c.save();c.fillStyle='#160d0866';c.beginPath();c.ellipse(x,y,21,6,0,0,Math.PI*2);c.fill()
  if(id==='ore')this.stamp(c,3,x,y-19,54)
  else if(id==='anvil'){this.stamp(c,0,x,y-16,48);if(job==='smithing')this.stamp(c,1,x,y-33,24)}
  else{
   const [fit,kit]=npcs[id]
   c.drawImage(this.page(fit,kit+':1:1:auto',0),112,0,112,112,x-38,y-71,76,76)
  }
  const mark=job&&(id==='ore'||id==='anvil')?'':id==='courier'&&s.quest==='available'?'!':id==='keeper'&&s.quest==='active'?'?':goal===id?'◆':''
  if(job&&id===(job==='smithing'?'anvil':'ore')){c.restore();return}
  const top=y-(id==='ore'||id==='anvil'?50:72)
  c.textAlign='center';c.lineWidth=3;c.strokeStyle='#190e08';c.fillStyle='#ffe59e';c.font='bold 12px Georgia'
  c.strokeText(name,x,top);c.fillText(name,x,top)
  if(mark){c.font='bold 28px Georgia';c.fillStyle=id==='keeper'&&!s.bag.ingot?'#bfb9ab':'#ffd735';c.strokeText(mark,x,top-16);c.fillText(mark,x,top-16)}
  c.restore()
 }
 hero(c:C,s:State,w?:HubWorld,job?:Trade,elapsed=0){
  if(this.player&&s.fit==='human'){
   this.player(c,s,w,job,elapsed%cycle/cycle)
   if(job&&w&&phase(elapsed,clip.frame_ms)===clip.event.phase){
    const p=places[job==='mining'?'ore':'anvil']
    this.stamp(c,job==='mining'?5:2,(p.x-w.pos.x)/.72,(p.y-w.pos.y-32)/.72,60)
   }
   return
  }
  const d=w?(8-w.dir)%8:0,fit=s.fit,r=rig[fit],large=fit==='troll',wear=s.wear
  const kit=wear.coat||'linen'
  const page=this.page(fit,[kit,+!!wear.armor,+!!wear.back,kit==='linen'?'base':s.cut!=='auto'?s.cut:kit==='order'?'ranger':'auto'].join(':'),d)
  const f=phase(elapsed,clip.frame_ms),n=job?rig.stride[f]:w?.moving?phase(w.elapsed*1000,spec.fits[fit].ms):1
  const face=d>4?-1:1,lift=job?rig.lift[f]:0
  c.save();c.scale(r.size,r.size)
  const tool=()=>{
   const [gx,gy]=r.grip[d],x=gx+face*(job&&f===3?5:0),y=gy-lift
   if(job){
    c.lineCap='round'
    for(const [color,width] of [['#281910',large?12:9],[large?'#647936':'#a26440',large?8:5]] as const){
     c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(face*(large?16:12),r.shoulder);c.lineTo(x-face*5,y+5);c.lineTo(x,y);c.stroke()
    }
   }
   c.save();c.translate(x,y);c.scale(face,1)
   c.rotate(((job?rig.swing[f]:-18)-31)*Math.PI/180)
   const size=large?53:46
   this.stamp(c,wear.tool==='hammer'?rig.tools.hammer:rig.tools.pickaxe,(.5-rig.gripOrigin[0])*size,(.5-rig.gripOrigin[1])*size,size)
   c.fillStyle='#563726';c.beginPath();c.arc(0,0,large?5:4,0,Math.PI*2);c.fill();c.restore()
  }
  if(wear.tool&&d===4)tool()
  c.drawImage(page,n*112,0,112,112,-56,-104-lift*.22,112,112)
  if(wear.weapon){c.save();c.translate(-face*(large?17:11),large?-28:-23);c.rotate(.4*face);c.fillStyle='#40200d';c.fillRect(-2,-4,5,16);c.fillStyle='#f6c66c';c.fillRect(-4,-2,9,2);c.restore()}
  if(wear.tool&&d!==4)tool()
  c.restore()
  if(job&&w&&f===clip.event.phase){
   const p=places[job==='mining'?'ore':'anvil']
   this.stamp(c,job==='mining'?5:2,(p.x-w.pos.x)/.72,(p.y-w.pos.y-32)/.72,60)
  }
 }
}
