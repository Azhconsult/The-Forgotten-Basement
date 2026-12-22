// Floor measures are independent of screen pixels. Each trench occupies a
// rectangle of cells. Overlaps merge. Coves and corners are derived from adjacency.
import type {DungeonGeometry} from '../core'
import type {Block} from '../breakables'
import type {Danger,Fixture} from './layouts'
import {WalkGrid,type Pit,inPit} from './navigation.ts'
import {stream} from '../drops.ts'
type Point={x:number,y:number}
export type Decoration=Point&{art:string,w:number}
export type Architecture={name:string,pits:Pit[],decor:Decoration[],island?:Point,nav:WalkGrid}
export const templates={
 reliquary:'Острова реликвий',switchback:'Извилистый лабиринт',channels:'Два русла',
 gallery:'Галерея укрытий',fork:'Развилка',sluice:'Шлюзы',narrows:'Перешейки',bastion:'Бастионы',
 trench:'Разлом',watch:'Дозор'
}
export type PlanName=keyof typeof templates
type Maker=(id:Fixture,x:number,y:number,i:number)=>Block
export function architect(g:DungeonGeometry,make:Maker){
 if(!g.zones||g.type!=='fight'||g.puzzle||g.form==='single'&&g.seed%3!==1)return
 const rand=stream(g.seed^0x21c007)
 const list:PlanName[]=g.form==='quad'?['reliquary','switchback','channels','reliquary']:
  g.form==='bend'?['fork','gallery']:g.form==='long'?['narrows','bastion']:
  g.form==='double'?['sluice','gallery']:['trench','watch']
 const first=rand(list.length)
 for(let attempt=0;attempt<list.length;attempt++){
  const name=list[(first+attempt)%list.length],pits:Pit[]=[],tiles:Danger[]=[],blocks:Block[]=[],decor:Decoration[]=[]
  const sx=rand(2)?-1:1,sy=rand(2)?-1:1,flavor=rand(3)
  const cx=g.width/2,cy=g.height/2
  let island:Point|undefined
  // Coordinates use a 34 × 20 drawing grid for 2 × 2 rooms.
  const at=(u:number,v:number)=>({x:cx+sx*(u-17)*40,y:cy+sy*(v-10)*40})
  const cut=(x:number,y:number,w:number,h:number)=>pits.push({x,y,w,h})
  const pit=(u:number,v:number,w:number,h:number)=>{
   const p=at(u+w/2,v+h/2);cut(p.x-20*w,p.y-20*h,w*40,h*40)
  }
  const rock=(p:Point,art:Fixture)=>blocks.push(make(art,p.x,p.y,blocks.length))
  const prop=(p:Point,art:string,w:number)=>decor.push({...p,art,w})
  const group=(p:Point,n:number,m:number,k:Danger['kind']='spike')=>{
   for(let i=0;i<n;i++)for(let j=0;j<m;j++)tiles.push({x:p.x+(i-(n-1)/2)*66,y:p.y+(j-(m-1)/2)*56,kind:k})
  }
  const moss=(p:Point,offset=1)=>{
   prop({x:p.x+24*offset,y:p.y+13},'moss',70)
   prop({x:p.x+31*offset,y:p.y+4},g.depth===2?'violet':'citrus',37)
  }
  const ring=(x:number,y:number)=>{
   pit(x-3,y-4,6,2);pit(x-4,y-3,2,6);pit(x+2,y-3,2,6);pit(x-3,y+2,6,2)
   for(const a of [-2,1])for(const b of [-2,1])pit(x+a,y+b,1,1)
  }
  if(name==='reliquary'){
   // An inaccessible vault and a second, ruined sanctuary. Side cuts vary the
   // safe route and the length of the strait without breaching either moat.
   const u=24+rand(2),v=10+rand(2)
   island=at(u,v);ring(u,v)
   prop({x:island.x+33,y:island.y-25},'column',42)
   moss({x:island.x-10,y:island.y+22},-1)
   prop({x:island.x+38,y:island.y+21},'moss',46)
   pit(5,6,2,4);pit(6,5,5,2);pit(10,6,2,4);pit(6,10,5,2)
   pit(11,8,2+flavor,2);pit(7,11,2,2)
   const memorial=at(8.5,8.5);prop(memorial,'pier',54);moss(memorial,-1)
   pit(12,13,2,2);pit(13,13,2,1)
   if(flavor!==1)pit(18,6,1,3)
   group(at(16,5.7),2,2);group(at(18,14.2),2,2)
   const outcrop=at(12,11.55);rock(outcrop,flavor===2?'amber':'stone');moss(outcrop)
   rock(at(28,5.1),'barrel');rock(at(26.5,5.15),'crate')
  }else if(name==='switchback'){
   for(const [x,y,l] of [[6,5,7],[12,8,8],[21,5,7],[26,9,7]]){
    pit(x,y,2,l);pit(x-1,y===5?y+l-2:y,4,2)
   }
   if(flavor===0)pit(14,14,2,2)
   group(at(16,6),2,1);group(at(19,14),1,2)
   rock(at(10,6),'sac');rock(at(23.8,14),'slab');rock(at(28.4,6),'caps')
  }else if(name==='channels'){
   for(const i of [6,12]){
    pit(5,i,7+flavor,2);pit(20-flavor,i,8+flavor,2);pit(i===6?5:26,i-1,2,4)
   }
   group(at(16.5,6.6),2,1,'rot');group(at(16.5,13.4),2,1)
   for(const i of [10,23]){rock(at(i,10),'pier');moss(at(i,10))}
   rock(at(12,10),'urn');rock(at(21,10),'barrel')
  }else if(name==='trench'||name==='watch'){
   pit(10,8,2,4);pit(22,8,2,4)
   if(name==='trench'){pit(11,8,2+flavor,1);pit(20-flavor,11,3+flavor,1)}
   else {rock(at(13.5,8.1),'pier');rock(at(20.5,11.9),'pier')}
   group(at(14,12),2,1);rock(at(19.5,8),'stone');moss(at(19.5,8))
  }else{
   // Wing-local blueprints keep the missing quadrant of an L empty.
   const vertical=g.cols===1
   for(const [i,z] of g.zones.entries()){
    const x=z.x+480,y=z.y+285,side=(i%2?1:-1)*sx
    if(name==='narrows'||name==='bastion'||name==='sluice'){
     const pos=(u:number,v:number)=>({x:x+(vertical?v:u),y:y+(vertical?u:v)})
     const offset=vertical?116:g.insetY?68:93
     const trench=(u:number,v:number,w:number,h:number)=>{
      const p=pos(u,v),a=vertical?h:w,b=vertical?w:h
      cut(p.x-a/2,p.y-b/2,a,b)
     }
     if(name!=='bastion')trench(side*(vertical?61:129),sy*offset,vertical?72:116+flavor*18,g.insetY?48:64)
     else rock(pos(side*(vertical?59:132),sy*offset),'slab')
     if(name==='sluice')trench(-side*(vertical?61:119),-sy*offset,vertical?72:106,65)
     else rock(pos(-side*(vertical?58:116),-sy*offset),i?'barrel':'crate')
     group(pos(side*(vertical?59:g.insetY?206:121),-sy*offset),1,1)
    }else{
     const inwardX=z.left===0?1:z.right===g.width?-1:z.left>0&&z.right===cx?1:
      z.left===cx?-1:side
     const a=name==='fork'?inwardX:side
     const dx=g.cols===1?184:142,dy=g.rows===1?99:64
     cut(x+a*dx-70,y+sy*dy-28,140,56)
     if(name==='fork')cut(x+a*(dx+46)-22,y+sy*dy-32,44,66)
     const p={x:x-a*dx,y:y-sy*dy}
     rock(p,i%2?'amber':flavor?'pier':'stone');moss(p)
     group({x:x+a*dx,y:y-sy*dy},name==='gallery'?2:1,1,i%2?'spike':'rot')
     if(name==='fork')rock({x:x-a*dx,y:y+sy*dy},i?'caps':'crate')
    }
   }
  }
  // Reject variants before combat, including any intrusions into the void or
  // a concave corner, disconnected door, trapped reward or exposed island.
  const inside=(p:Point)=>g.zones!.some(z=>p.x>=z.left&&p.x<=z.right&&p.y>=z.top&&p.y<=z.bottom)
  if(pits.some(q=>!inside(q)||!inside({x:q.x+q.w,y:q.y+q.h})))continue
  if(blocks.some((b,i)=>!inside(b)||inPit(b,pits,b.radius)||blocks.slice(i+1).some(t=>Math.hypot(t.x-b.x,t.y-b.y)<=t.radius+b.radius)))continue
  if(tiles.some(t=>!inside(t)||inPit(t,pits,29)||blocks.some(b=>Math.hypot(t.x-b.x,t.y-b.y)<b.radius+30)))continue
  // Only decorative, low silhouettes at the foot of the wall and beside cover.
  for(const b of blocks){
   const dx=b.x<cx?-1:1,spot={x:b.x+dx*36,y:b.y+14}
   if(!inside(spot)||inPit(spot,pits,16)||tiles.some(t=>Math.hypot(t.x-spot.x,t.y-spot.y)<50))continue
   prop(spot,rand(2)?'moss':'rubble',35+rand(20))
  }
  if(name==='reliquary'){
   prop(at(6.6,14.4),'rubble',78);prop(at(6,14.2),g.depth===2?'violet':'citrus',58)
   prop(at(28.75,14.4),'moss',70);prop(at(29,14.6),'caps',41)
  }
  const nav=new WalkGrid(g,pits,blocks,tiles)
  if(!nav.valid(g)||island&&nav.reached(island))continue
  const architecture:Architecture={name,pits,decor,island,nav}
  return {blocks,tiles,layouts:[name],architecture}
 }
}
