import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const html=fs.readFileSync(new URL('../reports/arena-orange-test/Orange-Buds-Arena.html',import.meta.url),'utf8')
const code=html.split("<script>'use strict';\n")[1].split("\nstartArena(")[0]
test('approved motion reused for both boss summons and orange cap palette',()=>{
 const outcomes=new Function(code+`
const outcomes=[]
for(const id of [0,2]){
 let seed=0;while(seed<2000&&(selectBoss(seed,'prison',1).id!==id||selectBoss(seed,'prison',1).rank))seed++
 const boss=new Guardian();boss.configure({region:'prison',depth:1},seed)
 const game=create({});boss.s.x=480;boss.s.y=310;const motion=new SporeMotion(boss.s)
 const snap=game.snapshot();snap.p.x=800;snap.p.y=430;snap.actors[0].hp=boss.s.hp
 let run=0,turn=0,max=0
 for(let t=0;t<1400;t++){
  if(t===700){snap.p.x=180;snap.p.y=150}
  if(id===0){game.step();boss.tick(game);motion.update(boss.s,snap.actors)}else motion.tick(boss,game)
  for(const w of snap.actors.filter(w=>w.type==='runner'&&w.hp>0)){
   const b=motion.buds.get(w.id);if(!b)throw Error('missing motion')
   if(b.legs.pace>0)run++
   if(Math.abs(b.angle-Math.PI/2)>.1)turn++
  }
  max=Math.max(max,motion.buds.size)
 }
 outcomes.push({id,seed,run,turn,max})
}
for(const rgb of [[145,50,175],[185,110,220],[45,22,55],[150,150,150]]){const out=orangeCapPixel(...rgb);if(rgb[0]!==rgb[1]&&!(out[0]>out[1]&&out[1]>out[2]))throw Error('orange palette')}
return outcomes
`)()
 for(const x of outcomes){assert.ok(x.run>0);assert.ok(x.turn>0);assert.ok(x.max>=2)}
})
test('bundled preview embeds seven original PNG resources',()=>{
 const values=[...html.matchAll(/data:image\/png;base64,([A-Za-z0-9+/=]{100,})/g)]
 assert.equal(values.length,7)
 for(const [,encoded] of values){
  const b=Buffer.from(encoded,'base64')
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.equal(b.subarray(-8,-4).toString(),'IEND')
 }
 assert.ok(!html.includes('__IMAGE__'))
})
