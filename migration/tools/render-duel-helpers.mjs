import {createCanvas} from '@napi-rs/canvas'
import {mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {crest} from '../src/shell-crests.js'
import {calyx} from '../src/morel-ward.js'
import {courier} from '../src/shell-courier.js'
// Reference frames for the continuous Canvas / Phaser pose functions, in 2× scale.
const dir='migration/art/095/helpers'
mkdirSync(dir,{recursive:true})
const cell=160,frames=8,rows=['root-emerge','root-guard','E','SE','S','SW','W','NW','N','NE','crest-azure','crest-crimson','crest-amber','crest-malachite','crest-amethyst']
const atlas=createCanvas(cell*frames,cell*rows.length),c=atlas.getContext('2d')
for(let row=0;row<rows.length;row++)for(let i=0;i<frames;i++){
 c.save();c.translate(i*cell+80,row*cell+88);c.scale(2,2)
 if(row<2)calyx(c,i/frames,row?1:(i+1)/frames)
 else if(row>=10)crest(c,row-9,i/(frames-1))
 else courier(c,(row-2)*Math.PI/4,i/frames)
 c.restore()
}
const bytes=atlas.toBuffer('image/png')
const manifest={version:'0.9.5-rc.6',crests:'prison-1-3, right socket, heat 0..1, mirror for left',atlas:'helpers.png',cell,frames,rows,pivot:[80,88],scale:.5,
 root:'prison-1-1/rank4',courier:'prison-1-3/rank4',sha256:createHash('sha256').update(bytes).digest('hex')}
writeFileSync(dir+'/helpers.png',bytes)
writeFileSync(dir+'/manifest.json',JSON.stringify(manifest,null,2)+'\n')
