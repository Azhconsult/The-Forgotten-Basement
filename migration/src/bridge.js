// Temporary V5.11.1 boundary. One instance per lab, one shared simulation.
function start(mode='duel'){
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
function snapshot(){
  const r=WolfLab.room
  return {p,slots,health:HurtRig.state(),rogue:RogueActions.state(),idle:IdleRig.state(),
    death:DeathRig.state(),fx:FX.state(),projectiles,attack,chargeState,shots,hits,cd,lastRelease,
    actors:r.actors,kills:r.kills,time:r.time,zones:r.zones,arrows:r.arrows,pending:r.pending}
}
return {start,key,clearInput,settings,gearDefs,wear,step:()=>update(1/60),snapshot,
  caption:WolfLab.caption,
  preset,configure:FX.configure,config:FX.snapshot,showHP:WolfLab.setShowHP,
  action(id){
   const actions={smoke:smokeStep,heal:()=>HurtRig.heal(),shield:HurtRig.addShield,refill:()=>!HurtRig.state().dead&&RogueActions.refill(),
    hit:directHurt,kill:fatalHit,shot:hostileShot,use:pickGear,breath:IdleRig.toggle,
    gear:()=>{groundMode='gear';groundGear.forEach(x=>x.taken=false)},
    runes:()=>{groundMode='fx';runeDefs.forEach(x=>x.taken=false)},
    clear:()=>{for(const k in slots)slots[k]=null},
    all:()=>{for(const k of ['vest','boots','bracers','crown','mask','monocle'])wear(k)}}
   return actions[id]()
  },
  terrain(c){
   ctx=c
   if(WolfLab.enabled()&&WolfLab.room.layout>=0)Heath.ground(c,WolfLab.room)
   else {c.drawImage(bg,0,0);drawGroundGear()}
  },
  actors(c,front){if(WolfLab.enabled())WolfLab.draw(c,p.y,front)
   else if(!front&&targetsEnabled)for(const t of targets){drawTarget(t);FX.targetMark(c,t)}},
  hero(c){ctx=c;RogueActions.drawTrail(c); drawHero(.56*settings.zoom/100)},
  effects(c){ctx=c;drawCombat();HurtRig.drawWorld(c,p);RogueActions.drawPickup(c,images,p,.56*settings.zoom/100)},
  hud(c){c.save();if(WolfLab.enabled()&&WolfLab.room.layout>=0)c.translate(0,-50);HurtRig.hud(c);if(!HurtRig.state().dead)RogueActions.hud(c);c.restore()}
}
