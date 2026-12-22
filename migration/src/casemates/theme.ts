import type {DungeonGeometry} from '../core'
const themes=[
 {key:'quarantine',dangerRooms:1,floor:0,bloom:'citrus',light:'#ffba4b'},
 {key:'cells',dangerRooms:2,floor:1,bloom:'violet',light:'#c082ff'}
]
export function themeFor(r?:{region?:string,depth?:number}){
 return r?.region==='prison'&&r.depth?themes[r.depth-1]:undefined
}
export function centerOf(g:DungeonGeometry){
 if(g.form==='bend'&&g.zones){
  const z=g.zones.find(q=>g.zones!.filter(t=>t.x===q.x||t.y===q.y).length===3)!
  return {x:z.x+480,y:z.y+285}
 }
 return {x:g.width/2,y:g.height/2}
}
