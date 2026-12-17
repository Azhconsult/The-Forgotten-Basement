import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadImage,createCanvas} from '@napi-rs/canvas'
import {Guardian} from '../src/guardian.js'
test('50 guardians render and switch poses on attack',async()=>{
 const images={}
 for(const key of ['garden091','prison091','crow091','boar091','mobStrike','gardenStrike','prisonStrike','monsters','fungusBoss']){
  const path=key==='monsters'?'campaign/monsters':key==='fungusBoss'?'prison-082/boss':'091/'+key.replace('091','')
  images[key]=await loadImage('migration/art/'+path+'.png')
 }
 const g=new Guardian(),c=createCanvas(250,250).getContext('2d')
 c.translate(-355,-95)
 const seen=new Set()
 for(const region of ['prison','garden'])for(let depth=1;depth<=5;depth++)for(let seed=0;seed<500;seed++){
  g.configure({region,depth},seed)
  const k=g.variant.key
  if(seen.has(k))continue
  seen.add(k)
  const draw=state=>{
   c.clearRect(355,95,250,250)
   Object.assign(g.s,{state,attack:'slam',ticks:7,aim:0})
   g.art(c,images,'body')
   const data=c.getImageData(0,0,250,250).data
   assert(data.some(v=>v>0),k+' '+state)
   return Buffer.from(data)
  }
  assert(!draw('idle').equals(draw('active')),k)
  for(const phase of ['windup','recover','dying'])draw(phase)
 }
 assert.equal(seen.size,50)
})
