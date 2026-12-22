import type {DungeonGeometry} from '../core'
import {architect,type Architecture} from './templates.ts'
import {stream} from '../drops.ts'

// Each section has two free crossing lanes and six sockets, mirrored as one composition.
// The order is significant: damage class, silhouette and remains stay together.
const library=[
 'crate caps - - bones stool','stone amber - - jar stone','- urn crate caps - bones',
 'jar - slab pier - jar','caps stool - crate urn -','- stone - - stone -',
 'pier - crate - bones pier','bones - urn stone - caps','crate urn crate - - stool',
 'stone - - amber jar -','- caps - - - caps','slab - jar - slab -'
]
const hazards=['spike','poison','fire','rot'] as const
const objects={
 caps:['roots',24,'stems'],crate:['stump',26,'planks'],bones:['roots',23,'ribs'],
 stool:['stump',22,'splinters'],urn:['roots',19,'shards'],stone:['rock',30,'rubble'],
 amber:['rock',30,'crystals'],slab:['rock',31,'chunks'],jar:['pot',24,'pottery'],
 pier:['column',25,''],pit:['column',32,''],barrel:['stump',24,'ash'],sac:['roots',24,'husk']
} as const
export type Fixture=keyof typeof objects
export type Danger={kind:typeof hazards[number]|'plate',x:number,y:number}
export function arrange(g:DungeonGeometry):{blocks:import('../breakables').Block[],tiles:Danger[],layouts:(string|number)[],architecture?:Architecture}{
 const rand=stream(g.seed^0x927c1),blocks:import('../breakables').Block[]=[],tiles:Danger[]=[],layouts:(string|number)[]=[]
 if(g.puzzle&&g.hazard)return {blocks,tiles:spikeFloor(g),layouts:['spike-floor']}
 if(!g.zones||!['fight','trial'].includes(g.type))return {blocks,tiles,layouts}
 const planned=architect(g,(art,x,y,i)=>{
  const [kind,radius,remains]=objects[art],solid=kind==='column',heavy=['rock','pot'].includes(kind)
  return {art,x,y,kind,radius,remains,id:g.id+':plan:'+i,hp:solid?0:heavy||art==='sac'?1:art==='barrel'?2:3,
   state:'intact',damageMask:solid?'none':heavy?'bomb':'normal/bomb',dropSeed:rand(0x100000000)}
 })
 if(planned)return planned
 for(const [zone,z] of g.zones.entries()){
  const challenge=g.type==='trial',trapped=g.hazard||challenge||(!g.puzzle&&(g.seed%3===0))
  const index=rand(library.length),flip=rand(2),narrow=g.form==='long'
  const pattern=challenge?'stone - stone stone - stone':library[index]
  layouts.push(challenge?'trial':trapped?'hazards-'+index:index)
  const slots=pattern.split(' ')
  if(trapped&&!challenge){
   slots[0]='-';slots[2]='-';slots[3]='-';slots[5]=['barrel','sac','pit'][index%3]
  }
  for(let i=0;i<6;i++){
   const col=i%3,row=i<3?-1:1,sign=flip?-1:1
   const x=z.x+480+sign*(col===1?row*98:(col-1)*(g.insetX?136:g.cols===2?197:challenge?218:266))
   const y=z.y+285+row*(g.insetY?67:g.rows===2?61:challenge?105:117)+rand(9)-4
   if(trapped&&!challenge&&[0,2,3].includes(i)){
    const kind=i!==2?'spike':hazards[1+Math.floor(index/3)%3]
    tiles.push({kind,x,y});continue
   }
   if(col===1&&(narrow||trapped)||slots[i]==='-')continue
   const art=slots[i] as Fixture,[kind,radius,remains]=objects[art]
   const heavy=['rock','pot'].includes(kind),solid=kind==='column'
   const hp=solid?0:heavy?1:art==='sac'?1:art==='barrel'?2:3
   blocks.push({art,remains,kind,x,y,radius,hp,id:g.id+':'+zone+':'+i,state:'intact',
    damageMask:solid?'none':heavy?'bomb':'normal/bomb',dropSeed:rand(0x100000000)})
   if(g.cols===1&&col!==1&&!trapped&&!narrow&&rand(4)===0){
    // Companion props form small clusters, away from the straight routes.
    const extra=rand(2)?'bones':'urn'
    blocks.push({art:extra,remains:objects[extra][2],kind:'roots',x:x+sign*(1-col)*81,y:y+row*4,radius:19,hp:3,
     id:g.id+':'+zone+':extra'+i,state:'intact',damageMask:'normal/bomb',dropSeed:rand(0x100000000)})
   }
  }
  if(challenge)for(const x of [165,795])tiles.push({x,y:285,kind:'spike'})
 }
 return {blocks,tiles,layouts}
}

// Keep the full plate footprint inside the visible stone floor. The corners
// belong to the wall mushrooms and the four centre lanes are safe on entry.
export function spikeFloor(g:DungeonGeometry){
 const tiles:Danger[]=[]
 const flip=g.seed%2===0
 for(let col=1;col<12;col++)for(let row=1;row<=5;row++){
  const x=120+60*col,y=140+52*row
  if((col<2||col>10)&&(row===1||row===5))continue
  const pad=col===2&&row===(flip?1:5)||col===10&&row===(flip?5:1)
  const island=col===6&&[1,3,5].includes(row)||[1,11].includes(col)&&row===3||
   (col===3||col===9)&&row===(flip===(col===3)?2:4)
  if(!island)tiles.push({x,y,kind:pad?'plate':'spike'})
 }
 return tiles
}
