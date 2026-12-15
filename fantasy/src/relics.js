// R-004: one profile, persistent enchantments. The sandbox is opt-in.
const Relics=(()=>{
 const {entries,gear,cells}=RELICS,owned=new Set(),cleared=new Set(),bosses=new Set()
 const art=new Image(),arrow=new Image(),buttons=new Map()
 art.src='data:image/png;'+'base64,'+RELIC_PNG
 arrow.src='data:image/png;'+'base64,'+ARROW_PNG
 let selected=null,profile='',uses=0,lock=0,crown=0,petTimer=0,petShots=0,petHit=null,keep=false
 const has=n=>owned.has('IT-'+String(n).padStart(3,'0'))
 const set=()=>[11,12,13,16].filter(has).length
 const stats=()=>({
  damage:(profile==='WP02'?1.1:1)*(1+.05*(has(16)+has(31))),
  rate:profile==='WP02'?.9:1,
  range:(profile==='WP01'?1.1:1)*(has(3)?1.05:1),
  velocity:(profile==='WP01'?1.15:profile==='WP02'?.9:1)*(has(4)?1.05:1),
  speed:1+.05*(has(11)+(set()>=2)),weapon:profile
 })
 function compose(raw){
  if(!owned.size)return raw
  const spec={...raw,...stats()},e=new Set(raw.elements)
  if(has(1))e.add('cold')
  if(has(2))e.add('fire')
  spec.elements=Object.freeze([...e].sort())
  if(profile&&raw.shape==='knife')spec.shape=profile==='WP01'?'arrow':'orb'
  if(has(21))spec.shape='hammer'
  if(has(22))spec.split=true
  if(has(23))spec.motion='homing'
  if(has(24))spec.pierce=true
  if(has(25)&&spec.emission===1)spec.emission=2
  return Object.freeze(spec)
 }
 function icon(c,id,x,y,size){
  const k=cells.indexOf(id)
  if(k>=0&&art.complete)c.drawImage(art,k%4*64,Math.floor(k/4)*64,64,64,x-size/2,y-size/2,size,size)
  else if(gear[id]&&images[gear[id]+'_icon'])c.drawImage(images[gear[id]+'_icon'],x-size/2,y-size/2,size,size)
 }
 function sync(msg=''){
  for(const [id,b] of buttons){b.classList.toggle('owned',owned.has(id));b.classList.toggle('active',selected?.id===id)}
  const m=stats()
  $('inventory').textContent=(msg?msg+' · ':'')+'Собрано '+owned.size+' · '+(profile||'C07')+' · Урон ×'+m.damage.toFixed(2)+' · Скорость ×'+m.speed.toFixed(2)+' · Дозор '+Math.min(3,set())+'/3'+(has(51)?' · Фляга '+(2-uses)+'/2':'')
  $('extract').disabled=!selected?.weaponProfileId
  $('claim').disabled=!selected
 }
 function choose(id){
  if(Challenge.active()||WolfLab.enabled())chooseRoom('targets')
  const item=entries.find(x=>x.id===id)
  if(Math.hypot(p.x-532,p.y-285)>73){p.x=480;p.y=285}
  selected=owned.has(id)?null:item
  $('relicInfo').textContent=item.name+' · '+({common:'обычный',uncommon:'необычный',rare:'редкий'})[item.rarity]+' · '+(item.weaponProfileId?((profile||'C07')+' → '+item.weaponProfileId+' · '):'')+item.designEffect
  sync(selected?'На постаменте':'Уже получено')
 }
 function take(extract=false,reward=false){
  if(!selected||!reward&&WolfLab.enabled()||HurtRig.locked()||RogueActions.active()||!reward&&Math.hypot(p.x-532,p.y-285)>73)return false
  const item=selected,id=item.id
  if(owned.has(id)||extract&&!item.weaponProfileId)return false
  if(id==='PT-001'&&!HurtRig.heal()||id==='PT-002'&&!RogueActions.refill()){sync('Запас полон');return false}
  if(item.category==='weapon'&&!extract)profile=item.weaponProfileId
  if(!id.startsWith('PT-'))owned.add(id)
  if(id==='IT-012')HurtRig.capacity(6)
  if(gear[id])wear(gear[id])
  RogueActions.collect({x:reward?430:532,y:255,key:id,name:item.name},'relic')
  selected=null;sync(item.name)
  return true
 }
 function drink(){
  if(!has(51)||uses>=2||lock>1e-8||RogueActions.protected()||RogueActions.state().mana<3||!HurtRig.heal())return false
  RogueActions.changeMana(-3);uses++;lock=.25;sync('Восстановлено 1 HP');return true
 }
 function clear(id){
  if(cleared.has(id))return false
  cleared.add(id);RogueActions.changeMana(1)
  if(has(13)&&++crown===4){crown=0;if(!HurtRig.state().shield)HurtRig.addShield()}
  return true
 }
 function boss(region){
  if(bosses.has(region))return false
  bosses.add(region)
  if(set()<3||HurtRig.state().shield>=2)return false
  return HurtRig.addShield()
 }
 function begin(retain=false){
  if(!retain){
   for(const id of owned)if(gear[id]){const k=gear[id],slot=gearDef(k).slot;if(slots[slot]===k)slots[slot]=null}
   owned.clear();profile='';HurtRig.capacity(5)
  }
  refreshGear();keep=retain;selected=null;lock=uses=crown=0;cleared.clear();bosses.clear();resetPet();sync()
 }
 function resetPet(){petTimer=.5;petShots=0;petHit=null}
 function tick(dt){lock=Math.max(0,lock-dt)}
 function pet(dt,r){
  if(!has(41)||HurtRig.state().dead)return
  petTimer-=dt
  if(petTimer>1e-8)return
  const nearest=r.actors.filter(w=>w.hp&&Math.hypot(w.x-p.x,w.y-p.y)<=385&&Terrain.visible(p.x,p.y,w.x,w.y)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)||a.id-b.id)[0]
  if(!nearest)return
  petHit={x:nearest.x,y:nearest.y-25,time:r.time};petTimer=2/3.9;petShots++;r.damage(nearest,.25)
 }
 function draw(c){
  if(selected&&!WolfLab.enabled()&&Heath.ready()){
   Heath.prop(c,'altar',532,278,62);icon(c,selected.id,532,239,42)
   c.save();c.fillStyle='#282215';c.fillRect(500,306,64,20);c.fillStyle='#ffe9ad';c.font='bold 12px system-ui';c.textAlign='center';c.fillText('E',532,321);c.restore()
  }
  if(has(41)&&!HurtRig.state().dead){
   const t=WolfLab.room.time,x=p.x-35,y=p.y-51+Math.sin(t*6)*4
   if(petHit&&t-petHit.time<.12){c.save();c.strokeStyle='#ffdb76';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(petHit.x,petHit.y);c.stroke();c.restore()}
   icon(c,'firefly',x,y,29)
  }
 }
 function init(){
  for(const item of entries){
   const b=document.createElement('button'),c=document.createElement('canvas');c.width=c.height=64
   icon(c.getContext('2d'),item.id,32,32,62);b.append(c,document.createTextNode(item.id));b.title=item.name;b.setAttribute('aria-label',item.name)
   b.onclick=()=>choose(item.id);buttons.set(item.id,b);$('rack').append(b)
  }
  $('claim').onclick=()=>{if(!take())sync(selected?'Подойдите к постаменту или проверьте запас':'Выберите предмет');cv.focus()}
  $('extract').onclick=()=>{take(true);cv.focus()}
  $('emptyPack').onclick=()=>{begin();chooseRoom('targets')}
  $('drink').onclick=()=>{drink();cv.focus()}
  $('testPack').onclick=()=>{$('landscape').value='0';chooseRoom('pack')}
  $('keepTrail').onclick=()=>Challenge.start($('roomSeed').value,true)
  sync()
 }
 return {reward:(id,extract)=>{selected=entries.find(x=>x.id===id);const ok=take(extract,true);selected=null;return ok},init,has,stats,compose,choose,take,drink,clear,boss,begin,resetPet,tick,pet,draw,icon,art,arrow,
  ready:()=>art.complete&&art.naturalWidth===256,canCast:()=>lock<1e-8,pending:()=>!!selected,cancel:()=>{selected=null;sync()},
  state:()=>({owned:[...owned],profile,uses,keep,petShots,clears:cleared.size,crown})}
})()
