// Temporary V5.11.1 boundary. One instance per lab, one shared simulation.
function start(mode='duel'){
  WolfLab.select(mode)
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
  terrain(c){Heath.ground(c,WolfLab.room)},
  actors(c,front){WolfLab.draw(c,p.y,front)},
  hero(c){ctx=c; drawHero(.56*settings.zoom/100)},
  effects(c){ctx=c;drawCombat();HurtRig.drawWorld(c,p)},
  hud(c){c.save();c.translate(0,-50);HurtRig.hud(c);if(!HurtRig.state().dead)RogueActions.hud(c);c.restore()}
}
