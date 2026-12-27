import {tickShell} from './burning-shell.js'
import {ShellMotion} from './burning-shell-motion.js'
import {paintShell,shellMeter,shellGround,flameRunner} from './burning-shell-paint.js'
import {tickMorel} from './morel-combat.js'
import {MorelMotion} from './morel-motion.js'
import {duelShot} from './duel-fx.js'
import {paintMorel,morelGround} from './morel-paint.js'
import {KeeperMotion} from './keeper-motion.js'
import {orangeBudAtlas} from './arena-orange-palette.js'
import {paintKeeper,keeperGround} from './keeper-paint.js'
import {SporeMotion} from './spore-motion.js'
import {paintSpore,paintBud,sporeRoots} from './spore-paint.js'
import {sporeFrame,drawSpore} from './spore.js'
import {volley} from './volley.js'
import {selectBoss} from './boss-pool.js'
import {newGuardian,hurtGuardian,tickGuardian,ATTACKS,direction} from '../art/dungeon-003/guardian/boss-rules.mjs'
const bounds={left:90,right:870,top:130,bottom:463}
export class Guardian{
 route=undefined
 turn=0
 configure(route,seed,campaign=false){
  this.route=route;this.variant=selectBoss(seed,route.region,route.depth)
  this.s=newGuardian(480,295,this.variant.hp)
  this.keeper=this.variant.key==='prison-1-0'?new KeeperMotion(this.s):null
  this.spore=campaign&&this.variant.key==='prison-1-2'?new SporeMotion(this.s):null
  this.keeperBuds=campaign&&this.keeper?new SporeMotion(this.s):null
  this.orangeParts=null
  this.shell=this.variant.key==='prison-1-3'?new ShellMotion(this.s):null
  this.morel=this.variant.key==='prison-1-1'?new MorelMotion(this.s):null
 }
 s=newGuardian(480,295,138)
 age=0
 flash=0
 moving=false
 advanceCampaign(game){
  if(this.spore)this.spore.tick(this,game,false)
  else {this.tick(game);this.keeperBuds?.update(this.s,game.snapshot().actors)}
 }
 tick(game){
  if(this.shell)return tickShell(this,game)
  if(this.morel)return tickMorel(this,game)
  const s=this.s,{actors,p,health}=game.snapshot()
  if(s.defeated){this.age++;return}
  if(health.dead)return
  this.age++;this.flash=Math.max(0,this.flash-1)
  const v=this.variant,target=actors[0]
  if(v)for(const orb of game.snapshot().arrows)if(orb.curve)orb.a+=orb.curve
  if(target&&target.hp<s.hp){hurtGuardian(s,s.hp-target.hp);this.flash=6}
  if(s.hp>0&&Math.hypot(s.x-p.x,s.y-p.y)<52)game.guardHit(.5*(v?.damage??1),p.x-s.x,p.y-s.y)
  this.moving=false
  if(s.state==='idle'&&this.age>36&&Math.hypot(s.x-p.x,s.y-p.y)>94){
   this.moving=true;s.aim=Math.atan2(p.y-s.y,p.x-s.x)
   s.x+=Math.cos(s.aim)*(v?.speed??1.3);s.y+=Math.sin(s.aim)*(v?.speed??1.3)
  }
  if(v&&s.state==='idle'&&s.ticks===1){
   const attack=v.pattern[this.turn++%v.pattern.length]
   s.sequence=(s.phase===1?[0,1,2,3]:[3,0,1,2])[attack]
  }
  const active=s.state==='active'
  for(const e of tickGuardian(s,p,bounds)){
   if(e.type==='attack'){
    const {arrows}=game.snapshot()
    const shots=volley(this.route?.region,v,s,this.turn,this.route?.depth??0)
    if(this.keeper&&s.attack==='slam')for(const q of shots)q.keeperFire=true
    arrows.push(...shots.slice(0,Math.max(0,48-arrows.length)))
   }
   if(e.type==='attack'&&s.attack==='roots'&&this.route){
    // Frequent summoners keep their ground attacks but send smaller groups on early floors.
    const frequent=this.route.region==='prison'?v.id===1:v.id===3
    const crow=this.route.region==='garden'&&v.depth===1&&v.id===2
    const limit=crow?3:v.minions-Number(frequent&&this.route.depth<=2)
    for(const q of s.targets.slice(-limit)){
     const live=actors.filter(w=>w.hp>0).length
     if(live<6)game.summon(crow?'bird':this.route.region==='garden'?(v.id===3?'rat':'gnat'):'runner',q.x,q.y)
    }
   }
   if(e.type==='damage')game.guardHit(v?.rank?1:v?.5:e.halfHearts/2,p.x-s.x,p.y-s.y)
  }
  if(active&&s.state==='recover'&&v){s.ticks=Math.round(s.ticks*v.recovery*(s.phase===2?.82:1));this.recovery=s.ticks}
  if(!s.hp){
   game.snapshot().arrows.length=0
   for(const w of actors.slice(1))if(w.hp>0){w.hp=0;w.age=0;w.phase='dead'}
  }
  this.keeper?.update(this)
  if(target){target.x=s.x;target.y=s.y}
 }
 art(c,images,layer,actor){
  if(layer==='body'&&images.casemates?.volumeBoss){
   if(this.morel)return paintMorel(c,this,images.morelParts,true)
   return
  }
  // The standalone duel stops on victory and has no world exit atlas.
  if(layer==='ground'&&(this.morel||this.shell)&&this.s.defeated&&!images.world091)return
  if(this.shell){
   if(layer==='body'&&images.shellParts)return paintShell(c,images.shellParts,this,images.duelFx)
   if(layer==='ground'&&!this.s.defeated)return shellGround(c,this,images.duelFx)
   if(layer==='flame')return flameRunner(c,this)
  }
  if(layer==='duelShot'&&(this.morel||this.shell))return duelShot(c,images.duelFx,this.age,!!this.shell,this.variant.rank)
  if(layer==='body'&&this.morel&&images.morelParts)return paintMorel(c,this,images.morelParts)
  if(layer==='ground'&&this.morel&&!this.s.defeated)return morelGround(c,this,images.morelParts)
  if(layer==='body'&&this.keeper&&images.keeperParts)return paintKeeper(c,images.keeperParts,this)
  if(layer==='ground'&&this.keeper)keeperGround(c,this)
  if(layer==='ground'&&this.variant?.key==='prison-1-2')sporeRoots(c,images.sporeParts,this,ATTACKS.roots.windup)
  if(layer==='runner'){
   const bud=(this.keeperBuds||this.spore)?.buds.get(actor.id)
   if(!bud||!images.sporeParts)return false
   if(this.keeperBuds){this.orangeParts??=orangeBudAtlas(images.sporeParts);paintBud(c,this.orangeParts,actor,bud,0)}
   else paintBud(c,images.sporeParts,actor,bud,this.variant.tint)
   return true
  }
  if(layer==='body'&&this.s.hp&&this.spore&&images.sporeParts)
   return paintSpore(c,images.sporeParts,this,this.spore)
  const s=this.s,t=s.ticks,a=ATTACKS[s.attack],angle=s.aim
  c.save()
  if(layer==='ground'){
   if(!this.route&&(s.state==='windup'||s.state==='active'||s.state==='recover'&&t>a.recover-10)){
    const preparing=s.state==='windup',power=preparing?1-t/a.windup:1
    const cloud=(x,y,r,arc=Math.PI,n=32)=>{
     const g=c.createRadialGradient(x,y,0,x,y,r)
     if(this.route?.region==='garden'){
      g.addColorStop(0,'#93277826');g.addColorStop(.82,preparing?'#e353c864':'#ff829ad0');g.addColorStop(1,'#da528024')
     }else{
     g.addColorStop(0,'#ffb13426');g.addColorStop(.82,preparing?'#ff5a2066':'#ffb13e99');g.addColorStop(1,'#ff8b301a')}
     c.fillStyle=g;c.beginPath();c.moveTo(x,y);c.arc(x,y,r,angle-arc,angle+arc);c.closePath();c.fill()
     for(let i=0;i<n;i++){
      const theta=angle-arc+2*arc*i/n,rad=r*(i%2?.97:.49+.39*Math.sin(i*12+this.age*.06))
      const size=2+Math.floor(3*power)
      c.fillStyle=i%3?'#ffc547dc':'#ffe6a2'
      c.fillRect(Math.round(x+Math.cos(theta)*rad),Math.round(y+Math.sin(theta)*rad),size,size)
     }
    }
    if(preparing&&this.route&&t<=32){
     const shots=volley(this.route.region,this.variant,s,this.turn,this.route.depth)
     for(const q of shots){
      let x=q.x,y=q.y
      for(let j=1;j<=6;j++){
       const a=q.a+q.curve*(j*6-3)
       x+=Math.cos(a)*q.speed/10;y+=Math.sin(a)*q.speed/10
       if(x<65||x>895||y<85||y>480)break
       if(j<3)continue
       c.fillStyle=j===6?'#fff5b9':this.route.region==='garden'?'#ffaae2':'#ffaf58'
       c.fillRect(Math.round(x)-2,Math.round(y)-2,4,4)
      }
     }
    }
    if(s.attack==='charge'){
     let x=s.x,y=s.y
     const steps=preparing?a.active:s.state==='active'?t:0
     for(let i=0;i<=steps;i++){
      if(i%5===0||i===steps)cloud(x,y,a.radius,Math.PI,12)
      x=Math.max(bounds.left,Math.min(bounds.right,x+a.speed*Math.cos(angle)))
      y=Math.max(bounds.top,Math.min(bounds.bottom,y+a.speed*Math.sin(angle)))
     }
    }else for(const q of s.attack==='roots'?s.targets:[s]){
     cloud(q.x,q.y,a.radius,a.halfAngle)
     if(s.attack==='roots'&&!preparing&&!this.route)c.drawImage(images.mycelium,0,64,64,64,q.x-42,q.y-64,84,84)
    }
   }
   if(s.defeated&&this.route){
    if(this.route.region==='prison'&&this.route.depth<=2&&images.casemates?.ready){
     images.casemates.label(c,'stairs',650,263,112)
     c.restore()
     return
    }
    const garden=this.route.region==='garden'
    c.fillStyle='#160f1f88';c.beginPath();c.ellipse(650,270,61,24,0,0,Math.PI*2);c.fill()
    for(let i=0;i<15;i++){
     const a=i*2.4,r=54+8*Math.sin(i)
     c.fillStyle=garden?(i%2?'#b9cd56':'#588035'):(i%2?'#695d56':'#96806a')
     c.fillRect(650+Math.cos(a)*r,261+Math.sin(a)*r*.49,9,5)
    }
    c.drawImage(images.world091,garden?160:0,480,160,160,587,178,126,118)
   }else if(s.defeated)c.drawImage(images.treasury,Math.floor(this.age/9)%4*64,64,64,64,585,169,130,130)
  }else if(layer==='body'){
   const step=Math.floor(this.age/7)%4
   let pose=this.moving?['strideA','idle','strideB','idle'][step]:'idle'
   if(s.state==='windup')pose=t>a.windup*.7?'idle':s.attack==='charge'?'rush':'windup'
   if(s.state==='phaseShift')pose='windup'
   if(s.state==='active'||s.state==='recover'&&t>a.recover-19)pose=s.attack==='charge'?'rush':'slam'
   if(this.flash>3&&s.hp&&s.state==='recover'&&t<a.recover-19)pose='hurt'
   if(s.state==='dying')pose=t>68?'hurt':t>40?'slam':'fallen'
   if(s.defeated)pose='fallen'
   const dir=direction(angle),col={s:0,sw:1,se:1,w:2,e:2,nw:3,ne:3,n:4}[dir]
   const row=pose==='windup'||pose==='rush'?1:pose==='slam'||pose==='hurt'?2:0
   const frame=pose==='fallen'?15:col===4?12+row:row*4+col
   if(s.defeated)c.globalAlpha=.55
   const lift=this.moving?-Math.round(3*Math.abs(Math.sin(this.age*Math.PI/14))):
    s.state==='windup'?Math.round(5*t/a.windup)-5:
    s.state==='dying'?Math.round(6*Math.sin(Math.PI*t/90)):
    pose==='idle'?Math.round(2*Math.sin(this.age*.086)):0
   c.save();c.translate(Math.round(s.x),Math.round(s.y)+lift)
   if(dir.includes('e'))c.scale(-1,1)
   const boss=this.variant
   if(boss?.tint)c.filter='hue-rotate('+boss.tint+'deg) saturate(1.25)'
   const garden=this.route?.region==='garden'
   const beast=garden&&boss.depth===1&&(boss.id===1||boss.id===2)
   const strike=s.state==='active'||s.state==='windup'&&t<=10||s.state==='recover'&&t>a.recover-9||s.state==='phaseShift'||s.state==='dying'&&t>48
   if(!garden&&boss?.depth===1&&boss.id===2&&images.death092&&(!s.hp||images.attack092)){
    drawSpore(c,images,col,sporeFrame(s,this.age,this.moving,a,this.recovery??a?.recover))
   }else if(beast){
    const bird=boss.id===2
    const dying=s.state==='dying'||s.defeated
    const action=s.state==='windup'||s.state==='active'
    const k=dying?Math.max(0,Math.min(5,Math.floor((90-t)/15))):action?(s.state==='active'?5:bird&&s.attack==='roots'?Math.floor(this.age/5)%2+4:4):Math.floor(this.age/(bird?5:7))%4
    const size=bird?174:150
    c.drawImage(bird?images.crow091:images.boar091,96*k,96*(dying?5:col),96,96,-size/2,-size+16,size,size)
    if(bird&&s.state==='windup'&&s.attack==='roots'){
     const f=1-t/a.windup
     for(const side of [-1,1])c.drawImage(images.crow091,96*(Math.floor(this.age/4)%4),0,96,96,side*(36+60*f)-22,-85-50*f,44,44)
    }
   }else if(boss&&boss.index>=0){
    const idx=boss.index
    const tilt=s.state==='windup'?-.16*(1-t/a.windup):s.state==='active'?.14:this.moving?Math.sin(this.age*.26)*.065:0
    c.rotate(tilt)
    if(s.state==='dying'||s.defeated){c.rotate(-1.35*(s.defeated?1:1-t/90));c.globalAlpha=s.defeated?.18:Math.max(.18,t/90)}
    const atlas=strike?(garden?images.gardenStrike:images.prisonStrike):(garden?images.garden091:images.prison091)
    c.drawImage(atlas,idx%5*112,Math.floor(idx/5)*112,112,112,-73,-133,146,146)
   }else if(boss&&boss.frame>=0){
    c.rotate(s.state==='windup'?-.18*(1-t/a.windup):s.state==='active'?.16:this.moving?Math.sin(this.age*.26)*.075:0)
    if(s.state==='dying'||s.defeated){c.rotate(-1.35*(s.defeated?1:1-t/90));c.globalAlpha=s.defeated?.18:Math.max(.18,t/90)}
    const f=boss.frame,sz=150
    c.drawImage(strike?images.mobStrike:images.monsters,f%4*64,Math.floor(f/4)*64,64,64,-sz/2,-sz+14,sz,sz)
   }else if(!boss||boss.frame<0)c.drawImage(images.fungusBoss,frame%4*64,Math.floor(frame/4)*64,64,64,-75,-136,150,150)
   c.restore()
   if(s.state==='dying')for(let i=0;i<20;i++){
    c.fillStyle=i%2?'#fabe4a':'#9a804a'
    c.fillRect(s.x+Math.sin(i*9)*(90-t),s.y-30-(90-t)*(i%4)*.43,4,4)
   }
  }else if(!s.defeated){
   if((this.morel||this.shell)&&s.y<260&&Math.abs(s.x-480)<290)c.translate(0,this.shell?344:387)
   if(this.shell)shellMeter(c,this.shell)
   c.fillStyle='#140f0dec';c.fillRect(300,62,360,39)
   c.fillStyle=this.flash>3?'#fff4cd':s.phase===2?'#e46837':'#cf9e49';c.fillRect(306,88,348*s.hp/s.maxHp,7)
   if(s.state==='windup'){
    c.fillStyle='#ffbf5b'
    c.fillRect(306,97,348*(1-t/(this.shell?.wind??this.morel?.cue?.wind??a.windup)),3)
   }
   c.font='bold 16px Georgia';c.fillStyle='#fff0c1';c.textAlign='center'
   c.fillText(s.state==='phaseShift'?'Печать расколота!':(this.variant?.name??'Страж грибницы')+(s.phase===2?' · II':''),480,81)
  }
  c.restore()
 }
}
