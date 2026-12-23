import {installBestiary} from '../src/bestiary/ai.js'
import {test} from 'node:test'
import fs from 'node:fs'
import {createCanvas} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
// Instrument only the local test instance. No evaluation in the client.
// Reuse the complete internal scenario functions (not the surrounding DOM harness).
const source=fs.readFileSync('migration/.generated/combat.js','utf8')
function run(suite){
 let expr=fs.readFileSync('fantasy/tests/'+suite+'.cjs','utf8').split('ev(`')[1].split('`')[0]
 expr=expr.replaceAll("document.getElementById('landscape').value",'settings.layout').replaceAll("$('landscape').value",'settings.layout').replaceAll('chooseRoom(','start(')
 const body=source.slice(source.indexOf('{',source.indexOf('function create'))+1,source.indexOf('return {start,key,clearInput'))
 const execute=new Function('installBestiary','images','surface','settings',body+'\nstart("duel");return ('+expr+')()')
 return execute(installBestiary,{},()=>createCanvas(1,1),{speed:105,stride:84,zoom:100,layout:0,rate:3.9,chargeRate:1})
}
test('en02.cjs checked block: 180 combinations',()=>assert.equal(run('en02'),180))
test('heath.cjs result block: 27 layouts, visibility, navigation, dash',()=>{
 const r=run('heath')
 assert.equal(r.steps,12960);assert.equal(r.tested,27)
})
test('agent.cjs: same nine autopilot victories',()=>{
 const stats=run('agent')
 assert(stats.length===9&&stats.every(r=>r.win&&r.ticks<2700&&r.hp>0))
})
test('loot.cjs stats block: 10000 seeds, three sources, rejection, cap and fallback',()=>{
 assert.equal(run('loot').reduce((a,b)=>a+b),10000)
})
test('group.cjs result block: attacks, separation and sparse targets',()=>{
 const result=run('group')
 assert(result.first>100&&result.min>45.99&&result.hits>4)
})
