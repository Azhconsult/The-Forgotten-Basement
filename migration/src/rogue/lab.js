import {Review} from './review.js'
import {stamp,shadow} from './paint.js'
const el=id=>document.getElementById(id)
const stage=el('stage').getContext('2d'),mirror=el('mirror').getContext('2d')
const modes=['yard','morel','shell'],images={}
let v,initial,paused=false,zoom=1,rate=1,frame=0,last=null,acc=0,log=[],wardrobe=[],blade=0
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on))
let previousUI
function draw(){
 const old=v.classic,duel=!!v.mode,p=v.p
 v.draw(stage,zoom)
 mirror.clearRect(0,0,460,410)
 mirror.save();mirror.translate(230,350);const scale=3.65-v.glide.air*.68;mirror.scale(scale,scale)
 if(v.seat)stamp(mirror,images.rogue096,'bench',0,-39,108,79)
 else shadow(mirror,0,0,22,5)
 mirror.translate(-p.x,-p.y);v.game.hero(mirror);mirror.restore()
 const ui=[v.mode,old,v.glide.requested,!!v.glide.ticks,v.sitting,v.prompt,v.total,!!v.absent,!!v.loot,v.gear.join(),v.blade,paused?frame:-1,rate,zoom].join('|')
 if(previousUI===ui)return
 previousUI=ui
 el('play').textContent=v.done?'Повторить':paused?(duel&&!frame?'Начать бой':'Продолжить'):'Пауза'
 el('state').textContent=[v.prompt,paused&&!v.done?'Пауза · '+frame:''].filter(Boolean).join('   /   ')
 el('compare').disabled=v.glide.requested||!!v.glide.ticks
 el('fly').textContent=v.glide.requested?'Приземлиться · V':'Взлететь · V'
 el('fly').disabled=old||v.sitting||!!v.loot||!!v.done
 pressed(el('fly'),v.glide.requested)
 el('compare').textContent=old?'Новый герой':'Прежний герой'
 el('caption').textContent=old?'Прежний':'Разбойник'
 el('play').disabled=false
 el('rank').hidden=!duel
 el('previous').hidden=el('nextDir').hidden=el('weapons').hidden=el('clear').hidden=el('use').hidden=el('actions').hidden=duel
 el('previous').disabled=el('nextDir').disabled=v.sitting
 el('wardrobe').textContent=duel?'НАДЕТО В БОЮ':'ГАРДЕРОБ'
 el('sit').textContent=v.sitting?'Встать':'К скамье'
 el('sit').disabled=el('eat').disabled=old
 el('take').disabled=!!(v.absent||v.loot)
 el('take').textContent='Собрать добычу'+(v.total?' · '+v.total:'')
 const gear=v.gear
 for(const b of el('slots').children){
  b.disabled=duel;pressed(b,gear.includes(b.id))
 }
 for(const [i,b] of [...el('knives').children].entries())pressed(b,v.blade===i)
 pressed(el('slow'),rate<1);pressed(el('zoom'),zoom>1)
 modes.forEach((id,i)=>pressed(el(id),v.mode===i))
}
function start(mode){
 if(v&&!v.mode){wardrobe=v.gear;blade=v.blade}
 initial=[mode,el('rank').selectedIndex,wardrobe,blade,v?.classic||false]
 v=new Review(images,...initial)
 el('hint').textContent=!mode?'Нажмите V и перелетите через сундук справа внизу. Для посадки нажмите V ещё раз на свободном месте.':'Подойдите к предмету на полу, чтобы надеть его. Вещи из двора остаются в гардеробе.'
 frame=acc=0;last=null;log=[];paused=!!mode;zoom=1;draw()
}
function send(k,on=true){
 if(!v)return
 log.length=frame+1
 ;(log[frame]??=[]).push([k,on])
 v.input(k,on)
}
function forward(){
 if(v.done)return
 v.tick();frame++
 for(const event of log[frame]||[])v.input(...event)
 if(v.done)paused=true
}
function seek(delta){
 if(!v)return
 paused=true;acc=0
 if(delta<0){
  const to=Math.max(0,frame-1)
  frame=0;v=new Review(images,...initial)
  for(const event of log[0]||[])v.input(...event)
  while(frame<to&&!v.done)forward()
 }else forward()
 draw()
}
function pause(){
 if(v.done){start(v.mode);paused=false}
 else {paused=!paused;if(!paused&&!v.goal)send('stop')}
 acc=0;draw()
}
function loop(t){
 if(!paused){
  acc=Math.min(6,acc+Math.max(0,t-(last??t))*.06*rate)
  if(acc>=1){
   while(acc>=1&&!paused){acc--;forward()}
   draw()
  }
 }
 last=t;requestAnimationFrame(loop)
}
function option(parent,id,name,key,w,h,fn){
 const b=document.createElement('button'),icon=document.createElement('canvas')
 icon.width=132;icon.height=84;icon.style.width='66px'
 stamp(icon.getContext('2d'),images.rogue096,key,66,42,w,h)
 b.id=id;b.append(icon,name);b.onclick=()=>{fn();draw()};el(parent).append(b)
}
async function boot(){
 await Promise.all(Object.entries(atlas).map(async([k,url])=>{
  const img=new Image();img.src=url;await img.decode();images[k]=img
 }))
 for(const [id,title,key,w,h] of [['hood','Капюшон','hood0',80,75],['vest','Нагрудник','armor0',65,78],['bracers','Наручи','steel',48,72],['boots','Сапоги','iron2',74,70],['crown','Корона','crown',83,64]]){
  option('slots',id,title,key,w,h,()=>send('gear',id))
 }
 ;['Сталь','Яд','Огонь','Тень'].forEach((name,i)=>option('knives','knife'+i,name,'blade'+i,123,55,()=>send('weapon',i)))
 modes.forEach((id,i)=>el(id).onclick=()=>start(i))
 el('rank').onchange=()=>{el('rank').blur();start(v.mode)}
 el('reset').onclick=()=>start(v.mode)
 el('compare').onclick=()=>{send('art',!v.classic);draw()}
 el('fly').onclick=()=>{send('KeyV');draw()}
 el('play').onclick=pause
 el('slow').onclick=()=>{rate=rate===1?.25:1;draw()}
 el('zoom').onclick=()=>{zoom=zoom===1?2.45:1;draw()}
 el('prev').onclick=()=>seek(-1)
 el('next').onclick=()=>seek(1)
 for(const [id,delta] of [['previous',-1],['nextDir',1]])el(id).onclick=()=>{send('face',(v.p.dir+delta+8)%8);draw()}
 for(const id of ['sit','take','eat','clear'])el(id).onclick=()=>{
  send(id==='eat'?'KeyF':id)
  if(id!=='clear')paused=false
  draw()
 }
 window.onkeydown=window.onkeyup=e=>{
  if(e.target.tagName==='SELECT')return
  const down=e.type==='keydown',k=e.code==='ShiftRight'?'ShiftLeft':e.code
  if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
  if(e.repeat)return
  if(down){
   if(k==='KeyR'){start(v.mode);return}
   if(k==='Space'||k==='KeyP'){pause();return}
   if(k==='Comma'||k==='Period'){seek(k==='Comma'?-1:1);return}
  }
  if(!paused&&/^(Key[WASDEFV]|Arrow(Up|Down|Left|Right)|ShiftLeft)$/.test(k))send(k,down)
 }
 window.onblur=()=>{if(!paused){paused=true;draw()}}
 start(0);requestAnimationFrame(loop)
}
boot().catch(err=>{el('state').textContent='Ошибка загрузки · '+err.message;throw err})
