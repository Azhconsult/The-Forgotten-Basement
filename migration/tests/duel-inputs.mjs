import {installDuelDriver} from './duel-driver.mjs'
installDuelDriver()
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
  const snap=game.snapshot(),{health}=snap
  const {input,shift}=duelDriver(b,snap,idle)
  if(b.shell?.stage==='cool')cooling++
  for(const name in input)if(!!held[name]!==input[name])key(name,input[name])
  held=input
  if(shift){key('ShiftLeft',true);key('ShiftLeft',false);dash++}
  run.step()
  if(t%30===0||s.defeated)render(game,run)

  if(hp!==health.hp){hits.push(t);hp=health.hp}
 }
 c.getImageData(0,0,1,1) // Flush deferred Canvas paints before constructing the next scene.
 console.log(idle?'static':'fight',boss,rank,s.defeated?'win':'loss',t,'boss',s.hp,'hp',game.snapshot().health.hp,'shots',game.snapshot().shots,'dash',dash,'cool',cooling,'hits',hits.join(','))
 if(idle){assert.ok(game.snapshot().health.dead);continue}
 assert.ok(s.defeated&&game.snapshot().health.hp>0)
 // Count the reward before the hero can walk over it.
 const coins=run.drops.coins
 assert.equal(run.drops.list(run.space.id).filter(v=>v.id==='guardian').length,1)
 for(const name in held)if(held[name])key(name,false)
 for(let j=0;j<210;j++)run.step()
 assert.equal(run.drops.coins,coins)
 assert.equal(coins,boss&&!rank?0:2)
 assert.ok(run.drops.list(run.space.id).filter(v=>v.id==='guardian').length<=1)
 assert.equal(game.snapshot().arrows.length,0)
}
// Confirm perpendicular steering on the actual release. A stationary throw
// retains its speed and heading. No adjustments to the actor's position.
for(const direction of [-1,0,1]){
 const {key,game,run}=select(0,0)
 if(direction)key(direction<0?'KeyW':'KeyS',true)
 key('ArrowRight',true)
 for(let t=0;t<45&&!game.snapshot().projectiles.length;t++)run.step()
 const q=game.snapshot().projectiles[0]
 assert.ok(Math.abs(q.inheritedSpeed*Math.sin(q.angle)-direction*.65*105)<1e-6)
 assert.ok(Math.abs(q.inheritedSpeed*Math.cos(q.angle)-310)<1e-6)
}
