import type {DungeonGeometry,Combat} from './core'
type Point={x:number,y:number}
export class FloorTraps{
 clock=0
 tiles:(Point&{kind?:string})[]=[]
 puzzle=false
 pressed=new Set<Point>()
 required=1
 disabled=false
 garden=false
 active=false
 reset(space:DungeonGeometry,blocks:(Point&{radius:number})[],enabled:boolean){
  this.garden=space.region==='garden'
  this.tiles=[];this.clock=0;this.active=false
  this.puzzle=!!space.puzzle&&enabled
  this.required=this.puzzle&&space.depth===2?2:1
  this.pressed.clear()
  this.disabled=false
  if(!enabled)return
  if(space.plan){this.tiles=space.plan.tiles;return}
  for(let col=0;col<space.cols;col++)for(let row=0;row<space.rows;row++){
   const spots=[[480,204],[480,357],[345,285],[616,285],[480,285]]
   if(space.seed%2)spots.reverse()
   for(const [x,y] of spots.slice(0,2+Math.min(3,Math.floor((space.depth??1)/2)))){
    const q={x:x+col*960,y:y+row*540}
    if(blocks.every(b=>Math.hypot(q.x-b.x,q.y-b.y)>b.radius+38))this.tiles.push(q)
   }
  }
 }
 get radius(){return this.garden?30+Math.round(20*Math.max(0,this.clock-128)/27):28}
 tick(game:Combat){
  if(!this.tiles.length)return
  this.clock=(this.clock+1)%(this.puzzle?193:156)
  this.active=this.clock>=128
  if(this.tiles[0].kind){
   const {p}=game.snapshot()
   for(const q of this.tiles)if(q.kind==='plate'&&Math.hypot(p.x-q.x,p.y-q.y)<28)this.pressed.add(q)
   this.disabled=this.pressed.size>=this.required
   if(this.disabled){this.active=false;return}
  }
  if(this.active){
   const {p}=game.snapshot()
   for(const q of this.tiles)if(q.kind!=='plate'&&(this.puzzle?
     Math.abs(Math.max(120,Math.min(840,p.x))-q.x)<=30&&Math.abs(Math.max(140,Math.min(452,p.y))-q.y)<=26:
     Math.hypot(p.x-q.x,p.y-q.y)<this.radius)){
    game.guardHit(.5,p.x-q.x,p.y-q.y);break
   }
  }
 }
}
