// Laboratory mini-route, independent from the planned C01/C02 vertical slice.
const Challenge=(()=>{
 const order=['pack','trail','ambush'],labels=['Стая','Кабанья тропа','Лесная засада']
 let stage=-1,clears=[],score=0,ended=false,seed=1,layouts=[]
 const active=()=>stage>=0
 function stop(){stage=-1;ended=false;clears=[];score=0}
 function start(value,retain=false){
  Relics.begin(retain)
  stop()
  seed=Number(value)>>>0;Spoils.reset(seed)
  let x=seed
  const roll=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)}
  layouts=[0,1,2]
  for(let i=2;i>=1;i--){const j=roll(i+1);[layouts[i],layouts[j]]=[layouts[j],layouts[i]]}
  FX.resetConfig();refreshFx()
  if(!retain)for(const key in slots)slots[key]=null
  refreshGear()
  stage=0;enter(true)
 }
 function enter(first){
  Spoils.dismiss()
  const mode=order[stage]
  $('landscape').value=String(layouts[stage]);$('formation').value=mode
  $('species').value=['wolf','boar','archer'][stage];$('species').onchange()
  WolfLab.select(mode)
  clearInput()
  if(first)reset()
  else{
   resetCombat();RogueActions.interrupt();IdleRig.reset()
   Object.assign(p,{x:480,y:285,moving:false,dir:0,frame:0,pose:'idle',hold:0})
  }
  $('wolfToggle').textContent='К мишеням'
  cv.focus()
 }
 function tick(){
  if(!active()||ended||clears[stage]||HurtRig.state().dead)return
  const r=WolfLab.room
  if(r.kills!==r.actors.length)return
  r.zones.length=0;r.arrows.length=0
  clears[stage]={id:order[stage],seconds:+r.time.toFixed(2),hp:HurtRig.state().hp}
  score++;if(stage===0)Spoils.open('treasure')
  Relics.clear(stage);HurtRig.heal(1)
 }
 function use(){
  if(!active()||!clears[stage]||ended||HurtRig.busy()||RogueActions.active())return false
  if(Spoils.take())return true
  if(Math.hypot(p.x-480,p.y-115)>48)return false
  if(stage===2){ended=true;return true}
  stage++;enter(false);return true
 }
 function caption(){
  if(ended)return 'Маршрут пройден · '+score+'/3 · '+clears.reduce((sum,c)=>sum+c.seconds,0).toFixed(1)+' с'
  if(HurtRig.state().dead)return 'Поражение · R — начать заново'
  return (stage+1)+'/3 · '+labels[stage]+(clears[stage]?' · Зачищено · E у северного выхода':' · '+WolfLab.caption())
 }
 function draw(c){
  if(!active())return
  c.save()
  c.fillStyle='#151710e8';c.fillRect(638,6,267,36)
  c.fillStyle='#f2d89f';c.font='bold 14px system-ui'
  c.fillText((stage+1)+'/3   '+labels[stage]+'   ·   '+score+' / 3',654,29)
  if(clears[stage]){
   c.fillStyle='#151710ed';c.fillRect(305,149,350,34)
   c.fillStyle='#f6d794';c.textAlign='center'
   c.fillText(ended?'Вересковые рубежи пройдены':stage===2?'E у портала · завершить маршрут':'E у северных ворот · следующая комната',480,171)
  }
  c.restore()
 }
 return {gate:c=>{if(stage===2&&clears[stage])Heath.prop(c,'portal',480,57,100)},start,active,stop,tick,use,caption,draw,state:()=>({stage,clears,ended,seed,score,layouts})}
})()
