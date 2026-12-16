import {HubWorld,scenery,CITY_SCALE,passable,type Point} from '../src/hub-world'
import {HubArt} from '../src/hub-art'
import {dist,path} from './quest'
import {newProgress,act,stage,objective,count} from './progression.mjs'
import {makePanels} from './panels'
declare const Phaser:any,assets:any,spec:any,sets:any,LookCache:any
const $=(id:string)=>document.getElementById(id) as any
const world=new HubWorld(),held=new Set<string>(),slot='tfb.city.seal.v2'
let art:HubArt,cache:any,step=0,paused=false,route:Point[]=[],job=0,walking=0,stuck=0,time=0,notice=0,ready=false
let key='',page:any,npc:any,progress=newProgress(),panels:ReturnType<typeof makePanels>
const places:any={
 courier:{x:1260,y:1320,area:'city',action:'Гонец Радан',hint:'Поговорите с гонцом у южных ворот.'},
 mining:{x:480,y:810,area:'city',action:'Горняк Бран',hint:'Наставник горного дела в Ремесленном квартале.'},
 smithing:{x:150,y:807,area:'city',action:'Кузнец Торвин',hint:'Наставник кузнечного дела у навеса.'},
 vendor:{x:615,y:815,area:'city',action:'Торговец Мирон',hint:'Купите инструмент и экипируйте его из сумки.'},
 ore:{x:363,y:790,area:'city',action:'Добыть медную руду',hint:'Медная жила у вагонетки за западным мостом. Нужна кирка в руке.'},
 anvil:{x:237,y:807,area:'city',action:'Наковальня',hint:'Экипируйте молот и откройте профессии (P), затем выберите рецепт.'},
 lodge:{x:1200,y:345,area:'city',action:'Войти в зал',hint:'Зал странников в Верхнем городе.'},
 keeper:{x:480,y:340,area:'lodge',action:'Хранитель Эдрик',hint:'Сдайте слиток хранителю под золотым вопросительным знаком.'},
 exit:{x:480,y:485,area:'lodge',action:'Выйти из зала',hint:'Вернитесь в город.'}
}
const nearbyId=()=>Object.keys(places).filter(id=>places[id].area===world.area&&dist(world.pos,places[id])<=66).sort((a,b)=>dist(world.pos,places[a])-dist(world.pos,places[b]))[0]
const sync=()=>{step=stage(progress);unlock()}
function perform(action:string,id?:string){
 if(job||paused){tell('Дождитесь окончания действия.',3);return}
 if(action==='wardrobe'){$('gear').hidden=false;return}
 if(action==='craft'){const r=act(progress,'checkCraft',id,nearbyId());if(!r.ok){tell(r.message,4);return}stop();world.dismount();job=2.58;tell('Изготовление медного слитка…',2.58);return}
 const r=act(progress,action,id,nearbyId());tell(r.message,4)
 if(r.ok){sync();save();updateUI()}
}
const keys:Record<string,string>={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}
sets.order={cape:'sun',pad:'leaf',color:[221,142,45],length:1,width:1}
function tell(msg:string,seconds=2.7){$('toast').hidden=false;$('toast').textContent=msg;notice=seconds}
function unlock(){
 if(step===4){const o=$('kit').querySelector('[value=order]');o.disabled=false;o.textContent='Хранитель печати'}
}
function save(){
 try{
  localStorage.setItem(slot,JSON.stringify({progress,fit:$('fit').value,kit:$('kit').value,cut:$('cut').value,pads:$('pads').checked,cape:$('cape').checked,area:world.area,pos:world.pos}))
  $('saved').textContent='Сохранено в браузере'
 }catch{$('saved').textContent='Прогресс до закрытия страницы'}
}
function restore(){
 try{
  const s=JSON.parse(localStorage.getItem(slot)||'null')
  if(!s||!s.progress||!['available','active','complete'].includes(s.progress.quest)||!s.progress.skills||!s.progress.bag)return
  progress=s.progress;sync()
  if(['city','lodge'].includes(s.area)&&s.pos&&passable(s.area,s.pos))world.change(s.area,s.pos)
  for(const id of ['kit','fit','cut'])if(Array.from($(id).options).some((o:any)=>!o.disabled&&o.value===s[id]))$(id).value=s[id]
  for(const id of ['pads','cape'])$(id).checked=s[id]!==false
 }catch{}
}
const goal=()=>places[objective(progress,world.area)||'']||null
function stop(){route=[];held.clear();world.clear();stuck=0}
function walk(p:Point){
 if(paused||job||!ready||panels?.visible)return
 stop();route=path(world.area,world.pos,p)
}
function updateUI(){
 const g=goal(),f=world.nearby()
 const near=g&&g.area===world.area&&dist(g,world.pos)<=66
 $('zone').textContent=world.zone()?.name||'Оплот странников'
 $('horse').hidden=world.area!=='city'
 $('horse').textContent=world.mounted?'Спешиться · M':'В седло · M'
 $('quest').textContent=step===4?'Заказ выполнен · Хранитель печати':step===0?'Доступное задание · Медная печать':'Медная печать · '+g!.action
 $('hint').textContent=job?'Изготавливается медный слиток…':g?.hint||'Новый комплект доступен в экипировке. Можно продолжить прогулку.'
 $('go').hidden=!g||!!near
 $('go').textContent=route.length?'Остановиться':'Идти к цели'
 $('use').textContent=(places[nearbyId()]?.action||f?.name||'Осмотреться')+' · E'
}
function use(){
 if(!ready||paused||job||panels.visible)return
 stop()
 const id=nearbyId(),near=world.nearby()
 if(id==='ore'){world.dismount();perform('mine')}
 else if(id==='anvil'){tell('Откройте профессии (P), выберите рецепт и нажмите «Изготовить».',4)}
 else if(id==='lodge'||id==='exit'){world.interact();save()}
 else if(id){world.dismount();panels.open(id)}
 else if(near?.kind==='lodge'||near?.kind==='return'){world.interact();save()}
 else tell(near?.description||'Подойдите к объекту.')
 updateUI()
}
function ride(){if(ready&&!paused&&!job&&!panels.visible){world.toggleMount();updateUI()}}
function pause(){
 if(!ready||job)return
 paused=!paused;stop();$('pause').textContent=paused?'Продолжить':'Пауза'
 if(paused)tell('Пауза');else $('toast').hidden=true
}
function bind(){
 $('use').onclick=use;$('horse').onclick=ride;$('pause').onclick=pause
 $('go').onclick=()=>{const p=goal();if(route.length)stop();else if(p){
   walk(p)
   const end=route.findIndex(q=>dist(q,p)<=44)
   if(end>=0)route.length=end+1
  }
  updateUI()
 }
 $('bag').onclick=()=>panels.open('bag');$('character').onclick=()=>panels.open('character');$('professions').onclick=()=>panels.open('professions');$('journal').onclick=()=>panels.open('journal')
 for(const id of ['fit','kit','cut','pads','cape'])$(id).onchange=()=>{world.dismount();save()}
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  if(e.code==='Escape'){if(panels.visible)panels.close();else if(!$('gear').hidden)$('gear').hidden=true;else pause();return}
  if(job||paused)return
  if(e.code==='KeyE')use()
  else if(e.code==='KeyM')ride()
  else if(e.code==='KeyB')$('bag').click()
  else if(e.code==='KeyI'||e.code==='KeyC')$('character').click()
  else if(e.code==='KeyP')$('professions').click()
  else if(e.code==='KeyL')$('journal').click()
  else if(panels.visible)return
  else if(keys[e.code]){
   if(e.target instanceof HTMLSelectElement&&e.code.startsWith('Arrow'))return
   e.preventDefault();route=[];held.add(keys[e.code])
  }
 })
 window.addEventListener('keyup',e=>held.delete(keys[e.code]))
 window.addEventListener('blur',stop)
 window.addEventListener('pagehide',save)
 $('game').querySelector('canvas').addEventListener('pointerdown',(e:PointerEvent)=>{
  const b=(e.target as HTMLElement).getBoundingClientRect(),cam=world.camera(),s=world.area==='city'?CITY_SCALE:1
  const x=(e.clientX-b.left)*960/b.width,y=(e.clientY-b.top)*540/b.height
  const p=world.area==='city'&&x>=807&&x<=947&&y>=16&&y<111?{x:(x-807)*2400/140,y:(y-16)*2400/140}:{x:cam.x+x/s,y:cam.y+y/s}
  walk(p)
 })
}
function tick(){
 if(job>0){
  job=Math.max(0,job-1/60)
  if(!job){const r=act(progress,'craft',undefined,nearbyId());tell(r.message,4);sync();save();updateUI()}
 }
 if(panels?.visible)return
 const p=world.pos,threshold=world.mounted?2.45:1.26
 while(route.length&&dist(p,route[0])<threshold*1.45)route.shift()
 const next=route[0]
 if(next){
  const x=next.x-p.x,y=next.y-p.y
  world.key('a',x< -threshold);world.key('d',x>threshold);world.key('w',y< -threshold);world.key('s',y>threshold)
 }else for(const k of 'wasd')world.key(k,held.has(k))
 world.step()
 if(world.moving)walking+=1000/60
 else if(next&&++stuck>15){stop();tell('Путь преграждён. Выберите другую точку.')}
 if(world.moving)stuck=0
 if(notice>0&&(notice-=1/60)<=0)$('toast').hidden=true
}
function hero(c:CanvasRenderingContext2D,x:number,y:number,d:number){
 const fit=$('fit').value,kit=$('kit').value,dir=(8-d)%8
 const cut=$('cut').value,look=kit==='plain'?'plain':[kit,+$('pads').checked,+$('cape').checked,cut==='auto'&&kit==='order'?'ranger':cut].join(':')
 const signature=fit+look+dir
 if(signature!==key){
  const id=cache.get(fit,look,assets,dir)
  if(page)cache.release(page.id)
  page={id,img:cache.textures.get(id).getSourceImage()};key=signature
 }
 let phase=1
 if(world.moving){
  const ms:number[]=spec.fits[fit].ms
  let t=walking%ms.reduce((a:number,b:number)=>a+b,0)
  phase=0;while(phase<3&&t>=ms[phase])t-=ms[phase++]
 }
 const z=fit==='human'?.93:1.05
 c.drawImage(page.img,phase*112,0,112,112,x-56*z,y-104*z,112*z,112*z)
}
function extras(c:CanvasRenderingContext2D){
 const cam=world.camera(),s=world.area==='city'?CITY_SCALE:1,g=goal()
 c.save();c.scale(s,s);c.translate(-Math.round(cam.x),-Math.round(cam.y))
 if(route.length){
  c.fillStyle='#ffdc85';for(let i=0;i<route.length;i+=3){const p=route[i];c.beginPath();c.arc(p.x,p.y,2.4,0,Math.PI*2);c.fill()}
 }
 if(g){
  const y=g.y-36+Math.sin(world.elapsed*4)*4
  c.fillStyle='#ffd474';c.strokeStyle='#4b2d16';c.lineWidth=2
  c.beginPath();c.moveTo(g.x,y-11);c.lineTo(g.x+8,y);c.lineTo(g.x,y+11);c.lineTo(g.x-8,y);c.closePath();c.fill();c.stroke()
 }
 for(const [id,p] of Object.entries(places) as any){
  if(p.area!==world.area)continue
  const mark=id==='courier'&&progress.quest==='available'?'!':id==='keeper'&&progress.quest==='active'&&count(progress,'ingot')?'?':''
  if(mark){c.font='bold 34px Georgia';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#39250b';c.strokeText(mark,p.x,p.y-89);c.fillStyle='#ffce48';c.fillText(mark,p.x,p.y-89)}
 }
 c.restore()
 if(g&&world.area==='city'){
  c.fillStyle='#ffc358';c.strokeStyle='#32230c';c.lineWidth=1.5;c.beginPath();c.arc(807+g.x*140/2400,16+g.y*140/2400,4.2,0,2*Math.PI);c.fill();c.stroke()
 }
}
function workshop(c:CanvasRenderingContext2D){
 const draw=(n:number,x:number,y:number,w:number)=>c.drawImage(assets.city.station,n%3*344,Math.floor(n/3)*344,344,344,x-w/2,y-w/2,w,w)
 const t=(2.58-job)%0.86,i=job?[.18,.395,.48,.595,.695,.861].findIndex(x=>t<x):0
 draw(0,240,788,47);draw(1,240,771,24)
 c.drawImage(assets.city.forge,i*208,2*228,208,228,211-104*.45,772-206*.45,208*.45,228*.45)
 if(i===3||i===4)draw(2,240,755,55)
}
function create(this:any){
 const scene=this
 cache=new LookCache(scene.textures)
 art=new HubArt(assets.city)
 const id=cache.get('troll','ranger:1:1:auto',assets,7)
 npc=scene.textures.get(id).getSourceImage()
 // Insert the courier and smith into this scene's depth order without changing the original map.
 const layer=art as any,original=layer.object.bind(art)
 scenery.city.push({id:'courier',x:1260,y:1320,width:72},{id:'smith',x:233,y:802,width:95})
 for(const id of ['mining','smithing','vendor','ore'])scenery.city.push({id,x:places[id].x,y:places[id].y,width:72})
 scenery.lodge.push({id:'keeper',x:480,y:340,width:72});scenery.lodge.sort((a,b)=>a.y-b.y)
 scenery.city.sort((a,b)=>a.y-b.y)
 layer.object=(c:any,o:any,w:any)=>{
  if(o.id==='courier')c.drawImage(npc,112,0,112,112,1221,1247,78,78)
  else if(o.id==='smith')workshop(c)
  else if(o.id==='ore')c.drawImage(assets.city.station,0,344,344,344,o.x-25,o.y-37,50,50)
  else if(['mining','smithing','vendor','keeper'].includes(o.id)){c.drawImage(npc,112,0,112,112,o.x-39,o.y-73,78,78);c.font='12px Georgia';c.textAlign='center';c.fillStyle='#ffe2a0';c.fillText(places[o.id].action,o.x,o.y-76)}
  else original(c,o,w)
 }
 panels=makePanels(()=>progress,perform,stop,(kind)=>kind==='character'&&page?page.img:npc);restore();bind();ready=true;updateUI()
 tell(step===0?'У южных ворот вас ждёт гонец.':'Оплот странников',2)
 scene.game.events.on('postrender',()=>{
  const c=scene.game.context
  c.save();c.setTransform(1,0,0,1,0,0);art.draw(c,world,hero);extras(c);c.restore()
 })
 if(location.hash==='#test')Object.assign(window,{trial:{world,get step(){return step},get route(){return route},get job(){return job},get progress(){return progress},get key(){return key},tick,walk,cache}})
}
function update(now:number,dt:number){
 if(paused||!ready)return
 time+=Math.min(120,dt)
 while(time>=1000/60){tick();time-=1000/60}
 if(Math.floor(now/140)!==Math.floor((now-dt)/140))updateUI()
}
Promise.all(Object.values(assets).flatMap((f:any)=>Object.keys(f).map(async k=>{
 const img=new Image();img.src=f[k];await img.decode();f[k]=img
}))).then(()=>new Phaser.Game({type:Phaser.CANVAS,width:960,height:540,parent:'game',banner:false,audio:{noAudio:true},scene:{create,update}}))
 .catch(e=>tell(String(e)))
