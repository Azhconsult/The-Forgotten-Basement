import {passable,maps,type Area,type Point} from '../src/hub-world'
export const stages=[
 {x:1260,y:1320,action:'Взять заказ у гонца',hint:'Гонец ждёт справа от фонтана.'},
 {x:363,y:790,action:'Забрать медь',hint:'Вагонетка в Ремесленном квартале. Идите через западный мост.'},
 {x:237,y:807,action:'Отчеканить печать',hint:'Кузнец под навесом к западу от вагонетки.'},
 {x:1200,y:345,action:'Войти в зал',hint:'Поднимитесь по центральной лестнице в Верхний город.'},
 {x:480,y:340,action:'Сдать печать',hint:'Приложите печать к летописи на столе.'}
]
export function target(step:number,area:Area){
 if(step===4)return null
 if(area==='lodge'&&step!==3)return {x:480,y:485,action:'Выйти из зала',hint:'Заказ ждёт в городе.'}
 return stages[step===3&&area==='lodge'?4:step]
}
export const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
// Navigation on a ten-unit lattice. Movement itself always goes through HubWorld.step.
const grids=new Map<Area,Uint8Array>()
export function path(area:Area,start:Point,end:Point){
 const {w,h}=maps[area],cols=w/10,total=cols*h/10
 let grid=grids.get(area)
 if(!grid){
  grid=new Uint8Array(total)
  for(let i=0;i<total;i++)grid[i]=+passable(area,{x:i%cols*10,y:Math.floor(i/cols)*10})
  grids.set(area,grid)
 }
 const prev=new Int32Array(total).fill(-1),q:number[]=[]
 const X=Math.round(start.x/10),Y=Math.round(start.y/10)
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const n=(Y+dy)*cols+X+dx
  if(grid[n])q.push(n)
 }
 const point=(i:number)=>({x:i%cols*10,y:Math.floor(i/cols)*10})
 q.sort((a,b)=>dist(point(a),start)-dist(point(b),start))
 if(!q.length)return []
 q.length=1;prev[q[0]]=q[0]
 let best=q[0],distance=Infinity
 for(let k=0;k<q.length;k++){
  const n=q[k],a=point(n),d=dist(a,end)
  if(d<distance){best=n;distance=d;if(d<=7.1)break}
  for(const dx of [-1,0,1])for(const dy of [-cols,0,cols]){
   const j=n+dx+dy
   if(grid[j]&&prev[j]===-1&&grid[n+dx]&&grid[n+dy]){prev[j]=n;q.push(j)}
  }
 }
 const route:Point[]=[]
 for(let i=best;prev[i]!==i;i=prev[i])route.push(point(i))
 return route.reverse()
}
