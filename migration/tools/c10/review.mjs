import {createCanvas,loadImage} from '@napi-rs/canvas'
import {actorKit,defaultLook} from '../../src/c09/actor.js'
import {kindred} from '../../src/c10/kin.js'
import regions from '../../art/c10/atlas/kin.json' with {type:'json'}
import parts from '../../art/c09/atlas/kit.json' with {type:'json'}
import meta from '../../art/c09/atlas/heads.json' with {type:'json'}
import fs from 'node:fs'
globalThis.document={createElement:()=>createCanvas(1,1)}
export const kit=actorKit(Object.fromEntries(await Promise.all(['skin','hair','face','kit'].map(async k=>[k,await loadImage('migration/art/c09/atlas/'+k+'.png')]))),meta,parts,kindred(await loadImage('migration/art/c10/atlas/kin.png'),regions))
if(process.argv[1].endsWith('review.mjs')){
 const a=createCanvas(8*173,12*155),c=a.getContext('2d')
 c.fillStyle='#66594c';c.fillRect(0,0,a.width,a.height)
 for(let i=0;i<12;i++)for(let d=0;d<8;d++){
  const [pose,f]=[['idle',0],['idle',0],['walk',7],['idle',0],['idle',0],['throw',15],['run',0],['fly',9]][d]
  kit.paint(c,{...defaultLook,id:10+i},pose,d,f,87+d*173,i*155+141,122,{pads:d===0,air:d===7})
 }
 fs.mkdirSync('migration/reports/c10',{recursive:true})
 fs.writeFileSync('migration/reports/c10/views.png',a.toBuffer('image/png'))
}
