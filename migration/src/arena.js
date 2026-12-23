import {shellSeeds,armShell,bindShell} from './burning-shell.js'
import {ShellMotion} from './burning-shell-motion.js'
import {MorelMotion} from './morel-motion.js'
import {morelSeeds,bindMorel,lockMorel,morelShots,growWave} from './morel-combat.js'
import {duelShot} from './duel-fx.js'
import {KeeperMotion} from './keeper-motion.js'
import {keeperFire} from './keeper-fire.js'
import {volley} from './volley.js'
import {SporeMotion} from './spore-motion.js'
import {paintSpore,paintBud} from './spore-paint.js'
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
 </style><div class="top"><div><div class="tag">THE FORGOTTEN BASEMENT　 /　 TECH ${version} · АРЕНА 01</div><h1>Стенд врагов</h1></div><a id="back" href="${location.pathname}">← В игру</a></div>
 <div class="desk"><section><div class="well"><div class="bar"><h2 id="who">Загрузка…</h2><output id="where"></output></div>
 <canvas width="960" height="540" aria-label="Арена"></canvas>
 <div class="bar"><button id="pauseBtn">Пауза</button><button id="prev" title="Предыдущий кадр (←)">Кадр −</button><button id="next" title="Следующий кадр (→)">Кадр +</button>
 <select aria-label="Скорость" id="speed"><option value=".25">0,25×</option><option value=".5">0,5×</option><option value="1" selected>1×</option></select>
 <select aria-label="Масштаб" id="zoom"><option value="1">Общий план</option><option value="1.7">Крупно</option><option value="2.6">Детали</option></select>
 <output id="phase"></output></div></div>
 <p>В режиме «Бой» клик по арене перемещает цель. Пробел — пауза, ← / → — кадр назад / вперёд. В бою можно пересмотреть историю текущего призыва; новый призыв сбрасывает её. На стенде нет наград и записи в профиль.</p>
 <p id="spec"></p><a id="duel" hidden>Сразиться за героя</a></section>
 <aside><div class="tag">ПРОТИВНИК</div><label>Каталог<select id="kind"><option>Боссы</option><option>Мобы</option></select></label>
 <label>Модель<select id="model"></select></label><button id="summon">Призвать заново</button>
 <div class="tag">АНИМАЦИЯ</div><div id="actions" style="display:grid;grid-template-columns:1fr 1fr;gap:5px"></div>
 <label>Направление</label><div class="compass"></div>
 <label id="paletteLabel">Окрас · без смены характеристик<select id="palette"><option value="0">Обычный</option><option value="178">Лазурь</option><option value="324">Багрянец</option><option value="33">Янтарь</option><option value="96">Малахит</option><option value="243">Аметист</option></select></label>
 <label id="morelRankLabel" style="display:none">Форма<select id="morelRank"><option>Обычный</option><option>Лазурь · разворот</option><option>Багрянец · сверху</option><option>Янтарь · два залпа</option><option>Малахит · защита</option><option>Аметист · смена сторон</option></select></label>
 <label id="morelPhaseLabel" style="display:none">Фаза<select id="morelPhase"><option>I · полное здоровье</option><option>II · половина здоровья</option></select></label>
 <label id="hitLabel">Приём<select id="hit"><option value="sweep">Взмах</option><option value="slam">Удар</option><option value="charge">Рывок</option><option value="roots">Призыв</option></select></label>
 </aside></div>`
 const $=id=>document.getElementById(id)
 if(location.protocol==='file:')$('back').onclick=e=>{e.preventDefault();location.hash='';location.reload()}
 const rank=Number(new URLSearchParams(location.search).get('rank'))
 if(morelSeeds[rank])$('morelRank').selectedIndex=rank
 const images={}
 // Keep wardrobe and town pages out of the arena. Eager decode of every
 // atlas in parallel can exhaust the browser's image decode budget.
 const needed=new Set(('duelFx shellParts morelParts keeperParts sporeParts death092 world091 rat091 gardenStrike prisonStrike mobStrike crow091 boar091 garden091 prison091 treasury rewards monsters mycelium relicIcons fungusBoss neutral archer boar spider relics arrow wolf extra props grass biomeProps biomeFloor dagger deathPoses fxhammer fxorb throw0').split(' '))
 await Promise.all(Object.entries(textures).filter(([key])=>needed.has(key)).map(([key,url])=>new Promise((resolve,reject)=>{
  const img=new Image()
  img.onload=()=>{images[key]=img;resolve()}
  img.onerror=()=>reject(new Error('Arena texture: '+key))
  img.src=url
 })))
 const parts=images.sporeParts
 const newGame=()=>create(images,()=>document.createElement('canvas'),{hitSource:'N',layout:0,speed:105,stride:84,zoom:100,rate:3.9,chargeRate:1})
 let game,motion
 const canvas=main.querySelector('canvas'),ctx=canvas.getContext('2d')
 const floor=document.createElement('canvas');floor.width=960;floor.height=540
 // The inspection camera can follow indefinitely without a jump at clip wrap.
 const tile=document.createElement('canvas');tile.width=tile.height=512
 const tc=tile.getContext('2d')
 for(const a of [-1,1])for(const b of [-1,1]){
  tc.save();tc.translate(256,256);tc.scale(a,b);tc.drawImage(images.biomeFloor,0,0,256,256);tc.restore()
 }
 const trackFloor=ctx.createPattern(tile,'repeat')
 const list=roster(),modes=['Бой','Ходьба','Атака','Смерть']
 let mode=0,dir=3,paused=false,t=0,boss,mob,entry,target={x:250,y:372},focus={x:480,y:270},scale=1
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
  $('model').value=mobs?'50':new URLSearchParams(location.search).get('boss')==='morel'?'1':new URLSearchParams(location.search).get('boss')==='shell'?'3':new URLSearchParams(location.search).get('boss')==='keeper'?'0':'2'
  spawn()
 }
 function pause(value){paused=value;carry=0;$('pauseBtn').textContent=value?'Продолжить':'Пауза';if(value)draw()}
 function initActors(at){
  target={...at};game=newGame();motion=null
  const {type,region,depth,seed}=entry
  boss=type?null:new Guardian()
  game.newRun(918)
  game.enter('quiet',-1,false,{...target,dir:0},false,undefined,[[type||'keeper',480,310]])
  mob=game.snapshot().actors[0]
  if(boss){
   boss.configure({region,depth},entry===list[3]?shellSeeds[$('morelRank').selectedIndex]:entry===list[1]?morelSeeds[$('morelRank').selectedIndex]:seed);mob.hp=boss.s.hp
   boss.s.x=480;boss.s.y=boss.morel||boss.shell?295:310
   if(boss.keeper)boss.keeper=new KeeperMotion(boss.s)
   if(boss.morel||boss.shell){
    if($('morelPhase').selectedIndex){boss.s.hp=Math.floor(boss.s.maxHp/2);boss.s.phase=2}
    if(boss.shell)bindShell(boss,mob)
    else bindMorel(boss,mob)
    if(!mode)game.guardArt(boss.art.bind(boss))
   }
   if(boss.variant.key==='prison-1-2'){
    boss.variant.tint=Number($('palette').value)
    motion=new SporeMotion(boss.s)
   }
  }
 }
 function spawn(){
  entry=list[+$('model').value];t=0;timeline.reset(target);initActors(target);pause(false)
  const {type,region,depth}=entry
  $('who').textContent=boss?.morel||boss?.shell?boss.variant.name:entry.name
  for(const id of ['morelRankLabel','morelPhaseLabel'])$(id).style.display=boss?.morel||boss?.shell?'grid':'none'
  $('hit').options[2].textContent='Рывок'
  $('hit').options[3].textContent='Призыв'
  $('where').textContent=type?'Моб':(region==='garden'?'Сад':'Тюрьма')+' · этаж '+depth
  $('paletteLabel').style.display=motion?'grid':'none'
  $('spec').textContent=motion?'Споронос · Призыв виден в бою после первого взмаха. Для проверки рывка выберите его в списке приёмов. В ходьбе камера следует за шагом. В ходьбе и атаке кадр равен 1/60 с.':'Текущая игровая модель · без замены графики.'
  $('hit').options[0].textContent=boss?.keeper?'Удар по земле':'Взмах'
  $('hit').options[1].textContent=boss?.keeper?'Огненный залп':'Удар'
  if(boss?.keeper)$('spec').textContent='Страж грибницы · Нажмите на пол, чтобы переместить героя. В атаке выберите приём и направление. Один кадр равен 1/60 с.'
  if(boss?.morel){
   $('spec').textContent='Светящаяся трещина указывает уязвимую голову. Бирюзовые корни защищают её. Споры вылетают из-под второй шляпки.'
   const names=['Залп справа','Залп слева','Волна справа','Волна слева']
   names.forEach((v,i)=>$('hit').options[i].textContent=v)
  }
  const hooks=boss?.shell?['двойное кольцо','огненный след','спираль','два очага','тройное кольцо']:['двойная волна','боковой каскад','три волны','страж трещины','пять дорожек']
  hooks.forEach((v,i)=>{const o=$('morelRank').options[i+1];o.textContent=o.textContent.split(' · ')[0]+' · '+v})
  if(boss?.shell){
   $('spec').textContent='Четыре трещины предупреждают о выбросе. После него броня раскрывается на три секунды.'
   ;['Топот','Огненные споры','Рывок','Выброс и охлаждение'].forEach((v,i)=>$('hit').options[i].textContent=v)
  }
  $('duel').hidden=location.protocol==='file:'||!(boss?.keeper||motion)
  $('duel').href=boss?.keeper?'?duel=keeper':'?duel=spore'
  if(boss?.morel||boss?.shell){
   $('duel').hidden=false
   $('duel').href='?duel='+(boss.shell?'shell':'morel')+'&rank='+boss.variant.rank
  }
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
   if(boss.shell){
    const idx=$('hit').selectedIndex,kind=['stomp','fire','rush','vent'][idx]
    const start=mode===1?Math.max(0,Math.floor(at/22)*22-44):0
    const place=i=>{s.x=480+x*1.48*i;s.y=295+y*1.48*i}
    place(start)
    const m=boss.shell=new ShellMotion(s)
    if(mode===1)for(let i=start+1;i<=at;i++){place(i);m.age=i;m.update(boss)}
    if(mode===3){s.state='dying';s.ticks=Math.max(0,90-at%120);s.hp=0;m.update(boss)}
    if(mode===2){
     const angle=a-(idx===3?(s.phase===2?-1:1)*(boss.variant.rank===5?48:24)*Math.PI/180:0)
     const snap={actors:[mob],arrows:[],health:{},p:{x:480+Math.cos(angle)*200,y:295+Math.sin(angle)*200}}
     const mock={snapshot:()=>snap,guardHit(){}}
     m.heat=idx===3?4:idx;m.seq=idx
     armShell(boss,snap.p,kind)
     const n=m.wind+m.active+m.recovery+(idx===3?24+(boss.variant.rank===5?m.wind+m.active:0):idx===1&&boss.variant.rank===3?43:0)
     for(let i=0;i<=at%n;i++){
      for(const q of snap.arrows){q.x+=Math.cos(q.a)*q.speed/60;q.y+=Math.sin(q.a)*q.speed/60}
      boss.tick(mock)
     }
     m.preview=snap.arrows
    }
    return
   }
   if(boss.morel){
    const m=boss.morel=new MorelMotion(s)
    m.age=at;s.attack=null
    if(mode===1)boss.morel=MorelMotion.seek(boss,at)
    if(mode===3){s.state='dying';s.ticks=Math.max(0,90-at%120);s.hp=0;m.update(boss)}
    if(mode===2){
     const idx=$('hit').selectedIndex,side=idx%2?-1:1,kind=idx<2?'triple':boss.variant.rank===2?'overhead':'wave'
     m.side=-side
     if(idx<2){m.stage='window';m.time=1+at%108;m.open=1;m.update(boss)}
     const h=m.heads.find(h=>h.side===side)
     lockMorel(boss,{x:(idx<2?h.mx:s.x+side*16)+x*100,y:(idx<2?h.my+30:s.y-12)+y*100},kind,side)
     const q=m.cue
     q.elapsed=at%(q.wind+(idx<2?100:156))
     if(idx>=2&&q.elapsed>=q.wind){
      growWave(m,q)
      for(const w of m.waves)w.age+=q.elapsed-q.wind
     }
     s.state=q.elapsed<q.wind?'windup':q.elapsed<=q.wind+q.hold?'active':'recover'
     m.update(boss)
    }
    return
   }
   if(mode===2){
    const u=at%(h.windup+h.active+h.recover)
    s.state=u<h.windup?'windup':u<h.windup+h.active?'active':'recover'
    s.ticks=h.windup-u+(s.state==='windup'?0:h.active)+(s.state==='recover'?h.recover:0)
    if(attack==='charge'){const d=8*Math.min(h.active,Math.max(0,u-h.windup))-96;s.x+=x*d;s.y+=y*d}
   }
   if(motion&&mode!==3){
    // Seek by absolute tick. Two stride periods are sufficient to settle
    // both support anchors. Charge is a single 24-tick push per clip.
    const walk=mode===1
    const u=walk?at:at%(h.windup+h.active+h.recover)
    const start=walk?Math.max(0,Math.floor(u/18)*18-36):Math.min(u,h.windup)
    const distance=i=>walk?i*boss.variant.speed:attack==='charge'?h.speed*Math.max(0,Math.min(h.active,i-h.windup))-96:0
    const place=i=>{const d=distance(i);s.x=480+x*d;s.y=310+y*d}
    place(start)
    motion=new SporeMotion(s)
    if((u>h.windup&&attack==='charge')||walk){
     for(let i=start+1;i<=u;i++){
      place(i)
      motion.legs.step(s.x,s.y,!walk&&i<=h.windup+h.active)
     }
    }
   }
   if(mode===3){s.state='dying';s.ticks=Math.max(1,90-at%120);s.hp=0}
   if(boss.keeper)boss.keeper=mode===3?new KeeperMotion(s):KeeperMotion.seek(boss,at,mode===1)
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
  if(motion){motion.tick(boss,game);return}
  if(boss?.morel||boss?.shell){
   // The inspection marker is immortal. Rewind replays the same fixed-step flights.
   for(const a of snap.arrows){
    a.x+=Math.cos(a.a)*a.speed/60;a.y+=Math.sin(a.a)*a.speed/60;a.remaining-=a.speed/60
   }
   for(let i=snap.arrows.length-1;i>=0;i--){
    const a=snap.arrows[i]
    if(a.remaining<=0||a.x<60||a.x>900||a.y<84||a.y>485)snap.arrows.splice(i,1)
   }
   boss.tick(game);return
  }
  if(boss?.keeper){game.step();boss.tick(game);return}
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
  if(motion&&mode!==3)return at
  pose(at)
  return sporeFrame(boss.s,at,boss.moving,ATTACKS[boss.s.attack],ATTACKS[boss.s.attack]?.recover).join(':')
 }
 function stepBack(){
  pause(true)
  if(t===0)return
  if(mode){
   t=entry===list[2]?previousPoseTick(t,sporeKey):Math.max(0,t-(boss?.keeper||boss?.morel||boss?.shell?1:5))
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
  if((motion||boss?.keeper||boss?.morel||boss?.shell)&&mode===1&&scale===1)focus={x:s.x,y:s.y-40}
  if((motion||boss?.keeper||boss?.morel||boss?.shell)&&mode===2&&s.attack==='charge'){
   // Keep the inspection camera on the boss across the loop boundary.
   focus={x:s.x,y:s.y-(scale===1?40:66)}
  }
  ctx.save();ctx.translate(480,270);ctx.scale(scale,scale);ctx.translate(-focus.x,-focus.y)
  if((motion||boss?.keeper||boss?.morel||boss?.shell)&&(mode===1||mode===2&&s.attack==='charge')){
   const h=ATTACKS.charge
   const loops=mode===1?0:Math.floor(t/(h.windup+h.active+h.recover))
   const shift=loops*h.active*h.speed
   ctx.save();ctx.translate(-shift*Math.cos(s.aim),-shift*Math.sin(s.aim))
   const x=focus.x+shift*Math.cos(s.aim)-481,y=focus.y+shift*Math.sin(s.aim)-271
   ctx.fillStyle=trackFloor;ctx.fillRect(x,y,962,542)
   ctx.fillStyle='#21182b54';ctx.fillRect(x,y,962,542);ctx.restore()
  }else{
   ctx.fillStyle='#17121b';ctx.fillRect(-960,-540,2880,1620);ctx.drawImage(floor,0,0)
  }
  if(boss?.keeper||boss?.morel||boss?.shell||boss?.variant?.key==='prison-1-2')boss.art(ctx,{...images,sporeParts:parts},'ground')
  if(!mode){
   game.groundEffects(ctx)
   ctx.strokeStyle='#ffce74';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(target.x,target.y,23,10,0,0,7);ctx.stroke()
   if(!boss?.morel&&!boss?.shell)game.hubHero(ctx,target.x,target.y,0,0,false,false)
  }
  if((boss?.morel||boss?.shell)&&!mode){game.actors(ctx,false);game.hubHero(ctx,target.x,target.y,0,0,false,false);game.actors(ctx,true)}
  else if(motion&&mode!==3&&s.hp){
   const runners=game.snapshot().actors.filter(w=>w.type==='runner'&&w.hp>0)
   const drawRunner=w=>paintBud(ctx,parts,w,motion.buds.get(w.id),boss.variant.tint)
   for(const w of runners)if(w.y<s.y)drawRunner(w)
   paintSpore(ctx,parts,boss,motion)
   for(const w of runners)if(w.y>=s.y)drawRunner(w)
  }else{
   if(boss)boss.art(ctx,images,'body')
   game.actors(ctx,false);game.actors(ctx,true)
  }
  if(boss?.morel){
   const q=boss.morel.cue
   const shots=!mode?game.snapshot().arrows:mode===2&&q.kind==='triple'?
    q.beats.flatMap((_,j)=>q.elapsed<q.wind+j*6?[]:morelShots(q,j).map(a=>({...a,delay:j*6}))):[]
   for(const a of shots){
    ctx.save();ctx.translate(a.x,a.y-30);ctx.rotate(a.a)
    if(mode)ctx.translate((q.elapsed-q.wind-a.delay)*a.speed/60,0)
    duelShot(ctx,images.duelFx,boss.age,false,boss.variant.rank);ctx.restore()
   }
  }else if(!mode)game.effects(ctx)
  if(boss?.shell&&mode===2)for(const q of boss.shell.preview||[]){
   ctx.save();ctx.translate(q.x,q.y-30);ctx.rotate(q.a);duelShot(ctx,images.duelFx,boss.shell.age,true,boss.variant.rank);ctx.restore()
  }
  if(boss?.keeper&&mode===2&&s.attack==='slam'&&s.state!=='windup'){
   const elapsed=s.state==='active'?0:ATTACKS.slam.recover-s.ticks+1
   for(const q of volley('prison',boss.variant,s,0,1)){
    ctx.save();ctx.translate(q.x,q.y-30);ctx.rotate(q.a)
    ctx.translate(elapsed*q.speed/60,0);keeperFire(ctx);ctx.restore()
   }
  }
  ctx.restore()
  const state=s.state||s.phase
  const label=({idle:boss?.moving?'Ходьба':'Стойка',windup:'Замах',active:'Удар',recover:'Возврат',recovery:'Возврат',chase:'Преследование',dead:'Смерть',dying:'Смерть',dive:'Бросок',charge:'Рывок'})[state]||state
  const frame=boss?.shell?' · '+dirs[boss.shell.row]+' · Жар '+boss.shell.heat+'/4':boss?.morel?' · '+dirs[boss.morel.row]:boss?.keeper?' · '+dirs[boss.keeper.row]:motion&&mode!==3?' · '+dirs[motion.row]:entry===list[2]?' · '+(sporeFrame(s,boss.age,boss.moving,ATTACKS[s.attack],boss.recovery??ATTACKS[s.attack]?.recover)[1]+1)+'/6':''
  $('prev').disabled=t===0
  const verb=boss?.keeper&&s.state==='active'?$('hit').querySelector('[value='+s.attack+']').textContent:motion&&s.state==='active'?({roots:'Призыв',charge:'Рывок',sweep:'Взмах',slam:'Удар'})[s.attack]:label
  const morelVerb=boss?.morel&&mode===0?({turn:'Разворот',blink:'Смена сторон',rest:'Отдых',open:'Раскрытие',close:'Закрытие',window:'Трещина'})[boss.morel.stage]:null
  const caption=(s.state==='idle'&&morelVerb||verb)+frame+' · '+t
  if($('phase').textContent!==caption)$('phase').textContent=caption
 }
 modes.forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{mode=i;spawn()};$('actions').append(b)})
 for(const i of [5,6,7,4,-1,0,3,2,1]){
  const b=document.createElement(i<0?'span':'button');b.textContent=dirs[i]||'✦'
  if(i>=0)b.onclick=()=>{dir=i;if(!mode)mode=2;spawn()}
  main.querySelector('.compass').append(b)
 }
 $('kind').onchange=populate;$('model').onchange=$('summon').onclick=spawn
 $('morelRank').onchange=$('morelPhase').onchange=e=>{e.target.blur();spawn()}
 $('hit').onchange=()=>{mode=2;spawn()}
 $('pauseBtn').onclick=()=>pause(!paused)
 $('prev').onclick=stepBack
 $('next').onclick=()=>{
  pause(true)
  if(entry===list[2]&&mode){
   t=nextPoseTick(t,sporeKey);pose()
  }else for(let i=0;i<(mode&&!boss?.keeper&&!boss?.morel&&!boss?.shell?5:1);i++)advance()
  // An automatic respawn must not accidentally release frame-by-frame pause.
  pause(true)
 }
 $('palette').onchange=()=>{
  if(motion){boss.variant.tint=Number($('palette').value);draw()}
 }
 $('zoom').onchange=draw
 canvas.onclick=e=>{
  const box=canvas.getBoundingClientRect()
  const center=(motion||boss?.keeper||boss?.morel||boss?.shell)&&mode===1?{x:480,y:270}:focus
  target={x:Math.max(90,Math.min(870,center.x+(960*(e.clientX-box.left)/box.width-480)/scale)),y:Math.max(125,Math.min(465,center.y+(540*(e.clientY-box.top)/box.height-270)/scale))}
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
