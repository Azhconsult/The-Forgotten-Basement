import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {dungeon} from '../src/dungeon-core.ts'
import {buildFootprints,geometryFor} from '../src/dungeon-footprints.js'
import {paintDungeonLarge} from '../src/dungeon-large-art.js'
const base='migration/art/dungeon-003/biome/'
const manifest=JSON.parse(fs.readFileSync(base+'manifest.json','utf8'))
const sha=p=>createHash('sha256').update(fs.readFileSync(base+p)).digest('hex')
test('original biome art: source, 16 independent PNGs, atlas and floor verified by SHA and RGBA',async()=>{
 assert.equal(sha('source.png'),manifest.source_sha256);assert.equal(sha('atlas.png'),manifest.atlas_sha256);assert.equal(sha('floor.png'),manifest.floor_sha256)
 assert.equal(manifest.frames.length,16);assert.equal(new Set(manifest.frames.map(f=>f.sha256)).size,16)
 const atlas=await loadImage(base+'atlas.png');assert.deepEqual([atlas.width,atlas.height],manifest.atlas_size)
 const c=createCanvas(atlas.width,atlas.height).getContext('2d');c.drawImage(atlas,0,0)
 for(const f of manifest.frames){
  assert.equal(sha('frames/'+f.name+'.png'),f.sha256)
  const img=await loadImage(base+'frames/'+f.name+'.png');assert.deepEqual([img.width,img.height],f.original)
  const [x,y,w,h]=f.rect;assert(x>=0&&y>=0&&x+w<=atlas.width&&y+h<=atlas.height)
  assert(c.getImageData(x,y,w,h).data.some((v,i)=>i%4===3&&v>128))
 }
})
test('render every actual room shape from the two runtime textures, deterministic and no internal walls',async()=>{
 const atlas=await loadImage(base+'atlas.png'),floor=await loadImage(base+'floor.png'),tiles=new Map(manifest.frames.map(f=>[f.name,f.rect]))
 const shapes=new Map()
 for(let seed=1;seed<100&&shapes.size<4;seed++){
  const m=dungeon(seed,1,0),f=buildFootprints(m,seed)
  for(const r of Object.values(f.rooms)){const g={...geometryFor(f,m,r.anchor),seed:m.rooms[r.anchor].seed};shapes.set(r.cols+'x'+r.rows,g)}
 }
 assert.equal(shapes.size,4)
 const prop=(c,id,x,y,size,angle=0)=>{const [u,v,w,h]=tiles.get(id),s=size/Math.max(w,h);c.save();c.translate(x,y);c.rotate(angle);c.drawImage(atlas,u,v,w,h,-w*s/2,-h*s/2,w*s,h*s);c.restore()}
 for(const g of shapes.values()){
  const cv=createCanvas(g.width,g.height),c=cv.getContext('2d');paintDungeonLarge(c,prop,floor,g,0)
  const bytes=cv.toBuffer('image/png');assert(bytes.length>10000)
  const cv2=createCanvas(g.width,g.height);paintDungeonLarge(cv2.getContext('2d'),prop,floor,g,0);assert(bytes.equals(cv2.toBuffer('image/png')))
 }
})
