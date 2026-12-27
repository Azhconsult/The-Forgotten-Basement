import sheet from '../../art/bestiary/game/frames.json' with {type:'json'}
import {families,pool,tips} from '../bestiary/catalog.js'
import rim from '../../art/casemates/rim/frames.json'
import thresholds from '../../art/casemates/thresholds/frames.json'
import type {Expedition} from '../run'
import fx from '../../art/casemates/fx/frames.json'
import {dungeon} from '../dungeon-core'
import {templates} from './templates'
import {arrange} from './layouts'
import {themeFor} from './theme'
import {buildFootprints,geometryFor} from '../dungeon-footprints.js'
import type {CasematesArt} from './art'
import atlas from '../../art/casemates/manifest.json'
import type {DungeonGeometry} from '../core'
const query=new URLSearchParams(location.search)
export const reviewMode=query.has('casemates')||document.documentElement.hasAttribute('data-casemates')
const roll=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const types:Record<string,string>={start:'Старт',fight:'Обычный зал',long:'Узкий зал',double:'Двойной зал',bend:'Г-образный зал',quad:'Четыре секции',hazard:'Зал шипов и кнопок',treasure:'Сокровищница',shop:'Магазин',trial:'Испытание',boss:'Босс',gate0:'Вход к боссу · сверху',gate1:'Вход к боссу · справа',gate2:'Вход к боссу · снизу',gate3:'Вход к боссу · слева',SECRET:'Тайник',SUPER_SECRET:'Дальний тайник',ULTRA_SECRET:'Алый алтарь',altar:'Алтарь',pact:'Сделка',choice:'Выбор',exchange:'Обмен',curse:'Проклятие'}
const tests:Record<string,string>={caps:'Грибы',crate:'Ящик',bones:'Кости',urn:'Тонкая урна',stool:'Табурет',stone:'Камень',amber:'Кристалл',slab:'Плита',jar:'Кувшин',pier:'Колонна',pit:'Яма',barrel:'Взрывная бочка',sac:'Споровый мешок',poison:'Ядовитая лужа',rot:'Заражение',fire:'Жаровня',spike:'Шипы',plate:'Кнопка'}
for(const [id,title] of Object.entries(templates))types['plan-'+id]='Схема · '+title
for(const [id,title] of Object.entries(tests))types['prop-'+id]=title
function find(seed:number,kind:string,depth:number){
 if(!kind)return seed
 for(let n=0;n<1000;n++){
  const floor=(seed+(depth-1)*0x9e3779b9)>>>0,m=dungeon(floor,1,0)
  const layout=buildFootprints(m,floor,{composite:true})
  if(kind.startsWith('gate')){
   const from=m.rooms[m.boss].doors[0]
   if(m.boss-from===[-13,1,13,-1][Number(kind[4])])return seed
  }else if(kind.startsWith('prop-')||kind.startsWith('plan-')){
   const fights=Object.values(layout.rooms).filter(q=>m.rooms[q.anchor].type==='fight')
   const danger=fights.sort((a,b)=>Number(!!(b as DungeonGeometry).puzzle)-Number(!!(a as DungeonGeometry).puzzle)||m.rooms[a.anchor].seed-m.rooms[b.anchor].seed).slice(0,themeFor({region:'prison',depth})!.dangerRooms)
   for(const q of fights){
    const g={...geometryFor(layout,m,q.anchor),hazard:danger.includes(q)} as DungeonGeometry
    const plan=arrange(g)
    if(kind.startsWith('plan-')){
     if(plan.architecture?.name===kind.slice(5))return seed
     continue
    }
    if(plan.blocks.some(b=>b.art===kind.slice(5))||plan.tiles.some(t=>t.kind===kind.slice(5)))return seed
   }
  }else if(Object.values(layout.rooms).some(q=>{
   const type=m.rooms[q.anchor].type
   if(kind==='fight')return type==='fight'&&q.cells.length===1&&!(q as DungeonGeometry).puzzle
   return kind==='hazard'&&(q as DungeonGeometry).puzzle||(q as Partial<DungeonGeometry>).form===kind||type===kind
  }))return seed
  seed=(seed+1)>>>0
 }
 throw Error('Нет подходящей комнаты в диапазоне')
}
export function installReview(art:CasematesArt,load:()=>Promise<void>,pause:(v:boolean)=>void,launch:(seed:number,kind:string,depth:number)=>void,active:()=>Expedition|undefined){
 const dialog=document.createElement('dialog'),button=document.createElement('button')
 dialog.id='cellMenu';button.id='cellButton';button.textContent='Казематы · F8'
 document.querySelector('nav')!.prepend(button)
 document.body.append(dialog)
 dialog.innerHTML=`<button id="cellClose" aria-label="Закрыть">×</button>
 <small>THE FORGOTTEN BASEMENT　 /　 I — II</small>
 <h2>Грибные казематы</h2><p></p>
 <div><label>Seed <input type="number" min="0" max="4294967295" step="1" required></label>
 <button id="random">Случайный</button></div>
 <button id="goRun">Новый забег</button>
 <button id="islands">Острова реликвий · бой</button> <button id="explore">Осмотр и полёт</button>
 <fieldset id="cenPanel"><legend>Бестиарий · отдельный бой</legend>
 <div><img alt="">
 <select id="cenPick" aria-label="Противник"></select>
 <button id="cenFight">В бой</button><span id="cenHint"></span></div></fieldset>
 <div id="packs"><button data-pack="volume">Паук, муха и черви</button><button data-pack="swarm">Рой мушек</button>
 <button data-pack="rats">Крысы и мушки</button><button data-pack="worms">Четыре прыгуна</button>
 <button data-pack="shots">Стрелки</button></div>
 <details><summary>Отладка комнат и объектов</summary>
 <fieldset id="supplies" hidden><legend>Текущий тестовый забег</legend>
 <button id="grantKeys">+50 ключей</button><button id="grantBombs">+50 бомб</button>
 <button id="freeMana" aria-pressed="false">∞ Мана</button>
 <label>Скорость <select id="runSpeed"><option value="1">×1</option><option value="1.5">×1,5</option><option value="2">×2</option><option value="3">×3</option></select></label>
 <p id="balance"></p><button id="resumeRun">Продолжить забег</button></fieldset>
 <select id="cellDepth"><option value="1">Этаж I</option><option value="2">Этаж II</option></select>
 <select id="cellKind"></select><button id="goRoom">Открыть</button>
 <p>Если нужной формы нет, игра подберёт ближайший seed и покажет его в заголовке. Выдаются ресурсы для проверки. Награды не переносятся в город.</p>
 <button id="viewSheets">Все спрайты</button><section hidden></section>
 </details>`
 const get=(id:string)=>dialog.querySelector<HTMLButtonElement>('#'+id)!
 const field=dialog.querySelector('input')!,details=dialog.querySelector('details')!,message=dialog.querySelector('p')!
 const kind=dialog.querySelector<HTMLSelectElement>('#cellKind')!,depth=dialog.querySelector<HTMLSelectElement>('#cellDepth')!
 for(const [k,v] of Object.entries(types))kind.add(new Option(v,k))
 field.value=String(query.has('seed')?Number(query.get('seed'))>>>0:roll())
 let finished=false
 const pick=dialog.querySelector<HTMLSelectElement>('#cenPick')!
 families.forEach((family,i)=>{
  const choices=document.createElement('optgroup')
  choices.label=family
  for(const s of pool)if(s.family===i+1)choices.append(new Option(family+' · '+s.name,s.id))
  pick.append(choices)
 })
 const icon=dialog.querySelector<HTMLImageElement>('#cenPanel img')!
 const portrait=document.createElement('canvas').getContext('2d')!
 portrait.canvas.width=portrait.canvas.height=112
 const updatePick=()=>{
  const s=pool.find(v=>v.id===pick.value)!
  get('cenHint').textContent=tips[s.skill as keyof typeof tips]
  const atlas=art.pages.at(-2)
  if(!atlas||icon.dataset.id===pick.value)return
  const [x,y,w,h]=sheet.frames[(s.art??pick.value) as keyof typeof sheet.frames][0]
  const z=100/Math.max(w,h)
  portrait.clearRect(0,0,112,112)
  portrait.drawImage(atlas,x,y,w,h,56-w*z/2,56-h*z/2,w*z,h*z)
  icon.src=portrait.canvas.toDataURL();icon.dataset.id=pick.value
 }
 pick.onchange=updatePick
 const start=async(inspect=false,explore=false,enemy='')=>{
  if(!field.reportValidity())return
  const room=enemy||(inspect?kind.value:''),d=enemy==='pack-shots'?2:enemy.startsWith('pack-')?1:enemy?Number(pool.find(s=>s.id===enemy)!.floor):inspect?Number(depth.value):1
  try{
   const seed=find(Number(field.value)>>>0,enemy?'fight':room,d)
   field.value=String(seed)
   await load()
   finished=false;get("cellClose").hidden=false;dialog.close();launch(seed,explore?'explore':room,d)
  }catch(e){document.documentElement.removeAttribute('data-loading');message.textContent=String(e);if(!dialog.open)dialog.showModal()}
 }
 const tools=get('supplies'),speed=dialog.querySelector<HTMLSelectElement>('#runSpeed')!
 const sync=()=>{
  const r=active(),testing=r?.testing
  tools.hidden=finished||!testing||!r||r.game.snapshot().health.dead
  if(!testing||!r)return
  get('balance').textContent='Ключи '+r.drops.keys+' · Бомбы '+r.drops.bombs+' · Мана '+(testing.unlimited?'без ограничений':'обычная')
  get('freeMana').setAttribute('aria-pressed',String(testing.unlimited))
  speed.value=String(testing.pace)
 }
 const change=(fn:(r:Expedition)=>void)=>{
  const r=active()
  if(!r?.testing||finished)return
  fn(r);sync()
 }
 get('grantKeys').onclick=()=>change(r=>r.drops.keys+=50)
 get('grantBombs').onclick=()=>change(r=>r.drops.bombs+=50)
 get('freeMana').onclick=()=>change(r=>{
  r.testing!.unlimited=!r.testing!.unlimited
  if(r.testing!.unlimited)r.game.fillMana()
 })
 speed.onchange=()=>change(r=>r.testing!.pace=Number(speed.value))
 get('resumeRun').onclick=()=>{dialog.close();pause(false)}
 const show=(debug=false)=>{
  sync();updatePick()
  pause(true);details.hidden=false;details.open=debug
  if(!finished)message.textContent='Пройдите два этажа и победите обоих боссов. Повторите забег с тем же seed или выберите случайный.'
  if(!dialog.open)dialog.showModal()
 }
 button.onclick=()=>show(!!active()?.testing)
 get('random').onclick=()=>{field.value=String(roll())}
 get('goRun').onclick=()=>void start()
 for(const id of ['islands','explore'])get(id).onclick=()=>{
  kind.value='plan-reliquary'
  void start(true,id==='explore')
 }
 for(const button of dialog.querySelectorAll<HTMLButtonElement>('[data-pack]'))
  button.onclick=()=>void start(true,false,'pack-'+button.dataset.pack)
 get('cenFight').onclick=()=>void start(true,false,pick.value)
 get('goRoom').onclick=()=>void start(true)
 dialog.oncancel=e=>{if(finished)e.preventDefault();else pause(false)}
 get('cellClose').onclick=()=>{if(!finished){dialog.close();pause(false)}}
 get('viewSheets').onclick=async()=>{
  await load()
  const section=dialog.querySelector('section')!
  section.hidden=!section.hidden
  if(section.childElementCount)return
  const frames={...atlas.frames,...fx,...thresholds,...rim}
  for(const key of Object.keys(frames)){
   const tile=document.createElement('figure'),cv=document.createElement('canvas'),cap=document.createElement('figcaption')
   cv.width=cv.height=112;cap.textContent=key
   const c=cv.getContext('2d')!,{rect:[,,w,h]}=frames[key as keyof typeof frames]
   art.label(c,key,56,56,106*Math.min(1,w/h))
   tile.append(cv,cap);section.append(tile)
  }
 }
 return {get open(){return dialog.open},show,start,finish(seed:number,count:number,rooms:number,coins:number,debug:boolean){
  finished=true;field.value=String(seed)
  message.textContent=debug?'Проверка боя завершена.':'Оба этажа пройдены! Побеждено боссов — '+count+'. Зачищено залов — '+rooms+'. Монет в кошельке — '+coins+'.'
  get('cellClose').hidden=true
  show(debug)
 }}
}
