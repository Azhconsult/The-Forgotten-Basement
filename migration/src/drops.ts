import {spreadRewards} from './casemates/rewards.ts'
import type {Combat,ItemID,DungeonGeometry} from './core'
type Point={x:number,y:number}
export type Kind='coin'|'bomb'|'key'|'heart'|'chest'|'trinket'
export type Drop=Point & {id:string,kind:Kind,n:number,seed:number,item?:ItemID,locked?:boolean,flight?:number,offset?:number,dy?:number,opening?:number,opened?:boolean}
export function stream(seed:number){
 return (n:number)=>{
  seed=(seed+0x9e3779b9)>>>0
  let x=Math.imul(seed^(seed>>>16),0x21f0aaad)
  x=Math.imul(x^(x>>>15),0x735a2d97)
  return Math.floor(((x^(x>>>15))>>>0)*n/4294967296)
 }
}
export function ticket(t:number):Kind|undefined{
 return t<25?'coin':t<43?'bomb':t<61?'key':t<77?'heart':t<87?'chest':t<91?'trinket':undefined
}
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
export interface Wallet{
 balance():number
 reward(id:string,coins:number,item?:ItemID,apply?:()=>boolean):boolean
}
export const chestPool:ItemID[]=['IT-011','IT-016','IT-022','IT-024','IT-031','IT-101','IT-102','IT-105','IT-109']
export class Drops{
 floor=1
 receipt(room:number,id:string){return this.floor+':'+room+':'+id}
 wallet?:Wallet
 private localCoins=0
 get coins(){return this.wallet?.balance()??this.localCoins}
 message=''
 receive(id:string,coins:number,item?:ItemID,apply?:()=>boolean){
  const ok=this.wallet?this.wallet.reward(id,coins,item,apply):this.localCoins+coins>=0&&(!apply||apply())
  if(ok&&!this.wallet)this.localCoins+=coins
  if(ok&&item==='IT-104')this.keys+=2
  this.message=ok?'':'Проверьте место в сумке и доступ к сохранениям'
  return ok
 }
 rooms=new Map<number,Drop[]>()
 bombs=1
 keys=1
 fights=0
 bombOffered=false
 list(id:number){
  if(!this.rooms.has(id))this.rooms.set(id,[])
  return this.rooms.get(id)!
 }
 add(room:number,id:string,kind:Kind,n:number,seed:number,p:Point){
  if(n>1&&['coin','key','bomb'].includes(kind)){
   let first:Drop|undefined
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,dx=Math.round(36*Math.cos(a)),dy=Math.round(29*Math.sin(a))
    const part=this.add(room,id+'/'+i,kind,1,seed+i,{x:p.x+dx,y:p.y+dy})
    part.flight=22;part.offset=dx;part.dy=dy;first??=part
   }
   return first!
  }
  const d:Drop={id,kind,n,seed,x:p.x,y:p.y}
  if(kind==='chest')d.locked=true
  if(kind==='trinket')d.item='IT-901'
  this.list(room).push(d)
  if(kind==='bomb')this.bombOffered=true
  return d
 }
 clear(id:number,seed:number,p:Point,needKey=false){
  const list=this.list(id)
  if(this.paid.has(id))return
  this.paid.add(id)
  const roll=stream(seed^0x15d003)
  this.fights++
  const reserve=this.fights===3&&!this.bombs&&!this.bombOffered
  const result=ticket(roll(87))
  const kind=reserve?'bomb':needKey&&!this.keys?'key':result??'coin'
  this.add(id,'clear',kind,kind==='heart'&&!roll(4)?.5:1,roll(2**32),p)
 }
 private paid=new Set<number>()
 open(d:Drop){
  if(d.kind==='chest'&&d.locked&&!this.keys&&!d.opened&&!d.opening)this.message='Нужен ключ'
  if(d.kind!=='chest'||d.opened||d.opening||d.locked&&!this.keys)return false
  if(d.locked)this.keys--
  this.message="";d.opening=1
  return true
 }
 tick(room:number,space?:DungeonGeometry){
  for(const d of [...this.list(room)]){
   if(d.flight)d.flight--
   if(!d.opening||++d.opening<25)continue
   d.opening=0;d.opened=true
   const roll=stream(d.seed^0x16d003),t=roll(100)
   const first=this.list(room).length
   const give=(k:Kind,n:number,dx:number)=>{
    if(n>1){
     for(let i=0;i<n;i++){
      const a=(i+.5)*Math.PI*2/n+.42,x=Math.round(56*Math.cos(a)),y=Math.round(44*Math.sin(a))
      const q=this.add(room,d.id+'/'+k+'/'+i,k,1,roll(2**32),{x:d.x+x,y:d.y+y})
      q.flight=22;q.offset=x;q.dy=y
     }
     return
    }
    const item=this.add(room,d.id+'/'+k,k,n,roll(2**32),{x:d.x+dx,y:d.y})
    item.flight=22;item.offset=dx
    if(k==='trinket')item.item=chestPool[roll(chestPool.length)]
   }
   give('coin',d.id==='trial'?4+roll(3):2+roll(4),-48)
   give(t<6?'trinket':t<45?'bomb':t<85?'key':'heart',1,48)
   if(space?.theme)spreadRewards(space,d,this.list(room).slice(first))
  }
 }
 take(game:Combat,d:Drop,room:number){
  if(d.kind==='heart')return game.healDrop(d.n)
  if(d.kind==='coin')return this.receive(this.receipt(room,d.id),d.n)
  else if(d.kind==='key')this.keys+=d.n
  else if(d.kind==='bomb')this.bombs+=d.n
  else if(d.item)return this.receive(this.receipt(room,d.id),0,d.item,()=>game.inventory().owned.includes(d.item!)||game.grantDrop(d.item!))
  else return false
  return true
 }
 collect(room:number,game:Combat,manual=false){
  const {p,health}=game.snapshot()
  if(health.dead)return
  const list=this.list(room)
  const candidates=list.filter(d=>!d.flight&&(manual?!!d.item||d.kind==='chest':d.kind!=='chest')&&distance(p,d)<=(manual?54:28))
  if(manual)candidates.sort((a,b)=>distance(a,p)-distance(b,p))
  for(const d of candidates){
   if(d.kind==='chest'&&this.open(d))return true
   if(this.take(game,d,room)){list.splice(list.indexOf(d),1);if(manual)return true}
  }
 }
}
const colors={coin:'#ffd461',bomb:'#8998a1',heart:'#ef5656',key:'#ffc363',chest:'#b76f39',trinket:'#72daca'}
const masks={coin:['01110','11211','11211','11211','01110'],heart:['0110110','1111111','1111111','0111110','0011100','0001000'],bomb:['000012','000110','011110','112111','111111','011110'],key:['0111000','1101100','0111000','0011111','0000101'],chest:['0111110','1111111','2222222','1112111','1111111'],trinket:['0001000','0111110','1122211','0111110','0001000']}
let prisonAtlas:HTMLImageElement|undefined
let treasury:HTMLImageElement
export function setPrisonAtlas(image:HTMLImageElement,second:HTMLImageElement){prisonAtlas=image;treasury=second}
export function lock(c:CanvasRenderingContext2D,x:number,y:number){
 if(prisonAtlas)c.drawImage(prisonAtlas,192,0,64,64,x-18,y-18,36,36)
}
export function icon(c:CanvasRenderingContext2D,k:Kind,x:number,y:number,z=3){
 const slot=['coin','key','bomb'].indexOf(k)
 if(prisonAtlas&&slot>=0&&z>1.8){
  const size=z*10
  c.drawImage(prisonAtlas,slot*64,0,64,64,x-size/2,y-size/2,size,size);return
 }
 const m=masks[k]
 for(const outline of [true,false])m.forEach((row,j)=>[...row].forEach((v,i)=>{
  if(v==='0')return
  const a=outline?1:0
  c.fillStyle=outline?'#201720':v==='2'?'#fff5b4':colors[k]
  c.fillRect(Math.round(x+(i-row.length/2)*z)-a,Math.round(y+(j-m.length/2)*z)-a,z+a*2,z+a*2)
 }))
}
export function drawDrops(c:CanvasRenderingContext2D,drops:Drops){
 c.fillStyle='#151319db';c.fillRect(10,34,170,23)
 ;([['coin',drops.coins],['key',drops.keys],['bomb',drops.bombs]] as const).forEach(([k,n],i)=>{
  icon(c,k,24+56*i,45,1.7);c.fillStyle='#ffeaca';c.font='bold 14px system-ui';c.fillText(String(n),36+56*i,50)
 })
}

export function drawDrop(c:CanvasRenderingContext2D,d:Drop){
 if(d.kind!=='chest')return icon(c,d.kind,d.x,d.y,d.kind==="key"||d.kind==="bomb"?4.6:3)
 const frame=d.opened?3:d.opening?d.opening<9?1:2:d.locked?0:1
 c.drawImage(treasury,frame*64,0,64,64,d.x-32,d.y-43,64,64)
}
