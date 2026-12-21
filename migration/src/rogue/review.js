import {create} from '../../.generated/combat.js'
import {Campaign} from '../campaign.ts'
import {Drops,setPrisonAtlas} from '../drops.ts'
import {morelSeeds} from '../morel-combat.js'
import {shellSeeds} from '../burning-shell.js'
import {equipRogue} from './player.js'
import {stamp,shadow} from './paint.js'
const bench={x:296,y:216},bag={x:600,y:363},target={x:714,y:305}
const chest={kind:'chest',x:730,y:406,radius:23,state:'intact'}
const movement={KeyA:'a',KeyW:'w',KeyD:'d',KeyS:'s'}
const keys={...movement,ArrowUp:'arrowup',ArrowDown:'arrowdown',ArrowLeft:'arrowleft',ArrowRight:'arrowright'}
const elements=[[],['poison'],['fire'],['shadow']]
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const ease=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t))
const drops=[['IT-011','iron2',191,285],['IT-012','armor0',289,285],['IT-016','steel',215,186],['IT-013','crown',225,393]]
const gearKeys=['hood','vest','boots','bracers','crown','mask','monocle']
export class Review{
 constructor(images,mode=0,rank=0,wardrobe=[],blade=0,classic=false){
  this.images=images
  this.mode=mode;this.classic=classic
  this.time=this.seat=this.eat=this.loot=this.shake=this.total=0
  setPrisonAtlas(images.mycelium,images.treasury)
  const g=this.game=create(images,()=>document.createElement('canvas'),{hitSource:'N',layout:0,speed:105,stride:84,zoom:100,rate:3.9,chargeRate:1})
  if(mode){
   const run=this.run=new Campaign(g,(mode===1?morelSeeds:shellSeeds)[rank],'prison').current
   run.startGuardianDemo()
   // Only the review room pre-places equipment. Pickups go through the
   // campaign's normal grantDrop, slot replacement and single-use ledger.
   this.drops=new Drops()
   for(const [item,key,x,y] of drops)this.drops.add(0,key,'trinket',1,12,{x,y}).item=item
  }else{
   g.newRun(17)
   g.enter('quiet',0,false,{x:480,y:285,dir:0})
   g.bindBlocks([chest],()=>{})
   for(const k of wardrobe)g.wear(k,false)
   this.weapon(blade)
  }
  this.rig=equipRogue(g,images)
  this.switchArt(classic)
  this.held={}
 }
 switchArt(old){
  if(old&&!this.mode){
   this.stop();this.seat=this.eat=0;this.snack=this.rest=false
   Object.assign(this.rig.action,{seat:0,meal:0,food:false})
  }
  this.classic=old;this.rig.enabled=!old
  this.game.setDoll(old?undefined:this.rig.actor)
 }
 weapon(i){
  if(this.mode||!elements[i])return
  this.blade=i;this.game.configure('elements',elements[i])
 }
 get glide(){return this.rig.glide}
 get done(){return this.run&&(this.run.guardian.s.defeated||this.game.snapshot().death.finished)}
 get sitting(){return !!(this.seat||this.rest)}
 get p(){return this.game.snapshot().p}
 get gear(){return Object.values(this.game.snapshot().slots).filter(Boolean)}
 get prompt(){
  if(this.done)return this.run.guardian.s.defeated?'Победа':'Поражение'
  if(this.glide.blocked&&!this.glide.requested)return 'Для посадки отлетите в сторону'
  if(this.mode)return this.feedback>0?'Предмет надет':''
  if(this.eat)return 'Перекус'
  if(this.sitting)return 'E · Встать     F · Яблоко'
  if(this.loot)return 'Добыча собрана'
  if(this.goal)return this.goal===bench?'К скамье':'К добыче'
  if(!this.classic&&distance(this.p,bench)<68)return 'E · Сесть'
  if(!this.absent&&distance(this.p,bag)<57)return 'E · Подобрать'
  return ''
 }
 stop(){
  this.goal=null;this.game.clearInput();this.held={}
 }
 input(k,on=true){
  if(k==='stop'){this.stop();return}
  if(k==='art'){if(!this.glide.ticks&&!this.glide.requested)this.switchArt(on);return}
  if(k==='KeyV'&&on&&!this.classic&&!this.done&&!this.sitting&&!this.loot){
   if(this.goal)this.stop()
   this.snack=false
   this.glide.set(!this.glide.requested)
   return
  }
  if(!this.mode){
   if(k==='gear'&&gearKeys.includes(on)){this.game.wear(on,true);return}
   if(k==='weapon'){this.weapon(on);return}
   if(k==='clear'){this.game.action('clear');return}
   if(k==='KeyE'&&on){
    if(this.sitting||distance(this.p,bench)<68)k='sit'
    else if(distance(this.p,bag)<57)k='take'
   }
   if(k==='sit'&&on&&!this.classic){
    this.glide.set(false);this.stop()
    if(this.sitting){this.rest=false;this.eat=0;this.snack=false}
    else this.goal=bench
    return
   }
   if(k==='KeyF'&&on&&!this.classic){
    if(this.eat)return
    this.glide.set(false)
    if(!this.rest){this.stop();this.goal=bench}
    this.snack=true
    return
   }
   if(k==='take'&&on&&!this.absent){
    this.glide.set(false);this.stop();this.rest=false;this.snack=false;this.eat=0;this.goal=bag
    return
   }
   if(k==='face'&&!this.sitting){
    this.stop();this.p.dir=on;this.rig.motion.heading=on
    return
   }
  }
  if(on&&(movement[k]||keys[k]||k==='ShiftLeft')){
   if(this.goal)this.stop()
   this.rest=false;this.snack=false;this.eat=0
  }
  if(keys[k])this.held[keys[k]]=on
  if(k==='ShiftLeft'&&on&&!this.sitting&&!this.loot)this.game.action('smoke')
 }
 tick(){
  if(this.done)return
  const g=this.game,p=this.p
  this.time++
  if(this.shake)this.shake--
  if(this.absent)this.absent--
  if(this.feedback)this.feedback--
  const act=this.rig.action
  if(this.goal&&!this.seat&&!this.loot){
   // Walk around the low practice chest on the way back from the right wall.
   const q=this.goal
   let dx=q.x-p.x,dy=q.y-p.y
   if(p.x>chest.x-14&&p.y>chest.y-45&&!this.glide.ticks){
    dx=p.x>=chest.x?0:Math.min(dx,-52)
    dy=-60
    if(p.y>chest.y&&Math.abs(p.x-chest.x)<42){dx=-65;dy=0}
   }
   if(distance(p,q)<(q===bench?2.4:19)){
    this.stop()
    if(this.glide.ticks){this.goal=q}
    else if(q===bench){this.rest=true;p.dir=0}
    else {this.loot=1;p.dir=(Math.round(Math.atan2(-dx,dy)*4/Math.PI)+8)%8}
   }else{
    this.held={a:dx<-1.2,d:dx>1.2,w:dy<-1.2,s:dy>1.2}
   }
  }
  this.seat=Math.max(0,Math.min(24,this.seat+(this.rest?1:-1)))
  act.seat=ease(this.seat/24)
  if(this.snack&&this.seat===24){this.eat=1;this.snack=false}
  if(this.eat&&++this.eat>108)this.eat=0
  act.meal=this.eat?ease(this.eat/23)*(1-ease((this.eat-79)/25))*(.90+.10*Math.sin(this.eat*.25)):0
  act.food=this.eat>0&&this.eat<82
  if(this.loot){
   if(++this.loot===19){this.absent=240;this.total++}
   if(this.loot>=40)this.loot=0
  }
  if(this.loot)act.reach=ease(this.loot/19)*(1-ease((this.loot-19)/20))
  else delete act.reach
  if(this.seat||this.loot)g.clearInput()
  else for(const [name,on] of Object.entries(this.held))g.key(name,on)
  if(this.run){
   this.run.step()
   const n=this.drops.list(0).length
   this.drops.collect(0,g)
   if(this.drops.list(0).length<n)this.feedback=68
  }else{
   g.step()
   const shots=g.snapshot().projectiles
   for(let j=shots.length-1;j>=0;j--){
    const q=shots[j]
    if(Math.hypot(q.x-target.x,q.y-target.y+48)<32){this.shake=13;shots.splice(j,1)}
   }
  }
 }
 draw(c,zoom=1){
  const g=this.game,p=this.p,run=this.run,img=this.images.rogue096
  c.save()
  if(zoom!==1){
   const x=Math.max(480/zoom,Math.min(960-480/zoom,p.x))
   const y=Math.max(270/zoom,Math.min(540-270/zoom,p.y-37))
   c.translate(480,270);c.scale(zoom,zoom);c.translate(-x,-y)
  }
  if(run){
   g.terrain(c,run.doorStates(),run.space)
   run.debris.draw(c,run.space);g.floorHazards(c,run.traps);g.actors(c,false)
   for(const d of this.drops.list(0)){
    shadow(c,d.x,d.y,16,5)
    stamp(c,img,d.id,d.x,d.y-16+Math.sin(this.time*.09),26,25)
   }
  }else{
   c.drawImage(this.images.yard,0,0,960,540)
   const props=[
    [chest.y,()=>{shadow(c,chest.x,chest.y,30,7);stamp(c,img,'chest',chest.x,chest.y,45,32,0,.5,1)}],
    [bench.y-5,()=>{shadow(c,bench.x,bench.y-12,59,12);stamp(c,img,'bench',bench.x,bench.y-39,108,79)}],
    [target.y,()=>{shadow(c,target.x,target.y,40,9);stamp(c,img,'dummy',target.x,target.y,72,89,Math.sin(this.shake)*this.shake*.007,.5,1)}],
    [bag.y,()=>{if(!this.absent){shadow(c,bag.x,bag.y,17,5);stamp(c,img,'bag',bag.x,bag.y-16,30,33)}}]
   ]
   const depth=p.y+this.glide.air*45
   for(const [y,draw] of props)if(y<=depth)draw()
   this.fore=props.filter(([y])=>y>depth)
  }
  if(!g.snapshot().health.dead&&!this.seat)shadow(c,p.x,p.y-1,18-4*this.glide.air,5-this.glide.air,this.glide.air>0?'#27192a6e':'#37201c59')
  g.hero(c)
  if(run)g.actors(c,true)
  else for(const [,draw] of this.fore)draw()
  g.effects(c)
  c.restore()
  if(run&&zoom===1){c.save();g.hud(c);run.draw(c);c.restore()}
 }
}
