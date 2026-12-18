import {create} from '../.generated/combat.js'
import {Campaign} from './campaign.ts'
import {setPrisonAtlas} from './drops.ts'
import {morelSeeds} from './morel-combat.js'
import {shellSeeds} from './burning-shell.js'
const $=id=>document.getElementById(id)
const boss=$('boss'),form=$('form'),start=$('start'),c=document.querySelector('canvas').getContext('2d')
const forms=['Обычная','Лазурь','Багрянец','Янтарь','Малахит','Аметист']
const hooks=[['','разворот','удар сверху','двойной веер','корневой страж','ответ второй головы'],['','обход','рывок и большой выброс','раздельные потоки','огненный гонец','двойной выброс']]
const images={},keys={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'arrowup',ArrowDown:'arrowdown',ArrowLeft:'arrowleft',ArrowRight:'arrowright'}
let detail=false,game,run,paused=true,ready=false,rate=1,acc=0,last=0,steps=0,dead=0
let events=[],log=[],held=new Set()
function init(){
 const seed=(boss.selectedIndex?shellSeeds:morelSeeds)[form.selectedIndex]
 game=create(images,()=>document.createElement('canvas'),{hitSource:'N',layout:0,speed:105,stride:84,zoom:100,rate:3.9,chargeRate:1})
 run=new Campaign(game,seed,'prison').current
 run.startGuardianDemo()
 steps=dead=acc=0;events=[];held.clear()
}
function draw(){
 const {p,health}=game.snapshot()
 c.save()
 if(detail){
  const {x,y}=run.guardian.s
  c.fillStyle='#160f0c';c.fillRect(0,0,960,540)
  c.translate(480,270);c.scale(2,2);c.translate(-x,66-y)
 }
 game.terrain(c,run.doorStates(),run.space)
 run.debris.draw(c,run.space);game.floorHazards(c,run.traps)
 game.actors(c,false)
 if(!health.dead){
  c.fillStyle='#160f0c77';c.beginPath();c.ellipse(p.x,p.y-2,20,7,0,0,7);c.fill()
 }
 game.hero(c);game.actors(c,true);game.effects(c);c.restore()
 if(!detail){c.save();game.hud(c);run.draw(c);c.restore()}
}
const done=()=>run.guardian.s.defeated||dead>=120
function label(){
 start.textContent=done()?'Повторить':!paused?'Пауза':steps?'Продолжить':'Начать бой'
 $('state').textContent=run.guardian.s.defeated?'Победа':dead>=120?'Поражение':paused&&steps?'Пауза · '+steps:''
}
function reset(){
 if(!ready)return
 log=[];paused=true;init();draw();label()
}
const advice=[
 ['Бейте по светящейся трещине. Споры вылетают из-под другой шляпки. Во второй фазе ждите повторного взмаха.',
  'Лазурь отступает вбок перед раскрытием. Следуйте за трещиной и выходите за широкий сектор.',
  'Тёмная тень отмечает удар сверху. Выйдите за край круга и атакуйте вторую голову.',
  'Дождитесь разворота второго веера. Пересеките промежуток между дорожками спор.',
  'Три попадания разрушают корневого стража. Пока тянется нить, трещина защищена.',
  'Двойное моргание отмечает первую голову. После взмаха вторая ударит по новой позиции.'],
 ['Уходите поперёк рывка. После четвёртой трещины обойдите выброс и бейте в раскрытую броню.',
  'Голубой след показывает обход. Перед выбросом дождитесь остановки и смените фланг.',
  'Сначала рывок. Двойной зубчатый край отмечает большой выброс. Держите путь к спине открытым.',
  'У двух потоков искр общий просвет в центре. После второй очереди отойдите от лап.',
  'Перехватите гонца с угольком. Если он успеет к панцирю, выброс начнётся на один приём раньше.',
  'Уйдите от двух последовательных секторов. Только после второго выброса броня раскроется.']
]
function changeForm(){
 $('hint').textContent=advice[boss.selectedIndex][form.selectedIndex]
 reset()
}
function magnify(on){
 detail=on&&boss.selectedIndex===0
 $('detail').textContent=detail?'Вся арена':'Модель ×2'
 $('detail').hidden=boss.selectedIndex!==0
 $('stage').className=detail?'closeup':''
}
$('detail').onclick=()=>{if(ready){magnify(!detail);draw()}}
function select(){
 magnify(false)
 const i=Math.max(0,form.selectedIndex)
 form.replaceChildren(...forms.map((v,j)=>new Option(v+(j?' · '+hooks[boss.selectedIndex][j]:''))))
 form.selectedIndex=i
 changeForm()
}
function advance(batch){
 for(const [k,on] of batch){
  if(k==='smoke')game.action(k)
  else {game.key(k,on);if(on)held.add(k);else held.delete(k)}
 }
 run.step();steps++
 if(game.snapshot().health.dead)dead++
}
function step(){
 if(done())return
 if(events.length){
  log.length=steps;log.push(events);events=[]
 }
 advance(log[steps]??(log[steps]=[]))
 if(done()){paused=true;label()}
}
function release(){
 events=[]
 for(const k of held)events.push([k,false])
}
function toggle(){
 if(!ready)return
 if(done())reset()
 paused=!paused
 release();label()
}
function frame(t){
 acc=Math.min(6,acc+Math.max(0,t-last)*.06*rate);last=t
 if(!paused&&acc>=1){
  while(acc>=1&&!paused){acc--;step()}
  draw()
 }
 if(paused)acc=0
 requestAnimationFrame(frame)
}
function seek(d){
 if(!ready)return
 paused=true
 const to=Math.max(0,steps+d)
 if(d<0){init();while(steps<to)advance(log[steps])}
 else {events=[];step()}
 release();draw();label()
}
boss.onchange=select;form.onchange=changeForm;start.onclick=toggle
$('prev').onclick=()=>seek(-1);$('next').onclick=()=>seek(1)
$('slow').onclick=()=>{rate=rate===1?.25:1;$('slow').textContent=rate===1?'×1':'×0,25'}
document.addEventListener('change',e=>e.target.blur())
window.onblur=()=>{if(ready&&!paused)toggle()}
window.onkeydown=window.onkeyup=e=>{
 if(!ready||e.target.tagName==='SELECT')return
 const down=e.type==='keydown',k=e.code
 if(keys[k]||k==='Space')e.preventDefault()
 if(e.repeat)return
 if(down){
  if(k==='KeyR'){reset();toggle();return}
  if(k==='KeyP'||k==='Space'){toggle();return}
  if(k==='Comma'||k==='Period'){seek(k==='Comma'?-1:1);return}
  if(k.startsWith('Shift')&&!paused)events.push(['smoke',true])
 }
 if(!paused&&keys[k])events.push([keys[k],down])
}
async function boot(){
 select()
 await Promise.all(Object.entries(atlas).map(async([k,url])=>{
  const img=new Image();img.src=url;await img.decode();images[k]=img
 }))
 setPrisonAtlas(images.mycelium,images.treasury)
 ready=true;reset();start.disabled=false;requestAnimationFrame(frame)
}
boot().catch(e=>{$('state').textContent='Ошибка загрузки';throw e})
