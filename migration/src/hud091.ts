import type {Combat,ItemID} from './core'
import {icon,type Drops} from './drops.ts'
type C=CanvasRenderingContext2D
export function panel(c:C,x:number,y:number,w:number,h:number){
 c.fillStyle='#160f17';c.fillRect(x,y,w,h)
 c.strokeStyle='#815135';c.lineWidth=3;c.strokeRect(x+2,y+2,w-4,h-4)
 c.strokeStyle='#e2ac63';c.lineWidth=1;c.strokeRect(x+4.5,y+4.5,w-9,h-9)
 c.fillStyle='#24202a';c.fillRect(x+7,y+7,w-14,h-14)
 for(const i of [x+5,x+w-6])for(const j of [y+5,y+h-6]){
  c.fillStyle='#9f632f';c.fillRect(i-3,j-3,6,6);c.fillStyle='#ffe2a0';c.fillRect(i-2,j-2,3,3)
 }
}
const labels=['Урон','Темп','Дальность','Полёт','Ходьба']
const show=(n:number)=>Math.round(n*100)+'%'
export class RunHud{
 open=false
 private last?:ItemID
 private delta=''
 private time=0
 private owned=0
 private prev:number[]=[]
 prime(g:Combat){this.owned=g.inventory().owned.length;this.prev=Object.values(g.modifiers())}
 track(g:Combat){
  const inv=g.inventory(),stats=Object.values(g.modifiers())
  if(inv.owned.length>this.owned){
   this.time=220;this.last=inv.owned.at(-1)
   this.delta=stats.map((n,i)=>this.prev[i]!==undefined&&this.prev[i]!==n?labels[i]+' '+show(this.prev[i])+' → '+show(n):'').filter(Boolean).join('   ')
  }else if(this.time)this.time--
  this.owned=inv.owned.length;this.prev=stats
 }
 draw(c:C,g:Combat,d:Drops,art?:import('./casemates/art').CasematesArt){
  const {health:h,rogue:m}=g.snapshot()
  c.save();c.textAlign='left'
  const width=Math.max(227,26+20*(h.maxHP??5)+17*m.cap)
  panel(c,9,7,width,63)
  for(let i=0;i<(h.maxHP??5);i++){
   const x=22+20*i
   const rows=['0110110','1111111','1111111','0111110','0011100','0001000']
   for(let j=0;j<rows.length;j++)for(let k=0;k<7;k++)if(rows[j][k]==='1'){
    c.fillStyle=k+.5>7*(h.hp-i)?'#554052':j<2&&k%4===1?'#fff4cb':j<3?'#ff5257':'#ce2e48'
    c.fillRect(x+k*2.35,20+j*2.35,2.5,2.5)
   }
  }
  for(let i=0;i<m.cap;i++){
   const x=9+width-21-17*i
   c.fillStyle=i<m.mana?'#278fd8':'#3e4253';c.beginPath();c.arc(x,26,6,0,Math.PI*2);c.fill()
   if(i<m.mana){c.fillStyle='#a9f6ff';c.fillRect(x-3,22,4,4)}
  }
  c.fillStyle='#855838';c.fillRect(19,38,width-20,1)
  c.font='bold 15px Georgia'
  ;([['coin',d.coins],['key',d.keys],['bomb',d.bombs]] as const).forEach(([k,n],i)=>{
   if(art)art.label(c,k==='key'?'silverKey':k==='coin'?'mint':'bombFuse0',36+i*69,51,k==='bomb'?16:20)
   else icon(c,k,36+i*69,51,2)
   c.fillStyle='#ffe9b6';c.fillText(String(n),51+i*69,57)
  })
  if(h.shield){c.fillStyle='#a2e8ff';c.fillText('Щит +'+h.shield,248,32)}
  if(this.time&&!this.open&&this.last){
   const item=g.catalog.find(v=>v.id===this.last)
   panel(c,233,449,494,79)
   g.itemIcon(c,this.last,270,488,49)
   c.fillStyle='#ffd38a';c.fillText(item?.name??this.last,306,473,395)
   c.font='14px system-ui';c.fillStyle='#fff0ce';c.fillText(item?.designEffect??g.inventory().notice,306,494,395)
   c.fillStyle='#abdfbe';c.fillText(this.delta||'C · Характеристики и предметы',306,514,395)
  }
  if(this.open){
   c.fillStyle='#07081499';c.fillRect(0,0,960,540)
   panel(c,172,78,616,390)
   c.fillStyle='#fbd691';c.font='bold 23px Georgia';c.fillText('Герой  ·  текущий забег',204,118)
   c.font='15px system-ui';c.fillStyle='#ebd7ba';c.fillText('C / Esc   Закрыть',637,116)
   Object.values(g.modifiers()).forEach((n,i)=>{
    c.fillStyle='#cfb797';c.fillText(labels[i],205,169+32*i)
    c.fillStyle=n>1?'#9ae8ba':n<1?'#f68e77':'#fff0d6';c.fillText(show(n),316,169+32*i)
   })
   c.fillStyle='#e8cc9e';c.fillText('Множители от предметов',204,346)
   const owned=g.inventory().owned
   if(!owned.length)c.fillText('Предметов пока нет',424,173)
   for(const [i,id] of owned.slice(-10).reverse().entries()){
    const item=g.catalog.find(v=>v.id===id)
    g.itemIcon(c,id,422,161+29*i,28);c.fillStyle='#ffe2ad';c.font='bold 13px system-ui'
    c.fillText(item?.name??id,444,157+29*i,308);c.fillStyle='#bfcebf';c.font='12px system-ui'
    c.fillText(item?.designEffect??'',444,170+29*i,308)
   }
   c.fillStyle='#e7d6ba';c.fillText('Последние 10 из '+owned.length,205,410)
  }
  c.restore()
 }
}
