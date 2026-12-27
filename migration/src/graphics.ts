import type Phaser from 'phaser'
import type {CasematesArt} from './casemates/art'
import {viewOptions} from './view.ts'

type Quality='auto'|'economy'|'fine'|'ultra'
const storage='tfb.video.1'
export function resolution(width:number,dpr:number,quality:Quality){
 const native=width*Math.min(4,Math.max(1,dpr))/960
 // Exact 16:9 integer buffers, with a bounded supersampling budget.
 const ratio=quality==='economy'?1:quality==='ultra'?Math.min(3,Math.max(2,native*1.25)):
  quality==='fine'?Math.min(2.5,Math.max(1.5,native)):Math.min(2,Math.max(1,native))
 const units=Math.ceil(ratio*60-1e-6)
 return {width:units*16,height:units*9,scale:units/60}
}
export function graphics(scene:Phaser.Scene,art:CasematesArt,pause:(b:boolean)=>void,paused:()=>boolean){
 const root=document.documentElement,play=document.getElementById('play')!,canvas=scene.game.canvas
 const menu=document.createElement('dialog'),button=document.createElement('button'),full=document.createElement('button')
 const meter=document.createElement('output')
 menu.id='video';menu.setAttribute('aria-labelledby','videoTitle')
 button.id='videoButton';button.textContent='Графика · F9'
 full.id='fullscreen';meter.id='fps';meter.hidden=true
 document.querySelector('nav')!.append(button,full)
 document.body.append(menu,meter)
 menu.innerHTML=`<form method="dialog">
  <small>THE FORGOTTEN BASEMENT</small><h2 id="videoTitle">Графика</h2>
  <label>Разрешение<select id="quality">
  <option value="auto">Авто · по экрану</option><option value="economy">Экономное · 960 × 540</option>
  <option value="fine">Высокое · до 2400 × 1350</option><option value="ultra">Максимум · до 2880 × 1620</option></select></label>
  <label>Большие залы<select id="framing"><option value="follow">Следовать за героем</option><option value="overview">Показать целиком</option></select></label>
  <label><input id="volume" type="checkbox" checked> Объёмные модели</label>
  <label>Отрисовка 3D<select id="volumeMode"><option value="auto">Авто</option>
  <option value="gpu">WebGL 2</option><option value="cpu">Процессор</option></select></label>
  <label><input id="highlight" type="checkbox" checked> Подсвечивать добычу</label>
  <label><input id="counter" type="checkbox"> Показывать FPS</label>
  <output id="buffer"></output>
  <div><button id="expand" type="button"></button><button autofocus>Готово</button></div></form>`
 const find=<T extends HTMLElement>(id:string)=>menu.querySelector<T>('#'+id)!
 const quality=find<HTMLSelectElement>('quality'),frame=find<HTMLSelectElement>('framing')
 const highlight=find<HTMLInputElement>('highlight'),fps=find<HTMLInputElement>('counter')
 const expand=find<HTMLButtonElement>('expand')
 try{
  const prefs=JSON.parse(localStorage.getItem(storage)??'{}')
  if(['auto','economy','fine','ultra'].includes(prefs.quality))quality.value=prefs.quality
  if(prefs.frameVersion===2&&['follow','overview'].includes(prefs.frame))frame.value=prefs.frame
  find<HTMLInputElement>("volume").checked=prefs.volume!==false
  if(["auto","gpu","cpu"].includes(prefs.backend))find<HTMLSelectElement>("volumeMode").value=prefs.backend
  fps.checked=prefs.fps===true;highlight.checked=prefs.highlight!==false
 }catch{/* Standalone files may have no storage. */}
 let token=0,previous=false
 function resize(){
  token=0
  const size=resolution(play.clientWidth||960,window.devicePixelRatio,quality.value as Quality)
  if(canvas.width!==size.width||canvas.height!==size.height)scene.scale.setGameSize(size.width,size.height)
  scene.cameras.main.setViewport(0,0,size.width,size.height).setOrigin(0,0).setZoom(size.scale).setScroll(0,0)
  scene.scale.refresh()
  const ctx=canvas.getContext('2d')!
  ctx.imageSmoothingEnabled=true
  ctx.imageSmoothingQuality=quality.value==='ultra'?'high':'medium'
  art.setDensity(size.scale)
  find('buffer').textContent='Кадр  '+size.width+' × '+size.height+'   ·   Экран  '+Math.round(devicePixelRatio*play.clientWidth)+' × '+Math.round(devicePixelRatio*play.clientHeight)
 }
 function queue(){if(!token)token=requestAnimationFrame(resize)}
 function apply(){
  viewOptions.overview=frame.value==='overview'
  viewOptions.highlight=highlight.checked;meter.hidden=!fps.checked
  count=0;time=performance.now()
  queue()
 }
 menu.onchange=()=>{
  apply()
  try{localStorage.setItem(storage,JSON.stringify({backend:find<HTMLSelectElement>("volumeMode").value,volume:find<HTMLInputElement>("volume").checked,quality:quality.value,frame:frame.value,frameVersion:2,fps:fps.checked,highlight:highlight.checked}))}catch{}
 }
 const isFull=()=>!!document.fullscreenElement||root.classList.contains('expanded')
 function sync(){
  root.classList.toggle('cinema',isFull())
  full.textContent=expand.textContent=isFull()?'В окно · F10':'Во весь экран · F10'
  queue()
 }
 async function toggle(){
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(root.classList.contains('expanded'))root.classList.remove('expanded')
  else {
   try{await root.requestFullscreen()}catch{root.classList.add('expanded')}
  }
  sync()
 }
 full.onclick=expand.onclick=()=>void toggle()
 document.addEventListener('fullscreenchange',sync)
 button.onclick=()=>{
  if(menu.open){menu.close();return}
  if(document.querySelector('dialog[open]'))return
  previous=paused();pause(true);menu.showModal()
 }
 menu.onclose=()=>pause(previous)
 window.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&root.classList.contains('expanded')&&!document.querySelector('dialog[open]')){
   e.preventDefault();e.stopImmediatePropagation();void toggle();return
  }
  if(e.code==='F9'||e.code==='F10'){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat){if(e.code==='F9')button.click();else void toggle()}
  }else if(menu.open)e.stopImmediatePropagation()
 },true)
 const observer=new ResizeObserver(queue)
 observer.observe(play);window.addEventListener('resize',queue)
 // Moving between screens can change devicePixelRatio without a CSS resize.
 function watchDensity(){
  const mq=window.matchMedia('(resolution: '+window.devicePixelRatio+'dppx)')
  mq.addEventListener('change',()=>{watchDensity();queue()},{once:true})
 }
 watchDensity()
 let count=0,time=performance.now()
 scene.events.on('postupdate',()=>{
  if(meter.hidden)return
  count++
  const now=performance.now()
  if(now-time>650){meter.textContent=Math.round(count*1000/(now-time))+' FPS';time=now;count=0}
 })
 sync();apply()
 return menu
}
