import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {species} from '../src/bestiary/catalog.js'
import {advanceMotion} from '../src/bestiary/motion.js'
import {hero} from '../src/volume/hero.js'
import {enemy} from '../src/volume/bestiary.js'
import {bossBody} from '../src/volume/boss.js'
import {track} from '../src/volume/scene.js'
import {shapes,rig,foot,hinge} from '../src/volume/mesh.js'
import {Guardian} from '../src/guardian.js'
import {sparring} from '../src/c09/game.js'

const meshes=shapes()
function capture(){
 const seen=[]
 return {shade(){},seen,write(key,color,m){
  assert.ok(meshes[key]&&Number.isInteger(color),key+':'+color)
  assert.ok(m.elements.every(Number.isFinite),key+' non-finite '+m.elements)
  seen.push([key,color,...m.elements])
 }}
}
test('Volume · all bestiary species articulate in eight directions, windup and contact',()=>{
 for(const spec of Object.values(species)){
  const w={id:1,type:spec.id,x:100,y:180,hp:1,wind:spec.wind||1,spec}
  for(let i=0;i<32;i++){
   w.phase=['chase','chase','windup','active'][i%4];w.age=.1
   w.angle=Math.floor(i/4)*Math.PI/4;w.x+=Math.cos(w.angle);w.y+=Math.sin(w.angle)
   advanceMotion(w,i/60)
   const b=capture(),before=JSON.stringify(w)
   enemy(b,w,track(w,w,i/60))
   assert.equal(JSON.stringify(w),before)
   assert.ok(b.seen.length>0,spec.id)
  }
 }
})
test('Volume · both body types per race, all jobs and combat classes',()=>{
 for(let model=0;model<22;model++)for(let style=0;style<8;style++){
  const p={dir:style,x:200,y:200},look={model,style},b=capture()
  hero(b,{p,health:{},time:0,attack:{dir:style,duration:.32,age:.14}},look,track(p,p,0))
  assert.ok(b.seen.length>25)
  for(const kind of ['mining','forge'])hero(b,{p,time:1},look,track(p,p,1),1,{kind,phase:.5})
 }
})
test('Volume · the two links reach the planted foot through a turn',()=>{
 const state={dt:1/60},r=rig(()=>{},0,0,0).root
 const a=foot(state,'left',r,7,0,0,10,5)
 const next=rig(()=>{},2,0,1,.08).root
 const b=foot(state,'left',next,7,0,.7,10,5)
 assert.ok(new Vector3(...a).distanceTo(new Vector3(...b).applyMatrix4(next))<1e-6)
 const knee=new Vector3(...hinge([7,20,0],b,[0,0,1],14))
 for(const end of [[7,20,0],b])assert.ok(Math.abs(knee.distanceTo(new Vector3(...end))-14)<1e-5)
})
test('Volume · four boss controllers and all six ranks produce finite limbs',()=>{
 for(const seeds of sparring)for(const seed of seeds){
  const g=new Guardian()
  g.configure({region:'prison',depth:1},seed,true)
  const b=capture()
  assert.equal(bossBody(b,g),true)
  assert.ok(b.seen.length>20)
 }
})
test('Volume · packed GLB contains skinned triangles and a time-varying bone clip',()=>{
 for(const name of ['BlueFly','Grub','Rogue','Weaver']){
  const path='migration/art/volume/'+name
  assert.ok(readFileSync(path+'.blend').length>30000)
  const buf=readFileSync(path+'.glb')
  assert.equal(buf.toString('ascii',0,4),'glTF');assert.equal(buf.readUInt32LE(8),buf.length)
  const d=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)))
  assert.ok(d.skins[0].joints.length>20&&d.animations[0].channels.length>10)
  assert.ok(d.meshes.every(m=>m.primitives[0].attributes.WEIGHTS_0!==undefined))
  assert.ok(d.animations[0].samplers.some(s=>d.accessors[s.input].count>=20))
 }
})

test('Volume · CPU renderer resolves depth independently of submission order and clears on resize',async()=>{
 const {createCanvas}=await import('@napi-rs/canvas')
 const {createRaster}=await import('../src/volume/raster.js')
 const original=globalThis.document
 globalThis.document={createElement:()=>Object.assign(createCanvas(1,1),{dataset:{}})}
 try{
  const b=createRaster(),o={x:0,y:0,scale:1},p={x:480,y:285}
  const top=rig(b.write,480,22,285).part,bottom=rig(b.write,480,0,285).part
  const near=()=>top('bead',0xff2211,0,0,0,15)
  const far=()=>bottom('bead',0x1144ee,0,0,0,22)
  const pixel=()=>b.draw(960,o,0,p,false).getContext('2d').getImageData(480,274,1,1).data
  near();far();const a=pixel()
  assert.ok(a[0]>a[2]&&a[3]===255)
  b.clear();far();near();assert.deepEqual(pixel(),a)
  b.clear();assert.equal(pixel()[3],0)
  assert.equal(b.draw(960,o,0,p,true).width,192)
  b.dispose()
 }finally{if(original)globalThis.document=original;else delete globalThis.document}
})
