import assert from "node:assert/strict"
import {Guardian} from '../src/guardian.js'
import {morelSeeds,bindMorel} from '../src/morel-combat.js'
import {shellSeeds,bindShell} from '../src/burning-shell.js'
for(const seeds of [morelSeeds,shellSeeds]){
 let scores={}
 for(const seed of seeds)for(let d=0;d<8;d++){
 const b=new Guardian(),snap={actors:[{id:0}],arrows:[],p:{},health:{}}
 b.configure({region:'prison',depth:1},seed,true)
 const {s}=b;s.hp*=.5
 ;(b.shell?bindShell:bindMorel)(b,snap.actors[0])
 let prev
 for(let i=0;i<3100;i++){
 const a=d*Math.PI/4+(i>800?Math.PI:0)
 snap.p={x:480+Math.cos(a)*225,y:295+Math.sin(a)*160}
 b.advanceCampaign({snapshot:()=>snap,guardHit(){}})
 const m=b.morel||b.shell
 const v=b.morel?[-1,1].flatMap(k=>{const h=m.heads.find(h=>h.side===k);return [h.x,h.y]}):[m.pose.lean,m.pose.sink,m.pose.lift,m.pose.spread]
 if(prev){
 const delta=Math.max(...v.map((q,i)=>Math.abs(q-prev[i])))
 const key=(m.cue?.kind||m.kind||'')+m.stage
 if(delta>(scores[key]?.[0]||0))scores[key]=[+delta.toFixed(2),seed,d,i,m.time]
 }
 prev=v
 }
 }
 for(const entry of Object.values(scores))assert.ok(entry[0]<8,JSON.stringify(entry))
 console.log(scores)
}
