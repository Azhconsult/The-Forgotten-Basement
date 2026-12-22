// Exercise the actual terrain cache, world draw order, doll, enemies, loot and HUD
// with a software Canvas. No prerecorded room image or browser surface is loaded.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {Campaign} from '../src/campaign.ts'
import {gameHeroes,heroURLs} from '../src/c09/game.js'
import {create} from '../.generated/combat.js'
import base from '../.generated/assets.js'
import {setPrisonAtlas} from '../src/drops.ts'
import {viewOptions,framing} from '../src/view.ts'
import {dungeon} from '../src/dungeon-core.ts'
import {buildFootprints,geometryFor} from '../src/dungeon-footprints.js'
import {arrange} from '../src/casemates/layouts.ts'
import {templates} from '../src/casemates/templates.ts'
import assert from 'node:assert/strict'
const out=process.env.CASE_SHOTS||'dist/rooms'
mkdirSync(out,{recursive:true})
const dir=new URL('../src/main.ts',import.meta.url)
const entry=readFileSync(dir,'utf8')
const urls={...base,...heroURLs}
for(const [,key,url] of entry.matchAll(/(\w+):new URL\('([^']+\.png[^']*)'/g))urls[key]=new URL(url,dir).href
await build({entryPoints:['migration/src/casemates/art.ts'],bundle:true,format:'esm',platform:'node',outfile:'migration/.generated/art.mjs'})
const {CasematesArt}=await import('../.generated/art.mjs')
const art=new CasematesArt()
const images={casemates:art}
global.document={createElement:()=>createCanvas(1,1)}
await Promise.all(Object.entries(urls).map(async([k,url])=>images[k]=await loadImage(fileURLToPath(url))))
const root='migration/art/casemates/'
art.pages=await Promise.all(['atlas0','atlas1','fx/effects','fx/props','thresholds/atlas','thresholds/frames/masonry','rim/atlas'].map(f=>loadImage(root+f+'.png')))
art.ready=true;art.setDensity(2)
setPrisonAtlas(images.mycelium,images.treasury)
const game=create(images,()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
const hero=gameHeroes(images,{s:{model:16,dye:0,fit:'human'}},{})
const cv=createCanvas(1920,1080),c=cv.getContext('2d')
function draw(r){
 const g=r.space,p=game.snapshot().p,f=framing(g,p)
 c.save();c.fillStyle='#160f1c';c.fillRect(0,0,1920,1080)
 c.imageSmoothingQuality='medium';c.scale(2,2);c.save();c.translate(-f.x,-f.y);c.scale(f.scale,f.scale)
 game.terrain(c,r.doorStates(),g);art.debris(c,r.debris.blocks(g));game.floorHazards(c,r.traps)
 game.actors(c,false);c.fillStyle='#15091477';c.beginPath();c.ellipse(p.x,p.y-2,20,7,0,0,Math.PI*2);c.fill()
 game.hero(c);game.actors(c,true);game.effects(c);c.restore();game.hud(c)
 r.draw(c);c.restore()
}
const wanted=new Set(Object.keys(templates))
for(let seed=0;seed<1000&&wanted.size;seed++){
 const m=dungeon(seed,1,0),l=buildFootprints(m,seed,{composite:true})
 for(const q of Object.values(l.rooms)){
  const name=arrange(geometryFor(l,m,q.anchor)).architecture?.name
  if(!wanted.delete(name))continue
  for(const floor of [1,2]){
   const campaign=new Campaign(game,(seed-(floor-1)*0x9e3779b9)>>>0,'prison')
   if(floor===2)campaign.inspectSecondFloor()
   const r=campaign.current
   r.art=art;r.inspect('plan-'+name);game.setDoll(hero.dungeon(game))
   for(let i=0;i<18;i++)r.step()
   assert.equal(r.space.plan.architecture.name,name)
   viewOptions.overview=true;draw(r)
   writeFileSync(out+'/'+name+floor+'.jpg',cv.toBuffer('image/jpeg',93))
   if(name==='reliquary'&&floor===1){
    const p=game.snapshot().p
    for(const [i,k] of ['coin','key','bomb','heart'].entries())r.drops.add(r.space.id,'test-'+k,k,1,21,{x:p.x-100+i*66,y:p.y+66})
    viewOptions.overview=false;draw(r)
    writeFileSync(out+'/loot.jpg',cv.toBuffer('image/jpeg',94))
   }
  }
  console.log(name,seed)
 }
}
assert.equal(wanted.size,0)
