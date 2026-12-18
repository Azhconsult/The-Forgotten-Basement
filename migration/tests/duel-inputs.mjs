// Run from the repository root after prepare:game and packing the offline HTML.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {create} from '../.generated/combat.js'
import {Campaign} from '../src/campaign.ts'
import {setPrisonAtlas} from '../src/drops.ts'
import {morelSeeds} from '../src/morel-combat.js'
import {shellSeeds} from '../src/burning-shell.js'
const html=readFileSync('migration/reports/duo/Boss-Duels.html','utf8')
const images=JSON.parse(html.split('const atlas=')[1].split(';\n')[0])
for(const k in images){
 assert.ok(images[k].startsWith('data:image/png;base64,'))
 images[k]=await loadImage(Buffer.from(images[k].split(',')[1],'base64'))
}
setPrisonAtlas(images.mycelium,images.treasury)
const c=createCanvas(960,540).getContext('2d')
globalThis.document={createElement:()=>createCanvas(1,1)}
const keys={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowRight:'arrowright',ArrowLeft:'arrowleft'}
function select(boss,rank){
 const game=create(images,()=>createCanvas(1,1),{hitSource:'N',layout:0,speed:105,stride:84,zoom:100,rate:3.9,chargeRate:1})
 const run=new Campaign(game,(boss?shellSeeds:morelSeeds)[rank],'prison').current
 run.startGuardianDemo()
 const key=(code,on)=>code==='ShiftLeft'?on&&game.action('smoke'):game.key(keys[code],on)
 return {game,run,key}
}
function render(game,run){
 c.save();game.terrain(c,run.doorStates(),run.space)
 run.debris.draw(c,run.space);game.floorHazards(c,run.traps)
 game.actors(c,false);game.hero(c);game.actors(c,true);game.effects(c);game.hud(c);run.draw(c);c.restore()
}
for(let idle of [true,false])for(let boss=0;boss<2;boss++)for(let rank=0;rank<6;rank++){
 let {game,run,key}=select(boss,rank)
 let b=run.guardian,s=b.s,held={},cooling=0,dash=0,t=0,hits=[],hp=game.snapshot().health.hp
 for(;t<10800&&!s.defeated&&!game.snapshot().health.dead;t++){
  const {p,arrows,health}=game.snapshot()
  const m=b.shell||b.morel
  const side=p.x<s.x?-1:1,dx=Math.abs(s.x-p.x),dy=p.y-s.y
  let target=s.y-(boss?28:m.stage==='window'&&m.side===side?59:27)
  const threat=arrows.find(a=>Math.abs(a.x-p.x)<91&&Math.abs(a.y-p.y)<35&&Math.cos(a.a)*(p.x-a.x)>0)
  if(threat)target=p.y+(p.y>=threat.y?80:-80)
  if(boss&&m.kind==='rush'&&(m.stage==='wind'&&m.time>7||m.stage==='active'))target=s.y+(s.y<319?134:-134)
  if(m.stage==='cool')cooling++
  if(boss&&rank===2&&m.stage==='wind'&&m.kind==='vent')target=s.y+(s.y<291?212:-212)
  const cross=(s.x<260&&side<0||s.x>700&&side>0)&&Math.abs(dy)>58
  const k=cross?-side:dx<199?side:dx>286?-side:0
  const input={ArrowRight:side<0,ArrowLeft:side>0,KeyW:!idle&&p.y>target+3,KeyS:!idle&&p.y<target-3,KeyA:!idle&&k<0,KeyD:!idle&&k>0}
  for(let n in input)if(!!held[n]!==input[n])key(n,input[n])
  held=input
  if(!idle&&((m.kind==='rush'&&m.stage==='wind'&&m.time===27&&dx<200)||(m.cue?.kind==='head'&&m.cue.elapsed===30&&dx<155))){key('ShiftLeft',true);key('ShiftLeft',false);dash++}
  run.step()
  if(t%30===0)render(game,run)
  if(hp!==health.hp){hits.push(t);hp=health.hp}
 }
 console.log(idle?'static':'fight',boss,rank,s.defeated?'win':'loss',t,'boss',s.hp,'hp',game.snapshot().health.hp,'shots',game.snapshot().shots,'dash',dash,'cool',cooling,'hits',hits.join(','))
 if(idle){assert.ok(game.snapshot().health.dead);continue}
 assert.ok(s.defeated&&game.snapshot().health.hp>0)
 const coins=run.drops.coins
 for(let j=0;j<210;j++)run.step()
 assert.equal(run.drops.coins,coins)
 assert.equal(coins,boss&&!rank?0:2)
 assert.equal(run.drops.list(run.space.id).filter(v=>v.id==='guardian').length,1)
 assert.equal(game.snapshot().arrows.length,0)
}
