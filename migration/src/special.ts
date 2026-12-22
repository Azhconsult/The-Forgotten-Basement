import {distance,icon,stream,type Drops} from './drops.ts'
import type {Combat,ItemID} from './core'
import type {DungeonRoom} from './dungeon-core'

type Offer={x:number,y:number,item?:ItemID,resource?:'key'|'bomb'|'scarlet',price:number,sold?:boolean}
export class Special{
 stock=new Map<number,Offer[]>()
 red=0
 enter(r:DungeonRoom,d:Drops,game:Combat){
  if(this.stock.has(r.id))return
  const offers:Offer[]=[],roll=stream(r.seed^2203)
  this.stock.set(r.id,offers)
  const add=(x:number,item:ItemID,price=0)=>offers.push({x,y:235,item,price})
  const owned=game.inventory().owned
  if(r.type==='SECRET'){
   d.add(r.id,'cache','coin',2+roll(3),r.seed,{x:430,y:270})
   d.add(r.id,'supply',roll(2)?'key':'bomb',1,r.seed,{x:530,y:270})
  }else if(r.type==='SUPER_SECRET'){
   d.add(r.id,'heal','heart',1,r.seed,{x:430,y:270})
   offers.push({x:530,y:270,price:0,resource:'scarlet'})
  }else if(r.type==='ULTRA_SECRET'){
   const pool=game.catalog.filter(i=>(i.pools as string[]).includes('secret')&&i.rarity==='rare'&&!owned.includes(i.id as ItemID))
   if(pool.length)add(480,pool[roll(pool.length)].id as ItemID)
  }else if(r.type==='shop'){
   const pool=game.catalog.filter(i=>(i.pools as string[]).includes('shop')&&!owned.includes(i.id as ItemID))
   const pick=pool[roll(pool.length)]
   if(pick)add(480,pick.id as ItemID,pick.rarity==='rare'?20+roll(6):15)
   offers.push({x:330,y:235,resource:'bomb',price:3+roll(3)},{x:630,y:235,resource:'key',price:3+roll(3)})
  }else if(['altar','choice','curse','exchange','pact'].includes(r.type)){
   const pool:ItemID[]=['IT-011','IT-013','IT-016','IT-031'].filter(i=>!owned.includes(i as ItemID)) as ItemID[]
   for(const x of [386,574])if(pool.length)add(x,pool.splice(roll(pool.length),1)[0])
  }
 }
 use(r:DungeonRoom,d:Drops,game:Combat,radius=55){
  if(!game.canTravel())return false
  const list=this.stock.get(r.id)??[]
  const o=list.find(o=>!o.sold&&distance(o,game.snapshot().p)<radius)
  if(!o)return false
  if(d.coins<o.price){d.message='Недостаточно монет';return true}
  if(o.resource==='scarlet'){this.red++;o.sold=true;return true}
  const item=o.item
  if(item&&game.inventory().owned.includes(item)){d.message='Уже в сборке';return true}
  if(!d.receive(d.receipt(r.id,'offer:'+o.x),-o.price,item,item?()=>game.grantDrop(item):undefined))return true
  if(o.resource==='bomb')d.bombs++
  if(o.resource==='key')d.keys++
  o.sold=true
  if(!o.price)for(const alt of list)alt.sold=true
  return true
 }
 draw(c:CanvasRenderingContext2D,r:DungeonRoom,g:Combat,art?:import('./casemates/art').CasematesArt){
  c.save();c.textAlign='center';c.font='bold 14px system-ui'
  for(const o of this.stock.get(r.id)??[]){
   if(o.sold)continue
   if(o.price){
    if(art)art.label(c,'mint',o.x-11,o.y+27,16)
    else icon(c,'coin',o.x-11,o.y+27,1.6)
    c.lineWidth=3;c.strokeStyle='#281926';c.strokeText(String(o.price),o.x+10,o.y+32)
    c.fillStyle='#ffdc96';c.fillText(String(o.price),o.x+10,o.y+32)
   }
   if(o.item)g.itemIcon(c,o.item,o.x,o.y-9,46)
   else if(art&&o.resource==='key')art.label(c,'silverKey',o.x,o.y-8,30)
   else if(art&&o.resource==='bomb')art.label(c,'bombFuse0',o.x,o.y-8,25)
   else icon(c,o.resource==='scarlet'?'key':o.resource!,o.x,o.y,4)
  }
  c.restore()
 }
}
