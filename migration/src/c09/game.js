import {kindred} from '../c10/kin.js'
import kinMap from '../../art/c10/atlas/kin.json' with {type:'json'}
export {races} from '../c10/roster.js'
import {actorKit,defaultLook} from './actor.js'
import heads from '../../art/c09/atlas/heads.json' with {type:'json'}
import parts from '../../art/c09/atlas/kit.json' with {type:'json'}
import {Glide,elevation} from '../rogue/air.js'
import {Motion,release} from '../rogue/motion.js'
import {stamp,blade} from '../rogue/paint.js'
import {selectBoss} from '../boss-pool.js'

export const heroURLs={
 c10kin:new URL('../../art/c10/atlas/kin.png',import.meta.url).href,
 c09skin:new URL('../../art/c09/atlas/skin.png',import.meta.url).href,
 c09hair:new URL('../../art/c09/atlas/hair.png',import.meta.url).href,
 c09face:new URL('../../art/c09/atlas/face.png',import.meta.url).href,
 c09kit:new URL('../../art/c09/atlas/kit.png',import.meta.url).href,
 rogue096:new URL('../../art/096/rogue/rogue.png?no-inline',import.meta.url).href
}
export const direction=d=>(8-d)%8
export const sparring=[[109,25,22,18,280,9],[3,120,61,14,135,158],[106,367,227,205,437,35],[8,43,185,157,450,34]]
export function opponent(id,rank){
 const seed=sparring[id]?.[rank]
 if(!seed)throw Error('Unknown training fight')
 const boss=selectBoss(seed,'prison',1)
 if(boss.id!==id||boss.rank!==rank)throw Error('Training seed mismatch')
 return {seed,name:boss.name}
}
export function equipment(s,slots){
 const o={...defaultLook,id:s.model,dye:s.dye}
 if(slots){
  const has=k=>Object.values(slots).includes(k)
  return {...o,coat:has('vest')?2:0,metal:+(s.model<20&&has('boots')),arms:+has('bracers'),helmet:+has('hood'),crown:has('crown'),mask:has('mask'),lens:has('monocle')}
 }
 const w=s.wear
 const cut=s.cut==='auto'?w.coat:s.cut
 return {...o,coat:({order:2,guard:0,ranger:1,sage:3,base:0})[cut]??0,
   pads:!!w.armor,scarf:!!w.back,belt:!!w.weapon,
   weapon:w.tool==='pickaxe'?'pick':w.tool==='hammer'?'hammer':'none'}
}
// The game's Display converts drawImage into Phaser sprites. Recycle the same
// canvas sources so an outfit change cannot accumulate new Phaser textures.
export function gameHeroes(images,town,wardrobe,field){
 const kit=actorKit({skin:images.c09skin,hair:images.c09hair,face:images.c09face,kit:images.c09kit},heads,parts,kindred(images.c10kin,kinMap))
 const cache=new Map(),rigs=new WeakMap()
 let active=null
 function draw(c,o,action,dir,frame,x,y,size,options={}){
  const k=[JSON.stringify(o),action,dir,frame,options.walk,options.stride,options.gait,options.air,options.shape,options.grip?.join(','),options.released].join('/')
  let a=cache.get(k)
  if(a)cache.delete(k)
  else{
   if(cache.size>=64){const first=cache.keys().next().value;a=cache.get(first);cache.delete(first)}
   else{a=document.createElement('canvas');a.width=a.height=224}
   const g=a.getContext('2d')
   g.clearRect(0,0,224,224);g.imageSmoothingQuality='high'
   const live={...options,arms:o.arms,pads:o.pads,
    belt:(g,u,v,d)=>{if(o.belt&&d<3)blade(g,images.rogue096,0,u-39,v+4,1.14,74)},
    face:(g,d)=>{
     if(o.crown)stamp(g,images.rogue096,'crown',0,-126,98,63)
     if(d>2)return
     if(o.mask){
      g.fillStyle='#422f35';g.strokeStyle='#271915';g.lineWidth=5
      g.beginPath();g.ellipse(d*14,-15,d===2?22:39,16,0,0,Math.PI*2);g.fill();g.stroke()
     }
     if(o.lens){
      g.strokeStyle='#e7ae56';g.fillStyle='#6bd8ec55';g.lineWidth=4
      g.beginPath();g.arc([17,40,36][d],-39,15,0,Math.PI*2);g.fill();g.stroke()
     }
    },
    held:(g,u,v,dx,dy,t)=>{
     if(options.released)return
     const angle=Math.atan2(dy,dx)-Math.sin(t*2*Math.PI)*1.3
     g.save();g.translate(u,v);g.rotate(angle)
     if(options.shape==='hammer'){
      const [x,y,w,h,l,m]=parts.hammer
      g.rotate(Math.PI/2);g.drawImage(images.c09kit,x,y,w,h,l*.8,m*.8,w*.8,h*.8)
     }else if(options.shape==='orb'){
      g.beginPath();g.arc(30,0,19,0,Math.PI*2);g.fillStyle='#77dcea';g.fill()
      g.strokeStyle='#fff7bd';g.lineWidth=4;g.stroke()
     }else if(options.shape==='arrow')g.drawImage(images.arrow,0,-12,110,24)
     else blade(g,images.rogue096,0,34,0,0,100)
     g.restore()
    }}
   kit.paint(g,o,action,dir,frame,112,171,120,live)
  }
  cache.set(k,a)
  const scale=size/120
  c.drawImage(a,x-112*scale,y-171*scale,224*scale,224*scale)
 }
 wardrobe.player=(c,s,w,job,progress)=>{
  const o=equipment(s),dir=direction(w?.dir??0)
  const action=job?(job==='mining'?'pick':'strike'):w?.moving?'run':'idle'
  const f=job?Math.floor(progress*(action==='pick'?30:24)):w?.moving?Math.floor(w.phase*18):Math.floor((w?.elapsed??0)*20)%48
  draw(c,o,action,dir,f,0,0,w?86:90)
 }
 function bind(game,world){
  if(rigs.has(game))return rigs.get(game)
  const step=game.step.bind(game),act=game.action.bind(game)
  const r={glide:new Glide(),drink:0,motion:new Motion(),enabled:false}
  game.volumePose=()=>({air:r.glide.air,drink:r.drink,clock:r.motion.clock})
  game.action=(key,...args)=>{
   const hp=game.snapshot().health.hp
   const result=act(key,...args)
   if(r.enabled&&key==='drink'&&game.snapshot().health.hp>hp)r.drink=32
   return result
  }
  game.step=(...args)=>{
   const before=game.snapshot()
   if(r.vault&&args[1]?.plan?.architecture?.island!==r.vault){
    r.vault=null;r.glide.set(false);r.glide.ticks=0
   }
   r.glide.step(before.p,r.enabled,before.health.dead)
   const result=step(...args)
   if(r.enabled){
    const s=game.snapshot()
    r.motion.advance(s.p,s.attack)
    if(r.drink)r.drink--
    if(!s.attack?.released)r.anchor=null
    else if(!r.anchor&&s.lastRelease)r.anchor=[s.lastRelease.handX-s.p.x,s.lastRelease.handY-s.p.y]
   }
   return result
  }
  r.actor=(c,p,attack,hurt,time,slots)=>{
   const o=equipment(town.s,world?null:slots),m=r.motion,s=game.snapshot()
   const air=r.glide.air,z=game.settings.zoom/100,size=68*z
   const walking=p.moving&&!air&&!hurt.dead
   const dir=direction(attack?.dir??(m.aim?m.heading:p.dir))
   const pick=s.rogue.pick
   const live={air:!!air}
   let action='idle',frame=Math.floor(m.clock/3)%48
   if(!hurt.dead){
    if(walking){
     action='walk';frame=Math.floor(m.phase*24)
     live.gait=direction(p.dir);live.stride=frame/24
    }
    if(air){action='fly';frame=Math.floor(m.clock/2)%36}
    if(attack){
     const hit=attack.release||.069,end=attack.duration||.23
     const progress=attack.age<=hit?attack.age/hit*.5:.5+.5*(attack.age-hit)/Math.max(.001,end-hit)
     action='throw';frame=Math.max(0,Math.min(29,Math.round(progress*30)))
     live.walk=!!walking;live.released=attack.released;live.shape=attack.spec?.shape
     live.grip=(r.anchor||release[attack.dir]).map(v=>Math.round(v*340/size))
    }else if(pick?.gesture){
     action='take';frame=Math.min(35,Math.floor(pick.age/.38*36))
    }else if(r.drink){
     action='drink';frame=Math.floor((32-r.drink)*42/32)
    }
   }
   c.save();c.translate(p.x,p.y-elevation(air,m.clock))
   if(hurt.dead){
    const fall=Math.min(1,s.death.elapsed/.56)
    c.translate(0,-9*fall);c.rotate((hurt.hitDir?.[0]<0?-1:1)*fall*1.48);c.globalAlpha=1-.6*fall
   }else if(hurt.age<.14)c.filter='brightness(1.6)'
   draw(c,o,action,dir,frame,0,0,size,live);c.restore()
  }
  rigs.set(game,r);return r
 }
 function attach(game,world,fallback){
  const r=bind(game,world)
  r.enabled=town.s.fit==='human';r.glide=new Glide();r.motion=new Motion();r.anchor=null;r.drink=0
  if(!world)active=r
  return r.enabled?r.actor:fallback
 }
 return {
  tick(){},
  forest(fallback){return attach(field,true,fallback)},
  dungeon(game,fallback){return attach(game,false,fallback)},
  laboratory(game){game.setDoll(attach(game,false,town.s.fit==='troll'?wardrobe.combatTroll:undefined))},
  flight(vault){if(active?.enabled){active.vault=vault;active.glide.set(!active.glide.requested)}},
  preview(c,id,dye,x,y,size,action='idle',dir=0,frame=0,look={}){
   const o={...defaultLook,...look,id,dye}
   if(action==='throw'||action==='take'||action==='fly'){
    kit.paint(c,o,action,dir,frame,x,y,action==='throw'?size*.72:size)
   }else draw(c,o,action,dir,frame,x,y,size)
  },
  clear(){cache.clear();kit.clear()},get cacheSize(){return cache.size}
 }
}
