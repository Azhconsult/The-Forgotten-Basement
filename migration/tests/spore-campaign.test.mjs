import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {Campaign} from '../src/campaign.ts'
import {create} from '../.generated/combat.js'
import {selectBoss} from '../src/boss-pool.js'

test('campaign: approved gait, summoned runners, one world step, death and reward only once',async()=>{
 const images={sporeParts:await loadImage('migration/art/092/arena/spore.png'),death092:await loadImage('migration/art/092/death.png')}
 const g=create(images,()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 const campaign=new Campaign(g,106,'prison'),e=campaign.current
 e.startGuardianDemo()
 const b=e.guardian
 assert.equal(b.variant.key,'prison-1-2')
 assert(b.spore)
 const c=createCanvas(960,540).getContext('2d')
 for(let i=1;i<=280;i++){
  e.step()
  assert(Math.abs(g.snapshot().time-i/60)<1e-8)
  if(i===133)assert.equal(b.s.ticks,19)
  if(i===152)assert.equal(b.s.attack,'roots')
 }
 assert.equal(b.spore.buds.size,2)
 const w=g.snapshot().actors[1]
 assert.equal(b.art(c,images,'runner',w),true)
 assert(c.getImageData(0,0,960,540).data.some(x=>x>200))
 c.clearRect(0,0,960,540)
 g.actors(c,false);g.actors(c,true)
 assert(c.getImageData(0,0,960,540).data.some(x=>x>200))
 g.snapshot().actors[0].hp=0
 for(let i=0;i<100;i++)e.step()
 assert.equal(b.s.defeated,true)
 assert.equal(b.spore.buds.size,0)
 assert.equal(campaign.tally().length,1)
 assert.equal(campaign.tally().length,1)
 assert(campaign.advance())
 assert(!campaign.current.guardian.spore)
})
test('campaign: only the Sporebearer inherits the extra walking interval, including champions',()=>{
 const g=create({},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
 for(const region of ['prison','garden']){
  const seeds=new Map()
  for(let seed=0;seed<2000;seed++){
   const v=selectBoss(seed,region,1)
   if(!v.rank||v.key==='prison-1-2')seeds.set(v.id+'-'+v.rank,seed)
  }
  assert.equal(seeds.size,region==='prison'?10:5)
  for(const seed of seeds.values()){
   const b=new Campaign(g,seed,region).current.guardian
   assert.equal(!!b.spore,b.variant.key==='prison-1-2')
  }
 }
})
