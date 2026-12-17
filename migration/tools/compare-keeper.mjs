import {createCanvas,loadImage} from '@napi-rs/canvas'
import {Guardian} from '../../migration/src/guardian.js'
import {KeeperMotion} from '../../migration/src/keeper-motion.js'
import {paintDungeonLarge} from '../../migration/src/dungeon-large-art.js'
import fs from 'node:fs'
const canvas=createCanvas(980,460),c=canvas.getContext('2d')
const b=new Guardian(),images={mycelium:await loadImage('migration/art/campaign/props.png'),keeperParts:await loadImage('migration/art/093/keeper/keeper.png')}
const floor=await loadImage('migration/art/dungeon-003/biome/floor.png')
b.configure({region:'prison',depth:1},109)
Object.assign(b.s,{state:'windup',ticks:7,attack:'sweep',aim:Math.PI,x:480,y:310});b.age=77
const m=KeeperMotion.seek(b,41,false)
for(const i of [0,1]){
 c.save();c.beginPath();c.rect(i*490,0,490,460);c.clip();c.translate(i*490-180,-50)
 paintDungeonLarge(c,(c,i,x,y,z)=>c.drawImage(images.mycelium,i%4*64,Math.floor(i/4)*64,64,64,x-z/2,y-z/2,z,z),floor,{width:960,height:540,type:'fight',region:'prison',depth:1,seed:77,segments:[0,1,2,3].map(side=>({side,ox:0,oy:0,state:'wall',boss:false}))})
 b.route=i?{region:'prison',depth:1}:undefined;b.keeper=i?m:null;b.art(c,images,'ground')
 b.keeper=m;b.art(c,images,'body')
 c.restore()
}
fs.writeFileSync('migration/reports/keeper/cues.png',canvas.toBuffer('image/png'))
