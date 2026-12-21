import {actorKit,clips,defaultLook} from './actor.js'

// One instance per Phaser scene. Source PNGs may be shared across scenes.
// Register via preloadC09(this) in preload(), create C09Pool in create().
export function preloadC09(scene){
 for(const page of ['skin','hair','face','kit']){
  const name='c09-'+page
  if(!scene.textures.exists(name))scene.load.image(name,new URL(`../../art/c09/atlas/${page}.png`,import.meta.url).href)
 }
 for(const file of ['heads','kit']){
  const name='c09-'+file
  if(!scene.cache.json.exists(name))scene.load.json(name,new URL(`../../art/c09/atlas/${file}.json`,import.meta.url).href)
 }
}
export class C09Pool{
 constructor(scene,limit=64){
  this.scene=scene;this.limit=Math.max(1,Math.min(96,limit));this.tiles=new Map()
  const images=Object.fromEntries(['skin','hair','face','kit'].map(k=>[k,scene.textures.get('c09-'+k).getSourceImage()]))
  this.kit=actorKit(images,scene.cache.json.get('c09-heads'),scene.cache.json.get('c09-kit'))
  this.root='c09/'+scene.sys.settings.key+'/'
  scene.events.once('shutdown',()=>this.destroy())
 }
 // Allocate only on demand. Do not evict frames still displayed by sprites.
 display(sprite,options,action,dir,tick,height=64){
  const look={...defaultLook,...options},frame=((tick%clips[action][0])+clips[action][0])%clips[action][0]|0
  const key=this.root+[...Object.keys(defaultLook).map(k=>look[k]),action,dir,frame].join('-')
  const size=action==='throw'?72:112,anchor=action==='throw'?122:169
  let tile=this.tiles.get(key)
  if(!tile){
   const image=this.scene.textures.createCanvas(key,224,224)
   const points=this.kit.paint(image.getContext(),look,action,dir,frame,112,anchor,size)
   image.refresh();tile={points,users:new Set()}
  }
  this.tiles.delete(key);this.tiles.set(key,tile)
  sprite.setTexture(key).setOrigin(.5,anchor/224).setScale(height/size)
  tile.users.add(sprite)
  for(const [k,v] of this.tiles){
   if(this.tiles.size<=this.limit)break
   for(const sp of v.users)if(!sp.scene||sp.texture?.key!==k)v.users.delete(sp)
   if(!v.users.size){this.scene.textures.remove(k);this.tiles.delete(k)}
  }
  return tile.points
 }
 destroy(){
  for(const key of this.tiles.keys())this.scene.textures.remove(key)
  this.tiles.clear();this.kit.clear();this.scene=null
 }
}
