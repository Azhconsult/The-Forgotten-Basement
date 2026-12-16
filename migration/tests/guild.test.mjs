import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,valid,equip,remove,deliver,trade,train,reason,finish,count,objective} from '../src/guild.ts'
import {places,path,dist} from '../src/town.ts'
import {maps,passable} from '../src/hub-world.ts'
test('tools, trade, skill and batch requirements without quest',()=>{
 const s=fresh()
 assert(valid(s))
 assert.match(reason(s,'mining',true),/изучите/)
 train(s,'mining');train(s,'smithing')
 trade(s,'pickaxe',true);trade(s,'pickaxe',true)
 assert.equal(s.coins,17)
 equip(s,'pickaxe')
 finish(s,'mining',false);assert.equal(count(s,'ore'),0)
 for(let i=0;i<4;i++)finish(s,'mining',true)
 assert.equal(s.skills.mining,5)
 trade(s,'hammer',true)
 assert.match(reason(s,'smithing',true),/молот/)
 equip(s,'hammer');assert.equal(count(s,'pickaxe'),1)
 assert.match(reason(s,'smithing',true,1),/Требуется/)
 assert.match(reason(s,'smithing',true,0,5),/Нужно/)
 const before=JSON.stringify(s)
 assert.match(finish(s,'smithing',false),/наковальне/)
 assert.equal(JSON.stringify(s),before)
 for(let i=0;i<4;i++)finish(s,'smithing',true)
 assert.equal(s.skills.smithing,5)
 assert.equal(count(s,'ore'),0)
 assert.equal(count(s,'ingot'),4)
 finish(s,'smithing',true,1)
 trade(s,'buckle',false)
 assert.equal(s.coins,17)
 assert.equal(s.quest,'available')
 assert.equal(objective(s,false),'courier')
 s.quest='active';assert.equal(objective(s,false),'lodge')
 deliver(s);deliver(s)
 assert.equal(s.wear.coat,'order');assert.equal(count(s,'ingot'),1)
 assert.equal(s.coins,27);assert(valid(JSON.parse(JSON.stringify(s))))
})
test('promotion requires skill and money; caps and equipment persist',()=>{
 const s=fresh()
 train(s,'mining');train(s,'mining');assert.equal(s.rank.mining,0)
 trade(s,'pickaxe',true);equip(s,'pickaxe')
 for(let j=0;j<90;j++)finish(s,'mining',true)
 assert.equal(s.skills.mining,75);train(s,'mining')
 assert.equal(s.coins,7);assert.equal(s.rank.mining,1)
 for(let j=0;j<100;j++)finish(s,'mining',true)
 train(s,'mining');assert.equal(s.rank.mining,1)
 remove(s,'tool',15);assert.equal(s.cells[15],'pickaxe')
 equip(s,'pickaxe','coat');assert.equal(s.wear.coat,'guard')
 assert(valid(s));s.skills.mining=999;assert(!valid(s))
})
test('all station approaches within interaction distance; stairs and bridge connected',()=>{
 for(const t of Object.values(places)){
  const a=path(t.area,maps[t.area].spawn,t)
  assert(a.length&&dist(a.at(-1),t)<66,t.name)
  assert(a.every(p=>passable(t.area,p)))
 }
})
import {credit,items} from '../src/guild.ts'
test('guild receipt replay, full bag, debit and delivery after reload',()=>{
 const s=fresh()
 assert(credit(s,'a','1:box',4,'IT-901'))
 const t=JSON.parse(JSON.stringify(s))
 assert(!credit(t,'a','1:box',4,'IT-901'))
 assert.equal(t.coins,24);assert.equal(count(t,'IT-901'),1)
 assert(!credit(t,'a','2:shop',-25))
 for(const id of Object.keys(items).filter(k=>k.startsWith('IT-')&&k!=='IT-013')){
  if(t.cells.includes(null))credit(t,'a',id,0,id)
 }
 assert(valid(t));assert(!t.cells.includes(null))
 assert(!credit(t,'a','3:boss',-15,'IT-013'));assert.equal(t.coins,24)
 assert(credit(t,'a','3:coins',2));assert.equal(t.coins,26)
})
