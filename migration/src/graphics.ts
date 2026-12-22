import type Phaser from 'phaser'
export type Quality='auto'|'low'|'medium'|'high'
const key='tfb.graphics.v1'
export const qualityOptions:Quality[]=['auto','low','medium','high']
export function renderFactor(q:Quality,dpr:number,cssWidth:number){
 if(q==='low')return 1
 if(q==='medium')return 1.5
 if(q==='high')return 2
 return Math.max(1,Math.min(2,Math.ceil(Math.max(dpr,cssWidth/960)*2)/2))
}
export function readQuality(qa:boolean):Quality{
 const query=new URLSearchParams(location.search).get('graphics')
 if(qualityOptions.includes(query as Quality))return query as Quality
 if(qa)return 'low'
 try{const saved=localStorage.getItem(key);if(qualityOptions.includes(saved as Quality))return saved as Quality}catch{}
 return 'auto'
}
export function configureCamera(camera:Phaser.Cameras.Scene2D.Camera,factor:number){
 camera.setViewport(0,0,Math.round(960*factor),Math.round(540*factor))
 camera.setOrigin(0,0).setZoom(factor).setScroll(0,0).setRoundPixels(false)
}
export function installGraphics(game:Phaser.Game,scene:Phaser.Scene,initial:Quality){
 const root=document.getElementById('play')!,panel=document.createElement('div')
 panel.id='graphics-controls';panel.className='graphics-controls'
 const quality=document.createElement('select');quality.id='graphics-quality';quality.setAttribute('aria-label','Качество графики')
 for(const [value,label] of [['auto','Авто'],['low','Экономия · 960×540'],['medium','Чётко · 1440×810'],['high','Максимум · 1920×1080']]){
  const option=document.createElement('option');option.value=value;option.textContent=label;quality.append(option)
 }
 quality.value=initial
 const screen=document.createElement('button');screen.id='graphics-fullscreen';screen.type='button';screen.textContent='Полный экран'
 const stats=document.createElement('output');stats.id='graphics-fps';stats.setAttribute('aria-live','off')
 panel.append(quality,screen,stats);root.before(panel)
 let factor=game.canvas.width/960
 const apply=()=>{
  const next=renderFactor(quality.value as Quality,window.devicePixelRatio||1,root.clientWidth)
  if(next!==factor){factor=next;game.scale.setGameSize(Math.round(960*factor),Math.round(540*factor))}
  configureCamera(scene.cameras.main,factor)
  game.canvas.style.imageRendering='auto'
 }
 quality.addEventListener('change',()=>{try{localStorage.setItem(key,quality.value)}catch{}apply()})
 screen.onclick=async()=>{try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(root.requestFullscreen)await root.requestFullscreen()
  else stats.textContent='Полный экран не поддерживается браузером'
 }catch{stats.textContent='Браузер отклонил полноэкранный режим'}}
 const resize=()=>{if(quality.value==='auto')apply()}
 const full=()=>{screen.textContent=document.fullscreenElement?'Выйти из полноэкранного':'Полный экран';game.scale.refresh();resize()}
 window.addEventListener('resize',resize);document.addEventListener('fullscreenchange',full)
 const timer=window.setInterval(()=>{stats.textContent=game.canvas.width+'×'+game.canvas.height+' · '+Math.round(game.loop.actualFps)+' FPS'},1000)
 scene.events.once('shutdown',()=>{clearInterval(timer);window.removeEventListener('resize',resize);document.removeEventListener('fullscreenchange',full);panel.remove()})
 apply()
}
