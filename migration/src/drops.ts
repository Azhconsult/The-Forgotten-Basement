import type {Combat,ItemID} from './core'
type Point={x:number,y:number}
export type Kind='coin'|'bomb'|'key'|'heart'|'chest'|'trinket'
export type Drop=Point & {id:string,kind:Kind,n:number,seed:number,item?:ItemID}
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
export class Drops{
 rooms=new Map<number,Drop[]>()
 bombs=1
 keys=1
 coins=0
 fights=0
 bombOffered=false
 list(id:number){
  if(!this.rooms.has(id))this.rooms.set(id,[])
  return this.rooms.get(id)!
 }
 add(room:number,id:string,kind:Kind,n:number,seed:number,p:Point){
  const d:Drop={id,kind,n,seed,x:p.x,y:p.y}
  if(kind==='trinket')d.item='IT-901'
  this.list(room).push(d)
  if(kind==='bomb')this.bombOffered=true
  return d
 }
 clear(id:number,seed:number,p:Point){
  const list=this.list(id)
  if(this.paid.has(id))return
  this.paid.add(id)
  const roll=stream(seed^0x15d003),kind=ticket(roll(++this.fights===1?91:100))
  if(kind)this.add(id,'clear',kind,kind==='coin'?1+roll(3):kind==='heart'&&!roll(4)?1:kind==='heart'?.5:1,roll(2**32),p)
  if(this.fights===3&&!this.bombs&&!this.bombOffered)this.add(id,'reserve','bomb',1,seed,{x:p.x+(list.length?20:0),y:p.y})
 }
 private paid=new Set<number>()
 take(game:Combat,d:Drop){
  if(d.kind==='heart')return game.healDrop(d.n)
  if(d.kind==='coin')this.coins+=d.n
  else if(d.kind==='key')this.keys+=d.n
  else if(d.kind==='bomb')this.bombs+=d.n
  else if(d.item)return game.grantDrop(d.item)
  else return false
  return true
 }
 collect(room:number,game:Combat,manual=false){
  const {p,health}=game.snapshot()
  if(health.dead)return
  const list=this.list(room)
  const candidates=list.filter(d=>manual===!!(d.item||d.kind==='chest')&&distance(p,d)<=(manual?54:28))
  if(manual)candidates.sort((a,b)=>distance(a,p)-distance(b,p))
  for(const d of candidates){
   if(this.take(game,d)){list.splice(list.indexOf(d),1);if(manual)return true}
  }
 }
}
const colors={coin:'#ffd461',bomb:'#8998a1',heart:'#ef5656',key:'#ffc363',chest:'#b76f39',trinket:'#72daca'}
const masks={coin:['01110','11211','11211','11211','01110'],heart:['0110110','1111111','1111111','0111110','0011100','0001000'],bomb:['000012','000110','011110','112111','111111','011110'],key:['0111000','1101100','0111000','0011111','0000101'],chest:['0111110','1111111','2222222','1112111','1111111'],trinket:['0001000','0111110','1122211','0111110','0001000']}
export function icon(c:CanvasRenderingContext2D,k:Kind,x:number,y:number,z=3){
 const m=masks[k]
 for(const outline of [true,false])m.forEach((row,j)=>[...row].forEach((v,i)=>{
  if(v==='0')return
  const a=outline?1:0
  c.fillStyle=outline?'#201720':v==='2'?'#fff5b4':colors[k]
  c.fillRect(Math.round(x+(i-row.length/2)*z)-a,Math.round(y+(j-m.length/2)*z)-a,z+a*2,z+a*2)
 }))
}
export function drawDrops(c:CanvasRenderingContext2D,drops:Drops){
 c.fillStyle='#151319db';c.fillRect(46,57,171,26)
 ;([['coin',drops.coins],['key',drops.keys],['bomb',drops.bombs]] as const).forEach(([k,n],i)=>{
  icon(c,k,61+56*i,70,2);c.fillStyle='#ffeaca';c.font='bold 14px system-ui';c.fillText(String(n),74+56*i,75)
 })
}
