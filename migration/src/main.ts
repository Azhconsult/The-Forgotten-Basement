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
const map:Record<string,string>={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowLeft:'arrowleft',ArrowRight:'arrowright',ArrowUp:'arrowup',ArrowDown:'arrowdown',Space:' '}
class HeathScene extends Phaser.Scene{
 controller!:View
 display!:Display
 clock=new FixedClock()
 preload(){
  this.load.on('loaderror',(f:Phaser.Loader.File)=>{throw Error('PNG '+f.key)})
  for(const [key,url] of Object.entries(urls))this.load.image(key,url)
 }
 create(){
  this.cameras.main.setViewport(0,0,960,540).setRoundPixels(false)
  const images=Object.fromEntries(Object.keys(urls).map(k=>[k,this.textures.get(k).getSourceImage() as HTMLImageElement]))
  this.display=new Display(this,images)
  const game=this.controller=create(images,()=>document.createElement('canvas'),{hitSource:'N',layout:0,speed:105,stride:84,zoom:100,rate:3.9,chargeRate:1}) as unknown as View
  const pause=(value:boolean)=>{this.clock.paused=value;el('pause').textContent=value?'Продолжить':'Пауза'}
  const restart=()=>{game.start(selected(game));this.clock.remainder=0;pause(false)}
  const sync=controls(game,restart)
  restart()
  el('pause').onclick=()=>pause(!this.clock.paused)
  el('restart').onclick=restart
  el('step').onclick=()=>{pause(true);game.step()}
  for(const {key,name} of game.gearDefs){
   const b=document.createElement('button'),icon=document.createElement('img')
   icon.src=images[key+'_icon'].src
   b.append(icon,name);b.dataset.key=key
   b.onclick=()=>game.wear(key,true)
   el('gear').append(b)
  }
  const keyboard=this.input.keyboard!
  keyboard.addCapture(['UP','DOWN','LEFT','RIGHT','SPACE'])
  keyboard.on('keydown',(e:KeyboardEvent)=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
   if(e.code==='KeyP')pause(!this.clock.paused)
   if(e.code==='KeyR')restart()
   if(e.code==='KeyQ')game.action('smoke')
   if(e.code==='KeyH')game.action('hit')
   if(e.code==='KeyK')game.action('kill')
   if(e.code==='KeyJ')game.action('shot')
   if(e.code==='KeyE'){game.action('use');sync()}
   if(map[e.code])game.key(map[e.code],true)
  })
  keyboard.on('keyup',(e:KeyboardEvent)=>{if(map[e.code])game.key(map[e.code],false)})
  const blur=()=>{game.clearInput();this.clock.remainder=0}
  this.game.events.on('blur',blur)
  this.events.once('shutdown',()=>this.game.events.off('blur',blur))
  if(location.search.includes('replay')){
   pause(true)
   Object.assign(window,{lab:game,scene:this})
  }
 }
 update(_:number,delta:number){
  const game=this.controller
  this.clock.advance(delta,game.step)
  this.display.present(game)
  const text=(this.clock.paused?'Ⅱ · ':'')+game.caption()
  if(el('status').textContent!==text)el('status').textContent=text
  const slots=Object.values(game.snapshot().slots)
  for(const b of el('gear').querySelectorAll('button'))b.classList.toggle('on',slots.some(x=>x&&x===b.dataset.key))
 }
}
new Phaser.Game({type:Phaser.CANVAS,width:960,height:540,parent:'play',scene:HeathScene,
 render:{antialias:false,roundPixels:false},fps:{smoothStep:false},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH}})
