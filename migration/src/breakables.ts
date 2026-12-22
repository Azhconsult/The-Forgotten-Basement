import {stream,type Drops} from './drops.ts'
import {inBlast} from './bombs.ts'
import {buildObstacles} from './dungeon-obstacles.js'
import type {DungeonGeometry} from './core'
type Point={x:number,y:number}
export type Block=Point&{art?:string,remains?:string,id:string,kind:string,hp:number,radius:number,damageMask:string,state:string,dropSeed:number,age?:number}
export class Debris{
 rooms=new Map<number,Block[]>()
 blocks(g:DungeonGeometry){
  if(!this.rooms.has(g.id))this.rooms.set(g.id,buildObstacles(g) as Block[])
  return this.rooms.get(g.id)!
 }
 strike(g:DungeonGeometry,drops:Drops,b:Block,bomb=false){
  if(b.state==='destroyed'||!b.damageMask.includes(bomb?'bomb':'normal'))return
  b.hp=bomb?0:b.hp-1
  if(b.hp){b.state='damaged';return}
  b.state='destroyed';b.age=0
  if(b.art==="barrel"||b.art==="sac")return
  const roll=stream(b.dropSeed),t=roll(100)
  const kind=b.kind==='pot'?(t<55?null:t<85?'coin':t<95?'key':'trinket'):
   b.kind==='rock'?(t<90?null:'coin'):(t<70?null:t<95?'coin':'heart')
  if(kind){const d=drops.add(g.id,b.id,kind,kind==='heart'?.5:b.kind==='pot'&&kind==='coin'?1+roll(2):1,b.dropSeed,b)
   if(g.theme&&!d.flight)d.flight=22
  }
 }
 blast(g:DungeonGeometry,drops:Drops,q:Point){
  for(const b of this.blocks(g))if(inBlast(b,q))this.strike(g,drops,b,true)
 }
 tick(g:DungeonGeometry){
  for(const b of this.blocks(g))if(b.age!==undefined&&b.age<(b.art==='barrel'?34:20))b.age++
 }
 draw(c:CanvasRenderingContext2D,g:DungeonGeometry){
  for(const b of this.blocks(g)){
   if(b.state==='damaged'){
    c.fillStyle='#ffcb86';c.fillRect(b.x-6,b.y-10,4*b.hp,3)
   }
   if(b.age===undefined)continue
   for(let i=0;i<7;i++){
    const r=(.3+b.age/20)*(7+i*2)
    c.fillStyle=i%2?'#492f23':b.kind==='pot'?'#ca8342':'#938263'
    c.fillRect(b.x+r*Math.cos(i*2.4),b.y+r*Math.sin(i*2.4)-Math.sin(b.age*Math.PI/20)*16,5,4)
   }
  }
 }
}
