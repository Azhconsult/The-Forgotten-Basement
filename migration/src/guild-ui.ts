import {races} from './c10/roster.js'
import {items,slots,trades,titles,ranks,recipes,count,reason,type Trade,type Item,type Slot,type State} from './guild'
import {places,type Place} from './town'
import type {TownArt} from './town-art'
import css from './guild.css?inline'
const ico=(n:number)=>'<span class="ico" style="background-position:'+((n%4)*100/3)+'% '+(Math.floor(n/4)*100/3)+'%"></span>'
const coin=(n:number)=>'<span class="cash">'+n+ico(12)+'</span>'
const btn=(a:string,t:string,cls='')=>'<button type="button" class="'+cls+'" data-do="'+a+'">'+t+'</button>'
const story='В Зале странников ждут медь для печати Оплота. Бран покажет, где искать руду. У Мирона найдутся инструменты, а Торвин научит работать у наковальни.'
import {discoveries} from './chronicle'
import {styles,talents} from './loadouts'
const controls=[['B','bag','Сумка',9],['C','hero','Персонаж',6],['P','jobs','Профессии',11],['L','log','Журнал заданий',8]] as const
const assets=[new URL('../art/guild/items.png?no-inline',import.meta.url),new URL('../art/guild/metal.svg',import.meta.url),new URL('../art/guild/parchment.svg',import.meta.url)]
export class GuildUI{
 root=document.createElement('div')
 panel=''
 bag=false
 expanded=true
 index=0
 amount=1
 tab:Trade='smithing'
 private timeout=0
 private src=''
 node(id:string){return this.root.querySelector<HTMLElement>('#'+id)!}
 constructor(public s:State,private art:TownArt,private send:(a:string)=>void){
  const style=document.createElement('style');style.textContent=css.replace('var(--atlas)','url("'+assets[0].href+'")');document.head.append(style)
  const r=this.root;r.id='guild'
  ;['frame','paper'].forEach((key,i)=>r.style.setProperty('--'+key,'url("'+assets[i+1].href+'")'))
  r.innerHTML='<div class="hot">'+controls.map(([k,a,t,i])=>'<button data-tip="'+t+'" data-do="'+a+'">'+ico(i)+'<b>'+k+'</b></button>').join('')+'</div><div id="track"></div><button id="action" data-do="use"></button><div class="pane" hidden id="pane"></div><div class="tray" hidden id="tray"></div><div class="bar" id="work" hidden></div><div id="notice" hidden></div><div id="tip" hidden></div>'
  document.getElementById('play')!.append(r)
  const hit=(e:Event,selector:string)=>(e.target as HTMLElement).closest<HTMLElement>(selector)
  r.onclick=e=>{const a=hit(e,'[data-do]')?.dataset.do;if(a)this.send(a)}
  r.oncontextmenu=e=>{e.preventDefault();const a=hit(e,'[data-alt]')?.dataset.alt;if(a)this.send(a)}
  r.ondragstart=e=>{this.src=hit(e,'[data-cell]')?.dataset.cell||'';e.dataTransfer?.setData('text/plain',this.src)}
  r.ondragover=e=>{if(this.src)e.preventDefault()}
  r.ondrop=e=>{e.preventDefault();const to=hit(e,'[data-cell]')?.dataset.cell;if(to&&this.src)this.send('move '+this.src+' '+to);this.src=''}
  r.ondragend=()=>this.src=''
  const tip=this.node('tip')
  r.onpointermove=e=>{
   const t=hit(e,'[data-tip]')?.dataset.tip;tip.hidden=!t;if(!t)return
   const b=r.getBoundingClientRect();tip.textContent=t
   tip.style.left=Math.max(2,Math.min(e.clientX-b.left+12,b.width-tip.offsetWidth-5))+'px'
   tip.style.top=Math.max(0,e.clientY-b.top-tip.offsetHeight-10)+'px'
  }
  r.onpointerout=()=>tip.hidden=true
 }
 tell(t:string){
  const el=this.node('notice');el.textContent=t;el.hidden=false
  clearTimeout(this.timeout);this.timeout=window.setTimeout(()=>el.hidden=true,3200)
 }
 toggle(a:string){
  if(a==='bag')this.bag=!this.bag
  else if(a==='escape'){if(this.panel)this.panel='';else this.bag=false}
  else this.panel=this.panel===a?'':a
 }
 slot(key:string,item?:Item|null){
  const bag=!isNaN(+key),n=item&&bag?count(this.s,item):0
  const info=item?items[item]:null
  const tip=info?info.name+'&#10;'+(info.slot?slots[info.slot]+' · ПКМ — '+(bag?'надеть':'снять'):item?.startsWith('IT-')?'Реликвия коллекции':'Материал')+(info.price?'&#10;Продажа — '+(info.slot?info.price:info.price/2)+' мон.':''):'Свободно'
  return '<button class="slot" draggable="'+!!item+'" data-cell="'+key+'" data-tip="'+tip+'" data-alt="'+(item?(bag?'equip '+item:'remove '+key):'')+'">'+(item?.startsWith('IT-')?'<img style="width:92%;pointer-events:none" src="'+this.art.badge(item)+'">':info?ico(info.icon):'')+(n?'<b>'+n+'</b>':'')+'</button>'
 }
 render(at:boolean,hint:string){
  const s=this.s,p=this.panel,tr=this.node('tray'),el=this.node('pane')
  this.node('tip').hidden=true
  tr.hidden=!this.bag;el.hidden=!p
  if(this.bag)tr.innerHTML='<div class="title">Сумка '+coin(s.coins)+(s.cityBombs?' · Q × '+s.cityBombs:'')+btn('bag','×','close')+'</div><div class="grid">'+s.cells.map((i,n)=>this.slot(String(n),i)).join('')+'</div><div class="muted">ПКМ — надеть. Перетащите предмет в ячейку или на героя.</div>'
  if(!p)return
  const portrait=['mining','smithing','vendor','courier','keeper'].includes(p)
  const title=portrait?places[p as Place].name:controls.find(a=>a[1]===p)?.[2]
  let html='<div class="title">'+(portrait?'<img src="'+this.art.portrait(p)+'">':'')+title+btn('escape','×','close')+'</div>'
  el.classList.toggle('wide',p==='jobs'||p==='log')
  if(p==='hero'){
   const cuts:Record<string,string>={auto:'По комплекту',base:'Короткая туника',guard:'Латные пластины',ranger:'Разрезной подол',sage:'Мантия'}
   const choice=this.art.player?btn('heroes',races[s.model>>1]+' · '+(s.model%2?'Ж':'М')+' · Выбрать'):''
   const wear=(k:Slot)=>this.slot(k,s.wear[k])+slots[k]
   html+='<div class="doll"><div>'+wear('armor')+wear('coat')+wear('back')+'</div><canvas id="figure" width="128" height="140"></canvas><div>'+wear('weapon')+wear('tool')+'</div></div><div class="flex">'+choice+btn('fit',s.fit==='human'?'Классический тролль':'Классический тролль · вернуться')+btn('bag','Сумка · B')+'</div><div class="flex">'+btn('style','Класс · '+styles[s.style][0])+btn('cut','Крой · '+cuts[s.cut])+'</div><p>'+talents[s.style]+'</p><p class="muted">Перетащите предмет из сумки. ПКМ по надетому предмету — снять.</p>'
  }else if(p==='jobs'){
   const r=recipes[this.index],k=this.tab,level=s.skills[k],cap=ranks[s.rank[k]]
   html+='<div class="flex">'+(['smithing','mining'] as const).map(a=>btn('tab '+a,trades[a]+(a===k?' •':''),'tab')).join('')+'</div>'
   html+='<div class="bar"><i style="width:'+100*level/cap+'%"></i>'+(level?titles[s.rank[k]]:'Не изучено')+' · '+level+' / '+cap+'</div>'
   if(k==='mining')html+='<div class="row">'+ico(10)+'Добыча меди</div><p>Обучитесь у Брана. Экипируйте кирку и нажмите E у жилы между Браном и наковальней.</p>'+btn('goto ore','К жиле')
   else{
    html+=recipes.map((a,i)=>btn('recipe '+i,ico(items[a.out].icon)+'<span style="color:'+(level<a.level?'#fc7463':level<a.level+5?'#ffab40':level<a.level+15?'#ffe068':'#88da67')+'">'+items[a.out].name+'</span><small>Навык '+a.level+'</small>','row '+(i===this.index?'selected':''))).join('')
    const why=reason(s,k,at,this.index,this.amount)
    html+='<p>'+r.desc+'</p><div class="row">'+ico(items[r.input].icon)+items[r.input].name+' · '+count(s,r.input)+' / '+r.cost*this.amount+'</div><div class="muted">Молот в руке · У наковальни · Навык '+r.level+'</div><div class="reason">'+(why||'Можно изготовить')+'</div><div class="flex">'+btn('minus','−','more')+'<b>'+this.amount+'</b>'+btn('plus','+','more')+btn('craft','Изготовить')+btn('all','Изготовить всё')+'</div>'
   }
  }else if(p==='vendor'){
   html+='<div class="flex">Инструменты '+coin(s.coins)+'</div>'
   for(const i of ['pickaxe','hammer'] as const)html+=btn('buy '+i,ico(items[i].icon)+items[i].name+coin(items[i].price),'row')
   html+=btn('charge','Бомба · Q ('+s.cityBombs+'/3)'+coin(3),'row')
   html+='<h3>Продать из сумки</h3>'
   const sale=s.cells.filter((i):i is Item=>!!i&&!!items[i].price)
   html+=sale.map(i=>btn('sell '+i,ico(items[i].icon)+items[i].name+' × '+count(s,i)+coin(items[i].price/(items[i].slot?1:2)),'row')).join('')||'<p class="muted">Нет товаров для продажи.</p>'
   html+=btn('bag','Сумка · B')
  }else if(p==='mining'||p==='smithing'){
   html+='<h3>'+trades[p]+' · '+s.skills[p]+' / '+ranks[s.rank[p]]+'</h3>'
   ranks.forEach((v,i)=>{
    const learned=s.skills[p]&&i<=s.rank[p],next=i===(s.skills[p]?s.rank[p]+1:0)
    html+='<div class="row">'+ico(p==='mining'?10:11)+'<div>'+titles[i]+' · до '+v+'<br><small>'+(learned?'Изучено':i?'Навык '+(ranks[i-1]-25)+' · 10 мон.':'Без требований · бесплатно')+'</small></div></div>'
    if(next)html+=btn('learn',i?'Повысить ранг':'Изучить')
   })
  }else{
   const active=s.quest==='active'
   if(p==='log'&&!active)html+='<div class="paper">'+(s.quest==='complete'?'«Медная печать» выполнена.':'Нет принятых заданий. Поговорите с Раданом у южных ворот.')+'</div>'
   else{
    if(p==='log')html+=btn('details',ico(8)+'Медная печать · '+Math.min(1,count(s,'ingot'))+'/1','row selected')
    if(p!=='log'||this.expanded)html+='<div class="paper"><h2>Медная печать</h2><p>'+story+'</p><h3>Цель</h3>Передайте слиток Эдрику в Зале странников.<div class="row" style="color:#ffdc88">'+ico(3)+'Медный слиток · '+Math.min(1,count(s,'ingot'))+' / 1</div><h3>Награда</h3><div class="row" style="color:#ffdc88">'+ico(14)+'Хранитель печати '+coin(10)+'</div></div>'
    if(active)html+='<p>'+hint+'</p>'
   }
   if(s.quest==='available'&&p==='courier')html+='<div class="flex">'+btn('accept','Принять')+btn('escape','Отклонить')+'</div>'
   else if(active&&p==='keeper')html+=btn('deliver','Завершить задание')
   else if(s.quest==='complete'&&p!=='log')html+='<p>Спасибо за помощь, хранитель!</p>'
   else if(active)html+=btn('go','К цели')
  }
  if(p==='log'){
   const found=discoveries(s.ledger)
   html+='<h3>Летопись экспедиций</h3>'
   for(const region of ['prison','garden'] as const){
    const row=s.ledger[region]
    const champions=row.reduce((n,x)=>n+(x>>1).toString(2).split('1').length-1,0)
    html+='<div class="row">'+(region==='garden'?'Сад':'Тюрьма')+' · '+row.filter(Boolean).length+'/25 · Чемпионы '+champions+'/125</div>'
   }
   html+='<p>Тематические находки · '+found.length+'/13</p><small>'+(found.map(r=>r[1]).join(' · ')||'Победите босса и вернитесь через проход.')+'</small><p class="muted">На время разработки все предметы доступны в обоих подземельях.</p>'
  }
  el.innerHTML=html
  if(p==='hero'){
   const c=(this.node('figure') as HTMLCanvasElement).getContext('2d')!
   c.translate(64,123);c.scale(1.13,1.13);this.art.hero(c,s)
  }
 }
}
