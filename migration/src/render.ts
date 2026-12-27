import {Volume,solid} from './volume/scene.js'
import Phaser from 'phaser'
import type {Combat,DungeonGeometry} from './core'
import {framing} from './view.ts'
import type {DoorState} from './run'
type C=CanvasRenderingContext2D
type Render=Phaser.Renderer.Canvas.CanvasRenderer
type Camera=Phaser.Cameras.Scene2D.Camera
type Source=HTMLCanvasElement|HTMLImageElement
export interface View extends Combat {
 volumePose?():object
 setDoll(fn?:import('./town-art').TownArt['combatTroll']):void
 gallery(c:C,species:string,mode:string,time:number,seek:number|null):{caption:string,elapsed:number,cycle:number}
 hubHero(c:C,x:number,y:number,dir:number,frame:number,moving:boolean):void
 terrain(c:C,doors?:readonly DoorState[],space?:DungeonGeometry):void
 floorHazards(c:C,traps:import('./traps').FloorTraps):void
 groundEffects(c:C):void
 actors(c:C,front:boolean):void
 hero(c:C,skipBody?:boolean):void
 effects(c:C):void
 hud(c:C):void
}
// Vector passes share the Phaser camera. Sprite calls are separate display-list
// objects and never rasterized into a viewport-sized intermediate texture.
class Ink extends Phaser.GameObjects.Graphics{
 ops:((c:C)=>void)[]=[]
 constructor(scene:Phaser.Scene){super(scene)}
 renderCanvas(renderer:Render,_src:this,camera:Camera){
  const c=renderer.currentContext
  c.save()
  const matrix=(camera as Camera & {matrix: Phaser.GameObjects.Components.TransformMatrix}).matrix
  matrix.setToContext(c)
  c.translate(-camera.scrollX,-camera.scrollY)
  for(const op of this.ops)op(c)
  c.restore()
 }
}
class Sheet extends Phaser.GameObjects.Sprite{
 terrain=false
 filter='none'
 renderCanvas(r:Render,src:this,camera:Camera){
  const c=r.currentContext
  c.save(); c.filter=this.filter
  // The static tile layer was prefiltered at the target scale when cached.
  if(this.terrain&&c.imageSmoothingQuality!=='high')c.imageSmoothingQuality='low'
  camera.addToRenderList(src)
  r.batchSprite(src,src.frame,camera)
  c.restore()
 }
}
type Style=Record<string,unknown>
type Pen={matrix:DOMMatrix,style:Style}
export class Display{
 readonly volume:Volume
 loot:()=>object[]=()=>[]
 guardian:()=>object|undefined=()=>undefined
 look:()=>object=()=>({})
 private names=new WeakMap<Source,string>()
 private sprites:Sheet[]=[]
 private paths:Ink[]=[]
 private dynamic=0
 private si=0
 private pi=0
 private z=0
 private ink?:Ink
 private pen:Pen={matrix:new DOMMatrix(),style:{}}
 private stack:Pen[]=[]
 readonly commands:C
 constructor(private scene:Phaser.Scene,images:Record<string,HTMLImageElement>,private casemates?:import("./casemates/art").CasematesArt){
  this.volume=new Volume(scene.game.canvas)
  scene.events.once('shutdown',()=>this.volume.dispose())
  for(const [name,img] of Object.entries(images))this.names.set(img,name)
  if(casemates)casemates.release=cv=>{
   const name=this.names.get(cv)
   if(name){this.scene.textures.remove(name);this.names.delete(cv)}
  }
  const gradients=document.createElement('canvas').getContext('2d')!
  const special:Record<string,unknown>={
   drawImage:this.sprite.bind(this),
   save:()=>{this.stack.push(this.pen);this.pen={matrix:DOMMatrix.fromMatrix(this.pen.matrix),style:{...this.pen.style}}},
   restore:()=>{this.pen=this.stack.pop()!;this.ink=undefined},
   translate:(x:number,y:number)=>this.pen.matrix.translateSelf(x,y),
   rotate:(angle:number)=>this.pen.matrix.rotateSelf(angle*180/Math.PI),
   scale:(x:number,y:number)=>this.pen.matrix.scaleSelf(x,y),
   createRadialGradient:gradients.createRadialGradient.bind(gradients),
   createLinearGradient:gradients.createLinearGradient.bind(gradients)
  }
  this.commands=new Proxy({} as C,{
   get:(_,k:string)=>special[k]??this.pen.style[k]??((...args:unknown[])=>this.vector(k,args)),
   set:(_,k:string,v)=>{this.pen.style[k]=v;return true}
  })
 }
 register(image:Source,id:string){this.names.set(image,id)}
 private vector(k:string,args:unknown[]){
  // Leave clip and dash in effect until this Ink pass ends on restore().
  // Beam and half-heart paths share a transform with the following fill.
  if(k==='clip'&&this.ink){this.ink.ops.push(c=>c.clip());return}

  if(!this.ink){
   const obj=this.paths[this.pi]??=this.scene.add.existing(new Ink(this.scene))
   this.pi++;obj.ops.length=0;obj.setVisible(true).setDepth(this.z++)
   this.ink=obj
  }
  const {matrix:m,style}=this.pen
  const transform=[m.a,m.b,m.c,m.d,m.e,m.f] as const,props={...style}
  if(k==='setLineDash'){this.ink.ops.push(c=>c.setLineDash(args[0] as number[]));return}
  this.ink.ops.push(c=>{
   c.save();c.transform(...transform);Object.assign(c,props)
   Reflect.apply(Reflect.get(c,k),c,args)
   c.restore()
  })
 }
 private sprite(image:Source,...args:number[]){
  if(image===this.volume.batch?.canvas){this.vector("drawImage",[image,...args]);return}
  this.ink=undefined
  let name=this.names.get(image)
  if(!name){
   if(!(image instanceof HTMLCanvasElement))throw Error('Unknown texture')
   name='rig'+this.dynamic++
   this.scene.textures.addCanvas(name,image)
   this.names.set(image,name)
  }
  const texture=this.scene.textures.get(name)
  const [u,v,w,h,x,y,dw,dh]=args.length===8?args:[0,0,image.width,image.height,...args,image.width,image.height]
  const id=[u,v,w,h].join(':')
  if(!texture.has(id))texture.add(id,0,u,v,w,h)
  const {matrix:m,style}=this.pen
  const s=this.sprites[this.si]??=this.scene.add.existing(new Sheet(this.scene,0,0,name))
  this.si++
  const scale=Math.hypot(m.a,m.b)
  s.terrain=!!this.casemates&&this.casemates.isTerrain(image as HTMLCanvasElement)
  s.filter=String(style.filter??'none')
  s.setVisible(true).setTexture(name,id).setOrigin(0)
   .setPosition(m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f)
   .setRotation(Math.atan2(m.b,m.a))
   .setScale(scale*dw/w,(m.a*m.d-m.b*m.c)/scale*dh/h)
   .setAlpha(Number(style.globalAlpha??1)).setDepth(this.z++)
 }
 present(v:View,preview?: (c:C)=>void,technical=true,doors?:readonly DoorState[],space?:DungeonGeometry,traps?:import('./traps').FloorTraps,debris?:import('./breakables').Debris){
  this.si=this.pi=this.z=0;this.ink=undefined
  this.pen={matrix:new DOMMatrix(),style:{}}
  const c=this.commands,{p,health}=v.snapshot(),z=v.settings.zoom/100
  if(this.casemates){this.casemates.volume=undefined;this.casemates.volumeBoss=false}
  if(preview)preview(c)
  else {
  if(space){const offset=framing(space,p);c.save();c.translate(-offset.x,-offset.y);c.scale(offset.scale,offset.scale)}
  const o=space&&framing(space,p)
  const cv=space?.theme&&o&&this.casemates?.ready?this.volume.draw({...v.snapshot(),pose:v.volumePose?.()},o,this.look(),space,debris?.blocks(space)??[],traps,z,null,this.guardian(),this.loot()):undefined
  if(this.casemates){this.casemates.volumeBoss=!!cv&&this.volume.boss;if(cv)this.casemates.volume=solid}
  v.terrain(c,doors,space);if(space&&debris&&!space.legacyFixture){
   if(space.theme&&this.casemates?.ready)this.casemates.debris(c,debris.blocks(space))
   else debris.draw(c,space)
  }
  if(traps)v.floorHazards(c,traps);v.actors(c,false)
  if(!cv&&!health.dead&&!space?.fallTicks){
   c.fillStyle='rgba(20,16,12,.48)';c.beginPath();c.ellipse(p.x,p.y-2,20*z,7*z,0,0,Math.PI*2);c.fill()
  }
  if(space?.fallTicks){
   const f=space.fallTicks/20
   c.save();c.translate(p.x,p.y+(1-f)*12);c.scale(f,f);c.translate(-p.x,-p.y);c.globalAlpha=f
   v.hero(c);c.restore()
  }else v.hero(c,!!cv&&!health.dead)
  if(cv&&o)c.drawImage(cv,0,0,cv.width,cv.height,o.x/o.scale,o.y/o.scale,960/o.scale,540/o.scale)
  v.actors(c,true);v.effects(c);if(space)c.restore();v.hud(c)
  if(technical){c.fillStyle='#ded0b5';c.font='12px system-ui';c.fillText('C07 · V5.11.1 / S01',690,69)}
  }
  if(this.stack.length)throw Error('Unbalanced art state')
  for(let i=this.si;i<this.sprites.length;i++)this.sprites[i].setVisible(false)
  for(let i=this.pi;i<this.paths.length;i++)this.paths[i].setVisible(false)
 }
}
