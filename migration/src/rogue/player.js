import {Glide,elevation} from './air.js'
import {Motion} from './motion.js'
import {drawRogue,blade} from './paint.js'
export function outfit(wear){
 return {torso:wear.coat==='order'||wear.coat==='guard',pads:!!wear.armor,back:!!wear.back,
  belt:wear.weapon==='knife',mantle:wear.coat==='sage',
  arms:wear.coat==='guard',head:wear.coat==='ranger'?'hood':null,feet:wear.coat==='order'}
}
const tints=['#b8eeff','#8dff84','#ffb43e','#e3a8ff']
export function knifeIndex(spec){
 const e=spec?.elements||[]
 return e.includes('poison')?1:e.includes('fire')?2:e.includes('shadow')||e.includes('storm')?3:0
}
// Called in the projectile's own local coordinate system, after the gameplay
// rotation and damage scale. The tip faces +X on the cropped atlas.
export function flight(c,img,index,age){
 c.save()
 const glow=c.createLinearGradient(-40,0,9,0)
 glow.addColorStop(0,tints[index]+'00');glow.addColorStop(.85,tints[index]+'c9');glow.addColorStop(1,'#fff4cd00')
 c.beginPath();c.moveTo(-44,0);c.lineTo(1,-3.3);c.lineTo(8,0);c.lineTo(1,3.3);c.closePath()
 c.fillStyle=glow;c.fill()
 blade(c,img,index,0,0,0,36)
 const u=age*5%1
 c.beginPath();c.moveTo(-2+13*u,-3);c.lineTo(1+13*u,.5);c.strokeStyle='#fff9df';c.lineWidth=1.3;c.stroke()
 c.restore()
}
// The combat pass emits layered rectangular sparks. Keep its element,
 // timing and history samples, then use a droplet, tongue or wisp silhouette.
const particles=new Map()
for(const [kind,colors] of [
 ['fire',['#a84424','#ec7c30','#ffdea0']],
 ['poison',['#365c36','#8ac74b','#d7ef98']],
 ['shadow',['#46305f','#9d70be','#ead4ff']]
])for(const color of colors)particles.set(color,kind)
function spark(c,kind,x,y,w,h){
 c.beginPath()
 if(kind==='poison')c.ellipse(x+w*.5,y+h*.5,w*.53,h*.53,0,0,Math.PI*2)
 else if(kind==='fire'){
  c.moveTo(x-w*.75,y+h*.16)
  c.bezierCurveTo(x,y+h*.27,x+w,y-h*.42,x+w,y+h*.54)
  c.bezierCurveTo(x+w,y+h*1.35,x,y+h*1.16,x-w*.75,y+h*.16)
 }else{
  c.moveTo(x-w*.55,y+h*.5)
  c.quadraticCurveTo(x+w*.5,y+h*.54,x+w*.52,y-h*.15)
  c.quadraticCurveTo(x+w*.52,y+h*.51,x+w*1.16,y+h*.5)
  c.quadraticCurveTo(x+w*.47,y+h*.51,x+w*.52,y+h*1.15)
  c.quadraticCurveTo(x+w*.47,y+h*.49,x-w*.55,y+h*.5)
 }
 c.fill()
}
export function equipRogue(game,images,clothes=null){
 const img=images.rogue096,m=new Motion()
 const fx=game.effects.bind(game),step=game.step.bind(game)
 const glide=new Glide(),launches=new WeakMap()
 const rig={motion:m,action:{},enabled:true,glide}
 let hold=null,source,pen,queue=[],i=0
 game.step=(...args)=>{
  const before=game.snapshot()
  glide.step(before.p,rig.enabled,before.health.dead)
  const result=step(...args)
  const {p,attack,lastRelease}=game.snapshot()
  m.advance(p,attack)
  rig.action.air=glide.air
  for(const shot of game.snapshot().projectiles){
   if(shot.spec.shape==='knife'&&!launches.has(shot))launches.set(shot,elevation(glide.air,m.clock))
  }
  if(!attack?.released)hold=null
  else if(!hold&&lastRelease)hold=[lastRelease.handX-p.x,lastRelease.handY-p.y]
  return result
 }
 rig.actor=(c,p,attack,health,time,slots)=>{
  const {rogue,death}=game.snapshot()
  const pick=rogue.pick
  const fall=health.dead?Math.min(1,death.elapsed/.56):0
  drawRogue(c,img,m,p,attack,clothes?clothes():slots,{anchor:hold,blade:knifeIndex(attack?.spec),
   reach:pick?.gesture?Math.sin(Math.PI*Math.min(1,pick.age/.38)):0,fall,...rig.action})
 }
 game.setDoll(rig.actor)
 game.effects=c=>{
  if(!rig.enabled)return fx(c)
  if(c!==source){
   source=c
   const draw=(sprite,...args)=>{
    if(sprite!==images.dagger||!queue[i])return c.drawImage(sprite,...args)
    const shot=queue[i++]
    flight(c,img,knifeIndex(shot.spec),shot.age)
   }
   const particle=(x,y,w,h)=>{
    const kind=w<=7&&h<=7&&particles.get(c.fillStyle)
    if(kind&&queue.some(q=>q.spec.elements.includes(kind)))spark(c,kind,x,y,w,h)
    else c.fillRect(x,y,w,h)
   }
   // Move the entire visual cast, including the elemental glow. Fade the
   // apparent height over the opening stretch without changing hit positions.
   const translate=(x,y)=>{
    const shot=queue[i]
    if(shot&&x===Math.round(shot.x)&&y===Math.round(shot.y)){
     const u=Math.max(0,1-shot.age/.26)
     y-=(launches.get(shot)||0)*u*u*(3-2*u)
    }
    c.translate(x,y)
   }
   const methods=new Map()
   pen=new Proxy(c,{set(target,key,value){target[key]=value;return true},get(target,key){
    if(key==='drawImage')return draw
    if(key==='translate')return translate
    if(key==='fillRect')return particle
    const v=target[key]
    if(typeof v!=='function')return v
    if(!methods.has(key))methods.set(key,v.bind(target))
    return methods.get(key)
   }})
  }
  i=0;queue=game.snapshot().projectiles.filter(q=>q.spec.shape==='knife')
  fx(pen)
 }
 return rig
}

// Opt-in adapter for the Phaser town, woodland and expedition scenes.
// The town inventory never leaks into a fresh dungeon run.
export function candidate(images,town,city,field){
 const open=()=>outfit(town.s.wear)
 const cityMotion=new Motion()
 const roaming=equipRogue(field,images,open)
 const old=town.walkHero
 const active=()=>town.s.fit==='human'&&town.s.style===0
 town.walkHero=(c,x,y,dir,frame,moving)=>{
  if(!active())return old(c,x,y,dir,frame,moving)
  drawRogue(c,images.rogue096,cityMotion,{x,y,dir},null,open())
 }
 let underground,owner
 return {
  flight(){
   if(underground?.enabled)underground.glide.set(!underground.glide.requested)
  },
  tick(){cityMotion.advance({...city.pos,dir:city.dir,moving:city.moving})},
  forest(fallback){
   roaming.enabled=active()
   return roaming.enabled?roaming.actor:fallback
  },
  dungeon(game,fallback,preview){
   if(owner!==game){
    underground=equipRogue(game,images)
    owner=game
   }
   underground.glide.set(false)
   underground.enabled=preview||active()
   return underground.enabled?underground.actor:fallback
  }
 }
}
