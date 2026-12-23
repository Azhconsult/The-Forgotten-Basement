import type {DungeonGeometry} from './core'
import {cameraOffset} from './dungeon-footprints.js'
// Presentation only. World passes and loot have the exact same transform.
export const viewOptions={overview:false,highlight:true}
export function framing(g:DungeonGeometry,p:{x:number,y:number}){
 if(viewOptions.overview&&g.theme&&g.cells.length>1){
  const scale=Math.min(960/g.width,540/g.height)
  return {x:(g.width*scale-960)/2,y:(g.height*scale-540)/2,scale}
 }
 return {...cameraOffset(g,p),scale:1}
}
