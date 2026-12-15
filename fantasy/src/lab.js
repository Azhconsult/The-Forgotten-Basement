// Existing single-wolf API is retained for the regression suite.
const WolfLab=(()=>{
 const room=Encounters.world()
 let enabled=false,showHP=false
 function reset(){
  room.reset();Relics.resetPet()
  Heath.setup(room,enabled?Number(document.getElementById('landscape').value):-1)
 }
 function enable(value){enabled=!!value;room.reset('duel')}
 function select(id){enabled=true;room.reset(id)}
 function state(){return {...room.actors[0],enabled,showHP,kills:room.kills}}
 function advance(dt,hero){
  if(room.blocks.length)Terrain.correct(hero,room.blocks,16)
  const slots=room.targets()
  const n=FX.step(dt,projectiles,slots,true,(actor,amount,a)=>{room.damage(actor,amount);Conditions.apply(actor,a,room)})
  Relics.pet(dt,room)
  room.step(dt,hero,(dx,dy,amount)=>HurtRig.hit(hero,amount,dx,dy,interruptForDamage),HurtRig.state().dead)
  Challenge.tick()
  return n
 }
 function caption(){
  if(!enabled)return 'Мишени'
  const alive=room.actors.filter(w=>w.hp>0)
  if(HurtRig.state().dead)return 'Поражение · R'
  if(!alive.length)return 'Комната зачищена'
  const phase={chase:'погоня',windup:'подготовка',recovery:'восстановление',charge:'рывок'}
  return (room.speedAt(p)<1?'Паутина −20% · ':'')+(alive.length>1?'Врагов '+alive.length:phase[alive[0].phase])+
   (showHP?' · HP '+alive.map(w=>w.hp.toFixed(2)).join(' / '):'')
 }
 return {room,select,enable,reset,advance,caption,state,enabled:()=>enabled,setShowHP:v=>showHP=!!v,
  step:(...a)=>{if(enabled)room.step(...a)},targets:()=>enabled?room.targets():[],
  damage:n=>{if(enabled)room.damage(room.actors[0],n)},draw:(c,y,front)=>room.draw(c,y,front,showHP||Relics.has(901))}
})()
