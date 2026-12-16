import {Expedition} from './run'
import {HubWorld} from './hub-world'
import {HubArt} from './hub-art'
import {encodeSave,parseSave,type HubLoadout} from './profile'
import {openStore,saveHub,saveReward,MemoryStore} from './storage'
import type {Gear} from './core'
import {controls,selected} from './lab'
import Phaser from 'phaser'
import urls from '../.generated/assets.js'
import {create} from '../.generated/combat.js'
import {FixedClock} from './core'
import {Display,type View} from './render'
declare const __VERSION__:string,__SHA__:string
const el=(id:string)=>document.getElementById(id)!
el('build').textContent='TECH  '+__VERSION__+' / '+__SHA__.slice(0,9)
el('build').title=__SHA__
if(location.protocol==='https:'&&!location.pathname.includes('/previous/')){
 const link=document.createElement('a')
 link.href='./previous/index.html';link.textContent='Предыдущая версия';link.style.color='#f5cb88'
 el('build').after(link)
}
const map:Record<string,string>={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowLeft:'arrowleft',ArrowRight:'arrowright',ArrowUp:'arrowup',ArrowDown:'arrowdown',Space:' '}
class HeathScene extends Phaser.Scene{
 controller!:View
 display!:Display
 clock=new FixedClock()
 expedition?:Expedition
 hub?:HubWorld
 hubArt!:HubArt
 hubNotice=''
 private city= new HubWorld()
 private cityView!:View
 galleryTime=0
 seek:number|null=null
 playing=true
 preload(){
  this.load.on('loaderror',(f:Phaser.Loader.File)=>{throw Error('PNG '+f.key)})
  for(const [key,url] of Object.entries(urls))this.load.image(key,url)
 }
 create(){
  this.cameras.main.setViewport(0,0,960,540).setRoundPixels(false)
  const images=Object.fromEntries(Object.keys(urls).map(k=>[k,this.textures.get(k).getSourceImage() as HTMLImageElement]))
  this.display=new Display(this,images)
  this.hubArt=new HubArt(images)
  const makeGame=()=>create(images,()=>document.createElement('canvas'),{hitSource:'N',layout:0,speed:105,stride:84,zoom:100,rate:3.9,chargeRate:1}) as unknown as View
  // One reusable simulation per context. Both consume the same archived combat code and textures.
  const laboratory=makeGame()
  this.cityView=makeGame()
  let expeditionGame:View|undefined
  let game=this.controller=laboratory
  const pause=(value:boolean)=>{this.clock.paused=value;el('pause').textContent=value?'Продолжить':'Пауза'}
  const mode=el('mode') as HTMLSelectElement,layout=el('layout') as HTMLSelectElement
  const restart=()=>{
   game.clearInput();this.hub?.clear()
   this.hub=undefined
   this.expedition=undefined
   const running=mode.value==='dungeon',city=mode.value==='hub'
   if(city)this.hub=this.city
   game=this.controller=running?(expeditionGame??=makeGame()):laboratory
   el('guide').hidden=!running
   el('hub-guide').hidden=!city
   el('hub-return').hidden=!(running||city)
   el('hub-panel').hidden=!city
   el('profile-tools').hidden=running
   layout.disabled=running||city
   for(const node of document.querySelectorAll<HTMLDetailsElement>('details:not(#gallery)'))node.hidden=running||city
   if(running)this.expedition=new Expedition(game,Number((el('seed') as HTMLInputElement).value))
   else if(city){this.hubNotice='';(el('gallery') as HTMLDetailsElement).open=false;el('hub-content').textContent='Исследуйте город. Подойдите к объекту и нажмите E.'}
   else if(mode.value.startsWith('route'))game.trail(Number((el('seed') as HTMLInputElement).value),mode.value==='route-keep')
   else game.start(selected(game))
   game.showHP((el('hp') as HTMLInputElement).checked)
   this.clock.remainder=0;pause(false)}
  const sync=controls(laboratory,restart)
  el('hp').onchange=e=>game.showHP((e.target as HTMLInputElement).checked)
  const profileNotice=el('profile-notice')
  const store=openStore().catch((e:unknown)=>{profileNotice.textContent='Хранилище недоступно: '+String(e);return new MemoryStore()})
  const showError=(e:unknown)=>{profileNotice.textContent='Ошибка: '+String(e)}
  const loadout=():HubLoadout=>({gear:Object.values(game.snapshot().slots).filter((g):g is Gear=>g!==null),attack:game.config()})
  const restore=(h:HubLoadout|null)=>{
   if(this.expedition||!h)return
   game.action('clear');for(const gear of h.gear)game.wear(gear,false)
   game.preset(h.attack);sync()
  }
  el('profile-save').onclick=async()=>{
   if(this.expedition)return
   const h=loadout()
   try{const db=await store;await saveHub(db,h);profileNotice.textContent=db instanceof MemoryStore?'Сборка в памяти; для сохранения используйте экспорт.':'Сборка лаборатории сохранена.'}catch(e){showError(e)}
  }
  el('profile-load').onclick=async()=>{
   if(this.expedition)return
   try{const s=await (await store).read();if(this.expedition)return;restore(s.hub);profileNotice.textContent=s.hub?'Сборка восстановлена.':'Нет сохранённой сборки.'}catch(e){showError(e)}
  }
  el('profile-export').onclick=async()=>{
   if(this.expedition)return
   try{const s=await (await store).read();(el('profile-json') as HTMLTextAreaElement).value=encodeSave(s);profileNotice.textContent='JSON готов для копирования.'}catch(e){showError(e)}
  }
  el('profile-import').onclick=async()=>{
   if(this.expedition)return
   try{const s=parseSave((el('profile-json') as HTMLTextAreaElement).value);const db=await store;if(this.expedition)return;await db.update(()=>s);restore(s.hub);profileNotice.textContent='Профиль импортирован.'}catch(e){showError(e)}
  }
  const shelf=el("shelf")
  for(const item of game.catalog){
   const b=document.createElement("button")
   b.textContent=item.name;b.title=item.designEffect;b.dataset.item=item.id
   b.onclick=()=>{mode.value="targets";layout.value="-1";game.choose(item.id);el("choice").textContent=item.id+" · "+item.designEffect}
   shelf.append(b)
  }
  el("take").onclick=()=>game.claim(false)
  el("enchant").onclick=()=>game.claim(true)
  el("dungeon").onclick=()=>{mode.value="dungeon";restart();sync()}
  el("route").onclick=()=>{mode.value="route";restart();sync()}
  el("keep").onclick=()=>{mode.value="route-keep";restart();sync()}
  if(!location.search.includes('replay'))mode.value='hub'
  restart()
  el('hub-return').onclick=()=>{mode.value='hub';restart();sync()}
  const interact=async()=>{
   const hub=this.hub;if(!hub)return
   const q=hub.interact();if(!q)return
   el('hub-content').textContent=q.name+' · '+q.description
   if(q.kind==='storage')try{const p=await (await store).read();if(this.hub===hub)el('hub-content').textContent=q.name+' · '+(p.profile.collection.join(', ')||'Коллекция пока пуста.')}catch(e){if(this.hub===hub)el('hub-content').textContent=String(e)}
   if(q.kind==='training'){mode.value='targets';layout.value='-1';restart();sync()}
   if(q.kind==='dungeon'){mode.value='dungeon';restart();sync()}
  }
  el('hub-interact').onclick=()=>{void interact()}
  el('pause').onclick=()=>pause(!this.clock.paused)
  el('restart').onclick=()=>{restart();sync()}
  el('step').onclick=()=>{pause(true);(this.hub?()=>this.hub!.step():this.expedition?.step??game.step)()}
  for(const {key,name} of game.gearDefs){
   const b=document.createElement('button'),icon=document.createElement('img')
   icon.src=images[key+'_icon'].src
   b.append(icon,name);b.dataset.key=key
   b.onclick=()=>game.wear(key,true)
   el('gear').append(b)
  }
  const play=(x:boolean)=>{this.playing=x;el('freeze').textContent=x?'Остановить':'Продолжить'}
  el('freeze').onclick=()=>play(!this.playing)
  el('advance').onclick=()=>{play(false);this.galleryTime+=1/60}
  el('seek').oninput=()=>{play(false);this.seek=Number((el('seek') as HTMLInputElement).value)/1000}
  el('pose').onchange=el('species').onchange=()=>{this.galleryTime=0;play(true)}
  el('gallery').ontoggle=()=>{game.clearInput();this.clock.remainder=0}
  const profileJson=el('profile-json')
  profileJson.addEventListener('focus',()=>game.clearInput())
  for(const name of ['keydown','keyup'])profileJson.addEventListener(name,e=>e.stopPropagation())
  const keyboard=this.input.keyboard!
  keyboard.addCapture(['UP','DOWN','LEFT','RIGHT','SPACE'])
  // Phaser replays queued events if multiple DOM inputs arrive between frames.
  const seen=new WeakSet<KeyboardEvent>()
  keyboard.on('keydown',(e:KeyboardEvent)=>{
   if(seen.has(e))return
   seen.add(e)
   if(e.target instanceof HTMLTextAreaElement||(e.target instanceof HTMLInputElement&&e.target.type==='number'))return
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
   if(e.code==='KeyP')pause(!this.clock.paused)
   if(e.code==='KeyR'){restart();sync()}
   if(this.hub){
    if(this.clock.paused)return
    if(e.code==='KeyE')void interact()
    else if(map[e.code])this.hub.key(map[e.code],true)
    return
   }
   if((el('gallery') as HTMLDetailsElement).open)return
   if(this.expedition){
    if(this.clock.paused||this.expedition.ended)return
    if(e.code==='KeyX')this.expedition.claim(true)
    if(e.code==='KeyE')this.expedition.use()
    if(e.code==='KeyB')this.expedition.use('secret')
    if(e.code==='KeyV')this.expedition.use('red')
   }else if(e.code==='KeyX')game.action('extract')
   if(e.code==='KeyF')game.action('drink')
   if(e.code==='KeyQ')game.action('smoke')
   if(!this.expedition&&e.code==='KeyH')game.action('hit')
   if(!this.expedition&&e.code==='KeyK')game.action('kill')
   if(!this.expedition&&e.code==='KeyJ')game.action('shot')
   if(!this.expedition&&e.code==='KeyE'){game.action('use');sync()}
   if(map[e.code])game.key(map[e.code],true)
  })
  keyboard.on('keyup',(e:KeyboardEvent)=>{if(seen.has(e))return;seen.add(e);if(map[e.code]){this.hub?.key(map[e.code],false);game.key(map[e.code],false)}})
  const blur=()=>{game.clearInput();this.hub?.clear();this.clock.remainder=0}
  this.game.events.on('blur',blur)
  this.events.once('shutdown',()=>this.game.events.off('blur',blur))
  if(location.search.includes('replay')){
   pause(true)
   Object.defineProperty(window,'lab',{get:()=>this.controller,configurable:true})
   Object.assign(window,{scene:this,profileQA:{read:async()=> (await store).read(),grant:async(event:string,id:import('./core').ItemID)=>saveReward(await store,event,id)}})
  }
 }
 update(_:number,delta:number){
  const game=this.controller
  if(this.hub){
   const hub=this.hub;this.clock.advance(delta,()=>hub.step());this.display.present(this.cityView,c=>this.hubArt.draw(c,hub,(...args)=>this.cityView.hubHero(...args)))
   el('status').textContent=(this.clock.paused?'Ⅱ · ':'')+(hub.zone()?.name??'Переход');return
  }
  if((el('gallery') as HTMLDetailsElement).open){
   const value=(id:string)=>(el(id) as HTMLSelectElement).value
   if(this.playing)this.galleryTime+=Math.min(.1,delta/1000)*Number(value('scale'))
   this.display.present(game,c=>{
    c.fillStyle='#1b211e';c.fillRect(0,0,960,540);c.translate(0,146)
    const result=game.gallery(c,value('species'),value('pose'),this.galleryTime,this.seek)
    this.galleryTime=result.elapsed;this.seek=null
    el('row').textContent=result.caption
    ;(el('seek') as HTMLInputElement).value=String(Math.floor(1000*result.elapsed/result.cycle))
   })
   return
  }
  this.clock.advance(delta,this.expedition?.step??game.step)
  this.display.present(game)
  this.expedition?.draw(this.display.commands)
  const text=(this.clock.paused?'Ⅱ · ':'')+(this.expedition?.caption()??game.caption())
  if(el('status').textContent!==text)el('status').textContent=text
  const bag=game.inventory()
  const info=[bag.profile||'C07',...bag.owned,bag.notice].filter(Boolean).join(' · ')
  if(el('bag').textContent!==info){
   el('bag').textContent=info
   for(const b of el('shelf').querySelectorAll('button'))b.classList.toggle('on',bag.owned.some(x=>x===b.dataset.item))
  }
  const slots=Object.values(game.snapshot().slots)
  for(const b of el('gear').querySelectorAll('button'))b.classList.toggle('on',slots.some(x=>x&&x===b.dataset.key))
 }
}
new Phaser.Game({type:Phaser.CANVAS,width:960,height:540,parent:'play',scene:HeathScene,
 render:{antialias:false,roundPixels:false},fps:{smoothStep:false},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH}})
