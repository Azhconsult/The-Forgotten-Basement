import {HubWorld,scenery,CITY_SCALE,passable,type Point} from '../src/hub-world'
import {HubArt} from '../src/hub-art'
import {target,dist,path} from './quest'
declare const Phaser:any,assets:any,spec:any,sets:any,LookCache:any
const $=(id:string)=>document.getElementById(id) as any
const world=new HubWorld(),held=new Set<string>(),slot='tfb.city.seal.v1'
let art:HubArt,cache:any,step=0,paused=false,route:Point[]=[],job=0,walking=0,stuck=0,time=0,notice=0,ready=false
let key='',page:any,npc:any
const keys:Record<string,string>={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}
sets.order={cape:'sun',pad:'leaf',color:[221,142,45],length:1,width:1}
function tell(msg:string,seconds=2.7){$('toast').hidden=false;$('toast').textContent=msg;notice=seconds}
function unlock(){
 if(step===4){const o=$('kit').querySelector('[value=order]');o.disabled=false;o.textContent='Хранитель печати'}
}
function save(){
 try{
  localStorage.setItem(slot,JSON.stringify({step,fit:$('fit').value,kit:$('kit').value,cut:$('cut').value,pads:$('pads').checked,cape:$('cape').checked,area:world.area,pos:world.pos}))
  $('saved').textContent='Сохранено в браузере'
 }catch{$('saved').textContent='Прогресс до закрытия страницы'}
}
function restore(){
 try{
  const s=JSON.parse(localStorage.getItem(slot)||'null')
  if(!s||!Number.isInteger(s.step)||s.step<0||s.step>4)return
  step=s.step;unlock()
  if(['city','lodge'].includes(s.area)&&s.pos&&passable(s.area,s.pos))world.change(s.area,s.pos)
  for(const id of ['kit','fit','cut'])if(Array.from($(id).options).some((o:any)=>!o.disabled&&o.value===s[id]))$(id).value=s[id]
  for(const id of ['pads','cape'])$(id).checked=s[id]!==false
 }catch{}
}
const goal=()=>target(step,world.area)
function stop(){route=[];held.clear();world.clear();stuck=0}
function walk(p:Point){
 if(paused||job||!ready)return
 stop();route=path(world.area,world.pos,p)
}
function updateUI(){
 const g=goal(),f=world.nearby()
 const near=g&&dist(g,world.pos)<=66&&(world.area!=='lodge'||step===3||f?.kind==='return')
 $('zone').textContent=world.zone()?.name||'Оплот странников'
 $('horse').hidden=world.area!=='city'
 $('horse').textContent=world.mounted?'Спешиться · M':'В седло · M'
 $('quest').textContent=step===4?'Заказ выполнен · Хранитель печати':(step+1)+' / 4   ·   '+g!.action
 $('hint').textContent=job?'Кузнец чеканит знак ордена…':g?.hint||'Новый комплект доступен в экипировке. Можно продолжить прогулку.'
 $('go').hidden=!g||!!near
 $('go').textContent=route.length?'Остановиться':'Идти к цели'
 $('use').textContent=(near?g!.action:f?.name||'Осмотреться')+' · E'
}
function advance(){
 step++;unlock()
 if(step===4){
  $('kit').value='order';$('cut').value='auto';$('cape').checked=$('pads').checked=true
 }
 tell(['','Заказ принят. Заберите медь за западным мостом.','Медь получена. Теперь к кузнецу!','Печать готова. Отнесите её в Зал странников.','Получен комплект «Хранитель печати»'][step],4)
 save();updateUI()
}
function use(){
 if(!ready||paused||job)return
 stop()
 const g=goal(),near=world.nearby()
 if(g&&dist(world.pos,g)<=66&&((step<3&&world.area==='city')||(step===3&&world.area==='lodge'))){
  world.dismount()
  if(step===2){job=2.58;tell('Три удара — и печать готова.',2.5)}
  else advance()
 }else if(near?.kind==='lodge'||near?.kind==='return'){
  world.interact();save();tell(world.area==='city'?'Верхний город':'Зал странников')
 }else if(near?.kind==='exit'||near?.kind==='training')tell('В этой версии открыт городской маршрут.')
 else tell(near?.description||g?.hint||'Заказ выполнен.')
 updateUI()
}
function ride(){if(ready&&!paused&&!job){world.toggleMount();updateUI()}}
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
 $('bag').onclick=()=>{$('gear').hidden=!$('gear').hidden}
 for(const id of ['fit','kit','cut','pads','cape'])$(id).onchange=()=>{world.dismount();save()}
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  if(e.code==='Escape'){pause();return}
  if(job||paused)return
  if(e.code==='KeyE')use()
  else if(e.code==='KeyM')ride()
  else if(e.code==='KeyI')$('bag').click()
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
  if(!job)advance()
 }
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
  const y=g.y-(step===0?82:36)+Math.sin(world.elapsed*4)*4
  c.fillStyle='#ffd474';c.strokeStyle='#4b2d16';c.lineWidth=2
  c.beginPath();c.moveTo(g.x,y-11);c.lineTo(g.x+8,y);c.lineTo(g.x,y+11);c.lineTo(g.x-8,y);c.closePath();c.fill();c.stroke()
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
 scenery.city.sort((a,b)=>a.y-b.y)
 layer.object=(c:any,o:any,w:any)=>{
  if(o.id==='courier')c.drawImage(npc,112,0,112,112,1221,1247,78,78)
  else if(o.id==='smith')workshop(c)
  else original(c,o,w)
 }
 restore();bind();ready=true;updateUI()
 tell(step===0?'У южных ворот вас ждёт гонец.':'Оплот странников',2)
 scene.game.events.on('postrender',()=>{
  const c=scene.game.context
  c.save();c.setTransform(1,0,0,1,0,0);art.draw(c,world,hero);extras(c);c.restore()
 })
 if(location.hash==='#test')Object.assign(window,{trial:{world,get step(){return step},get route(){return route},get job(){return job},get key(){return key},tick,walk,cache}})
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
