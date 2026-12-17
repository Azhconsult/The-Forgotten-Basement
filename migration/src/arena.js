import {Guardian} from './guardian.js'
import {selectBoss} from './boss-pool.js'
import {ATTACKS} from '../art/dungeon-003/guardian/boss-rules.mjs'
import {paintDungeonLarge} from './dungeon-large-art.js'
import {sporeFrame} from './spore.js'
import {ArenaTimeline,previousPoseTick,nextPoseTick} from './arena-timeline.js'

export function roster(){
 const all=[]
 for(const region of ['prison','garden'])for(let depth=1;depth<=5;depth++){
  const group=Array(5)
  for(let seed=0;seed<2000&&group.includes(undefined);seed++){
   const v=selectBoss(seed,region,depth)
   if(!v.rank)group[v.id]={name:v.name,region,depth,seed}
  }
  all.push(...group)
 }
 const mobs={rat:'Крыса',bird:'Грач',cap:'Гриб-стрелок',puff:'Взрывной гриб',runner:'Гриб-бегун',nest:'Грибница',gnat:'Мошка',jailer:'Надзиратель',EN02:'Волк',EN04:'Паук',EN01:'Кабан',EN03:'Лучник'}
 return all.concat(Object.entries(mobs).map(([type,name])=>({type,name})))
}
export async function startArena(textures,create,version){
 document.title='Стенд врагов · The Forgotten Basement'
 const main=document.querySelector('main')
 main.innerHTML=`<style>
 body{background:radial-gradient(ellipse at 30% 0%,#322934,#15151d 74%);color:#ede2cb}
 main{width:min(1210px,96vw);padding:3vh 0}
 .desk{display:grid;grid-template-columns:minmax(0,1fr) 265px;gap:18px}
 .desk canvas{width:100%;height:auto;display:block;image-rendering:auto;cursor:crosshair}
 .well,aside{background:#211e28;border:1px solid #816042;box-shadow:0 6px 25px #0004}
 aside{padding:18px;display:grid;gap:12px;align-content:start}
 aside label{display:grid;color:#c7af91;font-size:13px}
 aside select,aside button{width:100%;min-width:0}
 .desk button,select{background:#322e39;border-color:#625361;padding:9px}
 .desk button.on,#summon{background:#8c442c;border-color:#e79c55;color:#fff4d7}
 .desk button:hover{border-color:#ffca81}
 .bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px}
 .bar select{width:auto}.bar output{margin-left:auto;font:14px monospace}
 .top{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
 a{color:#ecc180}h1{font-size:30px}
 h2{font:23px Georgia;color:#ffdd9e;margin:0}
 .tag{font:12px system-ui;letter-spacing:.13em;color:#d9af75}
 .compass{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
 .compass button{font-size:19px;padding:4px}
 .compass span{place-self:center;color:#e3b06d}
 p{font-size:14px;line-height:1.55;color:#c6bbba;margin:12px 0}
 @media(max-width:850px){.desk{grid-template-columns:1fr}aside{grid-template-columns:1fr 1fr}.bar output{margin:0}.top h1{font-size:23px}}
 </style><div class="top"><div><div class="tag">THE FORGOTTEN BASEMENT　 /　 TECH ${version}</div><h1>Стенд врагов</h1></div><a id="back" href="${location.pathname}">← В игру</a></div>
 <div class="desk"><section><div class="well"><div class="bar"><h2 id="who">Загрузка…</h2><output id="where"></output></div>
 <canvas width="960" height="540" aria-label="Арена"></canvas>
 <div class="bar"><button id="pauseBtn">Пауза</button><button id="prev" title="Предыдущий кадр (←)">Кадр −</button><button id="next" title="Следующий кадр (→)">Кадр +</button>
 <select aria-label="Скорость" id="speed"><option value=".25">0,25×</option><option value=".5">0,5×</option><option value="1" selected>1×</option></select>
 <select aria-label="Масштаб" id="zoom"><option value="1">Общий план</option><option value="1.7">Крупно</option><option value="2.6">Детали</option></select>
 <output id="phase"></output></div></div>
 <p>В режиме «Бой» клик по арене перемещает цель. Пробел — пауза, ← / → — кадр назад / вперёд. В бою можно пересмотреть историю текущего призыва; новый призыв сбрасывает её. На стенде нет наград и записи в профиль.</p>
 <p id="spec"></p></section>
 <aside><div class="tag">ПРОТИВНИК</div><label>Каталог<select id="kind"><option>Боссы</option><option>Мобы</option></select></label>
 <label>Модель<select id="model"></select></label><button id="summon">Призвать заново</button>
 <div class="tag">АНИМАЦИЯ</div><div id="actions" style="display:grid;grid-template-columns:1fr 1fr;gap:5px"></div>
 <label>Направление</label><div class="compass"></div>
 <label id="hitLabel">Приём<select id="hit"><option value="sweep">Взмах</option><option value="slam">Удар</option><option value="charge">Рывок</option><option value="roots">Призыв</option></select></label>
 </aside></div>`
 const $=id=>document.getElementById(id)
 if(location.protocol==='file:')$('back').onclick=e=>{e.preventDefault();location.hash='';location.reload()}
 const images={}
 await Promise.all(Object.entries(textures).map(async([key,url])=>{
  const img=new Image();img.src=url;await img.decode();images[key]=img
 }))
 const newGame=()=>create(images,()=>document.createElement('canvas'),{hitSource:'N',layout:0,speed:105,stride:84,zoom:100,rate:3.9,chargeRate:1})
 let game
 const canvas=main.querySelector('canvas'),ctx=canvas.getContext('2d')
 const floor=document.createElement('canvas');floor.width=960;floor.height=540
 const list=roster(),modes=['Бой','Ходьба','Атака','Смерть']
 let mode=0,dir=3,paused=false,t=0,boss,mob,entry,target={x:250,y:372},focus={x:480,y:285},scale=1
 const dirs=['→','↘','↓','↙','←','↖','↑','↗']
 const timeline=new ArenaTimeline(target)
 let last=performance.now(),carry=0
 function populate(){
  const mobs=$('kind').selectedIndex===1
  $('model').replaceChildren()
  let group
  list.forEach((v,i)=>{
   if(!!v.type!==mobs)return
   const title=mobs?'Мобы':(v.region==='garden'?'Сад':'Тюрьма')+' · '+v.depth
   if(group?.label!==title){group=document.createElement('optgroup');group.label=title;$('model').append(group)}
   group.append(new Option(v.name,String(i)))
  })
  $('model').value=mobs?'50':'2'
  spawn()
 }
 function pause(value){paused=value;carry=0;$('pauseBtn').textContent=value?'Продолжить':'Пауза';if(value)draw()}
 function initActors(at){
  target={...at};game=newGame()
  const {type,region,depth,seed}=entry
  boss=type?null:new Guardian()
  game.newRun(918)
  game.enter('quiet',-1,false,{...target,dir:0},false,undefined,[[type||'keeper',480,310]])
  mob=game.snapshot().actors[0]
  if(boss){
   boss.configure({region,depth},seed);mob.hp=boss.s.hp
   boss.s.x=480;boss.s.y=310
  }
 }
 function spawn(){
  entry=list[+$('model').value];t=0;timeline.reset(target);initActors(target);pause(false)
  const {type,region,depth}=entry
  $('who').textContent=entry.name
  $('where').textContent=type?'Моб':(region==='garden'?'Сад':'Тюрьма')+' · этаж '+depth
  $('spec').textContent=entry===list[2]?'Шипастый споронос · кандидат в эталоны · 192 × 192 · пять ракурсов и три зеркальных направления.':'Текущая игровая модель · без замены графики.'
  $('hitLabel').hidden=!!type
  for(const b of $('actions').children)b.classList.toggle('on',b.textContent===modes[mode])
  for(const b of main.querySelectorAll('.compass button'))b.classList.toggle('on',b.textContent===dirs[dir])
  const stamp=(c,i,x,y,z)=>c.drawImage(images.mycelium,i%4*64,Math.floor(i/4)*64,64,64,x-z/2,y-z/2,z,z)
  paintDungeonLarge(floor.getContext('2d'),stamp,images.biomeFloor,{width:960,height:540,type:'fight',region:region||'prison',depth:depth||1,seed:77,segments:[0,1,2,3].map(side=>({side,ox:0,oy:0,state:side===3?'open':'wall',boss:side===3}))})
  if(mode)pose()
 }
 function pose(at=t){
  const a=dir*Math.PI/4,x=Math.cos(a),y=Math.sin(a)
  const offset=mode===1?(at%144-72)*1.12:0
  const p={x:480+x*offset,y:310+y*offset}
  if(boss){
   const s=boss.s,attack=$('hit').value,h=ATTACKS[attack]
   boss.age=at;boss.moving=mode===1
   Object.assign(s,p,{aim:a,attack,state:'idle',ticks:20})
   if(mode===2){
    const u=at%(h.windup+h.active+h.recover)
    s.state=u<h.windup?'windup':u<h.windup+h.active?'active':'recover'
    s.ticks=h.windup-u+(s.state==='windup'?0:h.active)+(s.state==='recover'?h.recover:0)
    if(attack==='charge'){const d=8*Math.min(h.active,Math.max(0,u-h.windup))-96;s.x+=x*d;s.y+=y*d}
   }
   if(mode===3){s.state='dying';s.ticks=Math.max(1,90-at%120);s.hp=0}
  }else{
   const u=at%90
   Object.assign(mob,p,{angle:a,moving:mode===1,walk:at/11,phase:mode===3?'dead':mode===1?'chase':u<42?'windup':u<55&&['bird','rat'].includes(entry.type)?'dive':'recovery',age:(mode===3?at%72:u<42?u:u-42)/60,hp:mode===3?0:mob.spec.hp})
   if(entry.type==='bird'&&mode===1)mob.id=Math.floor(at/5)%4
   if(entry.type==='EN01'&&mode===2&&u>=42&&u<68)mob.phase='charge'
  }
 }
 function battleTick(at){
  target={...at}
  const snap=game.snapshot()
  Object.assign(snap.p,target)
  if(boss)boss.tick(game)
  game.step()
 }
 function advance(){
  if(mode){t++;pose();return}
  const at=timeline.next(t,target)
  t++;battleTick(at)
  if(game.snapshot().health.dead||!mob.hp&&mob.age>1)spawn()
 }
 function sporeKey(at){
  pose(at)
  return sporeFrame(boss.s,at,boss.moving,ATTACKS[boss.s.attack],ATTACKS[boss.s.attack]?.recover).join(':')
 }
 function stepBack(){
  pause(true)
  if(t===0)return
  if(mode){
   t=entry===list[2]?previousPoseTick(t,sporeKey):Math.max(0,t-5)
   pose()
  }else{
   t--
   timeline.replay(t,initActors,battleTick)
  }
  draw()
 }
 function draw(){
  const s=boss?.s||mob
  scale=+$('zoom').value;focus=scale===1?{x:480,y:270}:{x:s.x,y:s.y-(boss?66:26)}
  ctx.save();ctx.translate(480,270);ctx.scale(scale,scale);ctx.translate(-focus.x,-focus.y)
  ctx.fillStyle='#17121b';ctx.fillRect(-960,-540,2880,1620);ctx.drawImage(floor,0,0)
  if(!mode){
   game.groundEffects(ctx)
   ctx.strokeStyle='#ffce74';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(target.x,target.y,23,10,0,0,7);ctx.stroke()
   game.hubHero(ctx,target.x,target.y,0,0,false,false)
  }
  if(boss)boss.art(ctx,images,'body')
  game.actors(ctx,false);game.actors(ctx,true)
  if(!mode)game.effects(ctx)
  ctx.restore()
  const state=s.state||s.phase
  const label=({idle:boss?.moving?'Ходьба':'Стойка',windup:'Замах',active:'Удар',recover:'Возврат',recovery:'Возврат',chase:'Преследование',dead:'Смерть',dying:'Смерть',dive:'Бросок',charge:'Рывок'})[state]||state
  const frame=entry===list[2]?' · '+(sporeFrame(s,boss.age,boss.moving,ATTACKS[s.attack],boss.recovery??ATTACKS[s.attack]?.recover)[1]+1)+'/6':''
  $('prev').disabled=t===0
  const caption=label+frame+' · '+t
  if($('phase').textContent!==caption)$('phase').textContent=caption
 }
 modes.forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{mode=i;spawn()};$('actions').append(b)})
 for(const i of [5,6,7,4,-1,0,3,2,1]){
  const b=document.createElement(i<0?'span':'button');b.textContent=dirs[i]||'✦'
  if(i>=0)b.onclick=()=>{dir=i;if(!mode)mode=2;spawn()}
  main.querySelector('.compass').append(b)
 }
 $('kind').onchange=populate;$('model').onchange=$('summon').onclick=spawn
 $('hit').onchange=()=>{mode=2;spawn()}
 $('pauseBtn').onclick=()=>pause(!paused)
 $('prev').onclick=stepBack
 $('next').onclick=()=>{
  pause(true)
  if(entry===list[2]&&mode){
   t=nextPoseTick(t,sporeKey);pose()
  }else for(let i=0;i<(mode?5:1);i++)advance()
  // An automatic respawn must not accidentally release frame-by-frame pause.
  pause(true)
 }
 $('zoom').onchange=draw
 canvas.onclick=e=>{
  const box=canvas.getBoundingClientRect()
  target={x:Math.max(90,Math.min(870,focus.x+(960*(e.clientX-box.left)/box.width-480)/scale)),y:Math.max(125,Math.min(465,focus.y+(540*(e.clientY-box.top)/box.height-270)/scale))}
  if(mode){mode=0;spawn()}else{timeline.branch(t);if(paused)draw()}
 }
 window.onkeydown=e=>{
  if(e.target.tagName==='SELECT')return
  if(['Space','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();$(e.code==='Space'?'pauseBtn':e.code==='ArrowLeft'?'prev':'next').click()}
 }
 populate()
 last=performance.now()
 function loop(now){
  if(!paused)carry+=Math.min(100,now-last)*.06*Number($('speed').value)
  last=now
  while(!paused&&carry>=1){carry--;advance()}
  if(!paused)draw()
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
}
