import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {readFileSync} from 'node:fs'
import {clips,defaultLook} from '../src/c09/actor.js'
import {kit} from '../tools/c10/review.mjs'
import {count} from '../src/c10/roster.js'
import manifest from '../art/c10/manifest.json' with {type:'json'}
import atlas from '../art/c10/atlas/kin.json' with {type:'json'}
test('C10 · every race, sex, direction and gesture has a torso, two hands and correct contacts',()=>{
 const c=createCanvas(160,160).getContext('2d')
 let poses=0
 for(let id=10;id<count;id++)for(let d=0;d<8;d++)for(const [action,[n]] of Object.entries(clips)){
  for(const frame of [0,Math.floor(n*.49),n-1]){
   c.clearRect(0,0,160,160)
   const result=kit.paint(c,{...defaultLook,id,dye:d%4,coat:frame?d%4:0,helmet:frame>0,shield:d%2===0},action,d,frame,80,108,52)
   const current=action==='shift'&&frame>=12&&frame<36?10+(id-8)%12:id
   assert.equal(result.contacts.length,current>=20?0:2)
   assert.equal(result.hands.length,2)
   assert.ok([...result.hands,...result.contacts].flat().every(Number.isFinite))
   const center=c.getImageData(68,66,24,34).data
   assert.ok(center.some((n,i)=>i%4===3&&n>127),[id,d,action,frame].join('/'))
   poses++
  }
 }
 assert.equal(poses,2880)
})
test('C10 · all packed keyframes are nonempty with padding, no clipped feet or horns',async()=>{
 assert.equal(Object.keys(atlas).length,112)
 assert.equal(manifest.actors.length,12)
 const {columns,framesPerDirection,actors}=manifest
 let count=0
 for(const name of actors){
  const img=await loadImage(readFileSync('migration/art/c10/frames/'+name+'.png'))
  const c=createCanvas(img.width,img.height).getContext('2d')
  c.drawImage(img,0,0)
  const data=c.getImageData(0,0,img.width,img.height).data
  for(let i=0;i<framesPerDirection*8;i++){
   const off=i%columns*128+Math.floor(i/columns)*img.width*128
   let solid=0
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    if(data[(off+y*img.width+x)*4+3]<46)continue
    if(!x||!y||x===127||y===127)assert.fail(name+' edge '+i)
    solid++
   }
   assert.ok(solid>260,name+' missing '+i)
   count++
  }
 }
 assert.equal(count,7488)
})
