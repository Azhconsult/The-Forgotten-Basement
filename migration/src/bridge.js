// Temporary V5.11.1 boundary. One instance per lab, one shared simulation.
const cen=installBestiary(Encounters,Terrain,images,()=>dungeonSpace,sprout)
function start(mode='duel'){
  cen.reset();dungeonSpace=undefined;Challenge.stop();Relics.cancel();Spoils.dismiss()
  if(mode==='targets'){settings.layout=-1;WolfLab.enable(false)}else WolfLab.select(mode)
  clearInput()
  reset()
}
function key(k,down){
  const set=AIM[k]?attackKeys:keys
  if(!down){set.delete(k);return}
  if(set.has(k))return
  set.add(k)
  if(AIM[k])queuedAim=aimInput()
  else queued=input()
}
let momentumX=0,momentumY=0
let campaignDoll
let guardianArt
Encounters.define('keeper',{hp:138,radius:36,speed:0},()=>{},{draw(){}})
let dungeonStrike
function pruneBroken(){
 const bs=WolfLab.room.blocks
 for(let i=bs.length-1;i>=0;i--)if(bs[i].state==='destroyed')bs.splice(i,1)
}
function hitCover(x,y,u,v){
 if(!dungeonStrike||!dungeonSpace||dungeonSpace.legacyFixture)return
 const b=WolfLab.room.blocks.find(b=>segmentDistance(b.x,b.y,x,y+26,u,v+26)<=b.radius+2)
 if(b){dungeonStrike(b);pruneBroken()}
}
function snapshot(){
  const r=WolfLab.room
  return {p,slots,health:HurtRig.state(),rogue:RogueActions.state(),idle:IdleRig.state(),
    death:DeathRig.state(),fx:FX.state(),projectiles,attack,chargeState,shots,hits,cd,lastRelease,
    silk:cen.silk(r,p)||undefined,cenBusy:cen.busy()||undefined,actors:r.actors,kills:r.kills,time:r.time,zones:r.zones,arrows:r.arrows,pending:r.pending}
}
return {start,key,clearInput,gallery:WolfArt.gallery,settings,gearDefs,wear,step:(doors,space)=>{
   momentumX=momentumY=0
   dungeonSpace=space;dungeonDoors=doors;dungeonCrossing=undefined
   try{
    update(1/60)
    if(space?.zones){
     Object.assign(p,limitDungeonWalk(p,p,doors,space))
     const arch=space.plan?.architecture
     for(const a of WolfLab.room.actors){
      if(a.phase==='active'&&['jump','leap','dig'].includes(a.spec.skill))continue
      Object.assign(a,projectFloor(a,space))
      if(arch&&a.hp>0){
       // Reject knockback, separation or reinforcements on isolated ground.
       const nav=arch.nav,k=nav.near(a,1)
       if(k<0||arch.pits.some(q=>a.x>=q.x-6&&a.x<=q.x+q.w+6&&a.y>=q.y-6&&a.y<=q.y+q.h+6)){
        const nearest=k<0?nav.near(a,Math.max(nav.cols,nav.rows)):k
        if(nearest>=0)Object.assign(a,nav.point(nearest))
       }
      }
     }
     for(const a of WolfLab.room.actors)if(a.spec.cen)cen.advanceMotion(a,WolfLab.room.time)
     if(space.form==='bend'){
      for(const list of [projectiles,WolfLab.room.arrows])for(let i=list.length-1;i>=0;i--){
       const shot=list[i],q={x:shot.x,y:shot.y+26}
       if(Number.isFinite(q.x+q.y)&&projectFloor(q,space)!==q)list.splice(i,1)
      }
     }
    }
    return doors&&dungeonCrossing!==undefined&&atDungeonDoor(p,dungeonCrossing,doors,space)?dungeonCrossing:undefined
   }finally{dungeonDoors=undefined;dungeonCrossing=undefined}
  },snapshot,
  nextFloor(seed){Spoils.reset(seed);clearInput()},
  newRun(seed,health){
   guardianArt=undefined;cen.reset();dungeonSpace=undefined;Challenge.stop();Relics.begin(false);Spoils.reset(seed)
   FX.resetConfig();for(const key in slots)slots[key]=null
   // Laboratory tuning is not a permanent stat or a run benefit.
   Object.assign(settings,{hitSource:'N',layout:0,speed:105,stride:84,zoom:100,rate:3.9,chargeRate:1})
   Encounters.register('quiet','Переход',[])
   clearInput();reset();if(health)HurtRig.restoreDungeon(health)
  },
  enter(mode,layout,reward,arrival,keepWalking=false,space,formation){
   cen.reset()
   momentumX=momentumY=0
   dungeonSpace=space
   if(formation){Encounters.register('dungeon-fight','Подземелье',formation);mode='dungeon-fight'}
   const held=keepWalking?[...keys].filter(k=>['w','a','s','d'].includes(k)):[]
   Spoils.dismiss();settings.layout=layout;WolfLab.select(mode)
   clearInput();resetCombat();RogueActions.interrupt();IdleRig.reset();HurtRig.clearHazards()
   if(!space&&images.world091&&layout===2)for(const b of WolfLab.room.blocks)if(b.x===708&&b.y===184){b.x=550;b.y=156}
   if(space?.depth)for(const w of WolfLab.room.actors)scaleActor(w,space.depth)
   if(space&&space.cells.length>1&&!formation)for(const w of WolfLab.room.actors){w.x+=(space.width-960)/2;w.y+=(space.height-540)/2;Terrain.correct(w,WolfLab.room.blocks,w.spec.radius)}
   Object.assign(p,{x:480,y:285,moving:false,dir:0,frame:0,pose:'idle',hold:0},arrival||{})
   for(const k of held)keys.add(k)
   if(reward)Spoils.open('treasure')
  },
  fillMana:()=>RogueActions.changeMana(99),
  canTravel:()=>!HurtRig.state().dead&&!HurtRig.busy()&&!RogueActions.active(),
  collect:Spoils.take,
  summon:(type,x,y)=>sprout(WolfLab.room,type,x,y),
  guardHit:(n,x,y)=>HurtRig.hit(p,n,x,y,interruptForDamage),
  guardArt:fn=>{guardianArt=fn},
  bindBlocks(blocks,strike){
   const live=WolfLab.room.blocks
   live.length=0
   for(const b of blocks)if(b.state!=='destroyed'&&b.art!=='pit')live.push(b)
   dungeonStrike=strike
  },
  pruneBlocks:pruneBroken,
  aimDir(){const v=aimInput();return v?direction(...v):p.dir},
  blast(x,y){
   const room=WolfLab.room
   for(const a of [...room.actors])if(a.hp>0&&Math.hypot(a.x-x,a.y-y)<=88)room.damage(a,8)
   if(Math.hypot(p.x-x,p.y-y)<=88)HurtRig.hit(p,1,p.x-x,p.y-y,interruptForDamage)
  },
  itemIcon:Relics.icon,
  healDrop:n=>HurtRig.heal(n),grantDrop:id=>Relics.reward(id,false),
  complete(index){
   const r=WolfLab.room
   r.zones.length=r.arrows.length=0;HurtRig.clearHazards()
   Relics.clear(index);if(dungeonSpace?.legacyFixture)HurtRig.heal(1)
  },
  caption:()=>Challenge.active()?Challenge.caption():WolfLab.caption(),
  modifiers(){const {damage,rate,range,velocity,speed}=Relics.stats();return {damage,rate,range,velocity,speed}},
  catalog:RELICS.entries,choose:Relics.choose,claim:Relics.take,
  inventory:()=>({...Relics.state(),notice,route:Challenge.state(),spoils:Spoils.state()}),
  trail:(seed,retain)=>Challenge.start(seed,retain),
  
  preset,configure:FX.configure,config:FX.snapshot,showHP:WolfLab.setShowHP,
  action(id){
   const actions={drink:Relics.drink,extract:()=>Spoils.take(true),empty:()=>{Relics.begin();start("targets")},smoke:smokeStep,heal:()=>HurtRig.heal(),shield:HurtRig.addShield,refill:()=>!HurtRig.state().dead&&RogueActions.refill(),
    hit:directHurt,kill:fatalHit,shot:hostileShot,use:pickGear,breath:IdleRig.toggle,
    gear:()=>{groundMode='gear';groundGear.forEach(x=>x.taken=false)},
    runes:()=>{groundMode='fx';runeDefs.forEach(x=>x.taken=false)},
    clear:()=>{for(const k in slots)slots[k]=null},
    all:()=>{for(const k of ['vest','boots','bracers','crown','mask','monocle'])wear(k)}}
   return actions[id]()
  },
  hubHero(c,x,y,dir,frame,moving,animate=true){
   ctx=c;const sc=.56;if(animate)IdleRig.update(1/60,moving)
   if(moving){sprite(dir,frame,x,y,sc,false);drawGear('walk',dir,frame,x,y,sc)}
   else IdleRig.render(c,images,slots,dir,x,y,sc)
  },
  terrain(c,doors,space){
   ctx=c
   if(WolfLab.enabled()&&WolfLab.room.layout>=0){Heath.ground(c,WolfLab.room,doors,space);Challenge.gate(c)}
   else {c.drawImage(bg,0,0);drawGroundGear()}
   guardianArt?.(c,images,'ground');this.groundEffects(c)
  },
  floorHazards(c,traps){
   if(traps.tiles[0]?.kind&&images.casemates?.ready)return images.casemates.hazards(c,traps)
   for(const q of traps.tiles){
    const warn=traps.clock>=74
    if(traps.garden){
     const r=traps.active?traps.radius:warn?50:20
     c.fillStyle=traps.active?'#c73b97a8':warn?'#ef826445':'#271d3450'
     c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);c.fill()
     for(let i=0;i<12;i++){
      const a=i*Math.PI/6+traps.clock*.012
      c.fillStyle=traps.active?'#ff9cf6':warn?'#ffd66c':'#8cba56'
      c.fillRect(Math.round(q.x+r*Math.cos(a))-2,Math.round(q.y+r*Math.sin(a))-2,5,5)
     }
     prisonStamp(c,traps.active?14:12,q.x,q.y-7,traps.active?64:warn?42:25,images.monsters)
     continue
    }
    c.fillStyle=warn?'#d35432ab':'#261921a0';c.fillRect(q.x-24,q.y-21,48,42)
    c.strokeStyle=warn?'#ffd86d':'#aa8d64';c.lineWidth=2;c.strokeRect(q.x-24,q.y-21,48,42)
    if(traps.active)prisonStamp(c,14,q.x,q.y-6,58,images.rewards)
    else for(const i of [-12,0,12]){
     c.fillStyle=warn?'#ffd67f':'#201922';c.fillRect(q.x+i-3,q.y-9,6,18)
    }
   }
  },
  groundEffects(c){ctx=c;if(WolfLab.enabled()){SpiderArt.ground(c,WolfLab.room);cen.ground(c,WolfLab.room);if(!dungeonSpace?.theme){ArrowArt.guide(c,WolfLab.room);for(const w of WolfLab.room.actors)drawCharge(c,w)}}
  },
  actors(c,front){if(!front&&!WolfLab.room.actors.some(w=>w.keeperHurtbox&&!w.hidden))guardianArt?.(c,images,"body");if(WolfLab.enabled())WolfLab.draw(c,p.y,front)
   else if(!front&&targetsEnabled)for(const t of targets){drawTarget(t);FX.targetMark(c,t)}},
  setDoll(fn){campaignDoll=fn},
  hero(c,skipBody=false){
   ctx=c;RogueActions.drawTrail(c);Spoils.draw(c);Relics.draw(c)
   if(skipBody)return
   if(campaignDoll)campaignDoll(c,p,attack,HurtRig.state(),WolfLab.room.time,slots)
   else drawHero(.56*settings.zoom/100)
  },
  effects(c){ctx=c;if(WolfLab.enabled())ArrowArt.draw(c,WolfLab.room);drawCombat();HurtRig.drawWorld(c,p);RogueActions.drawPickup(c,images,p,.56*settings.zoom/100)},
  hud(c){guardianArt?.(c,images,"hud");c.save();if(dungeonSpace&&!dungeonSpace.legacyFixture&&!HurtRig.state().dead){
    // The expedition draws the shared health and supply panel above world props.
   }else{if(WolfLab.enabled()&&WolfLab.room.layout>=0)c.translate(0,-50);HurtRig.hud(c);if(!HurtRig.state().dead)RogueActions.hud(c)}c.restore();Challenge.draw(c);c.save();if(!dungeonSpace||dungeonSpace.legacyFixture)Spoils.label(c);c.restore()}
}
