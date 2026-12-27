import {count as modelCount} from './c10/roster.js'
import {recordVictory,type Victory} from './chronicle'
import {type HubWorld,CITY_SCALE,passable,type Point} from './hub-world'
import {places,actors,dist,path,type Place} from './town'
import {GuildUI} from './guild-ui'
import {TownArt,duration} from './town-art'
import {buyBomb,credit,type Relic,valid,fresh,count,objective,items,equip,remove,slots,deliver,trade,train,reason,finish,recipes,type Item,type Slot,type Trade} from './guild'
const storageKey='tfb.world.guild.v1'
const keys:Record<string,string>={KeyB:'bag',KeyC:'hero',KeyI:'hero',KeyP:'jobs',KeyL:'log',Escape:'escape'}
export class Town{
 s=fresh()
 ui:GuildUI
 private route:Point[]=[]
 private stuck=0
 private job?:{kind:Trade,index:number,left:number,elapsed:number}
 private paused=false
 private focus=''
 constructor(private w:HubWorld,private art:TownArt,private interact:()=>void,restore:boolean){
  let warning=''
  try{
   const data=JSON.parse(localStorage.getItem(storageKey)||'null')
   if(data&&valid(data.state)){
    this.s={...fresh(),...data.state}
    if(restore&&['city','lodge'].includes(data.area)&&data.pos&&passable(data.area,data.pos))w.change(data.area,data.pos)
   }else if(data)throw Error()
  }catch{warning='Не удалось загрузить сохранение.'}
  w.prisonOpen=this.s.prisonOpen
  this.ui=new GuildUI(this.s,art,a=>this.command(a))
  if(warning)this.ui.tell(warning)
  window.addEventListener('pagehide',()=>this.save())
  const canvas=document.querySelector<HTMLCanvasElement>('#play canvas')!
  canvas.addEventListener('pointerdown',e=>{
   if(this.ui.root.hidden||this.paused||this.job||e.button!==0)return
   const b=canvas.getBoundingClientRect(),cam=w.camera(),z=w.area==='city'?CITY_SCALE:1
   const x=(e.clientX-b.left)*960/b.width,y=(e.clientY-b.top)*540/b.height
   const map=w.area==='city'&&x>=807&&x<947&&y>=16&&y<111
   const p=map?{x:(x-807)*2400/140,y:(y-16)*2400/140}:{x:cam.x+x/z,y:cam.y+y/z}
   const npc=actors.find(i=>places[i].area===w.area&&Math.abs(p.x-places[i].x)<28&&p.y<=places[i].y+8&&p.y>places[i].y-75)
   if(npc&&this.at(npc))this.open(npc)
   else this.walk(npc?places[npc]:p,!!npc)
  })
 }
 reward(run:string,id:string,coins:number,item?:Relic,apply?:()=>boolean,victories:Victory[]=[]){
  const next=structuredClone(this.s)
  for(const entry of victories)recordVictory(next.ledger,entry)
  if(!credit(next,run,id,coins,item)||!valid(next))return false
  const persist=(state:typeof next)=>localStorage.setItem(storageKey,JSON.stringify({state,area:this.w.area,pos:this.w.pos}))
  try{
   persist(next)
   if(apply&&!apply()){persist(this.s);return false}
   Object.assign(this.s,next)
   return true
  }catch{this.ui.tell('Не удалось сохранить награду.');return false}
 }
 save(){
  try{localStorage.setItem(storageKey,JSON.stringify({state:this.s,area:this.w.area,pos:this.w.pos}));return true}
  catch{this.ui.tell('Браузер не разрешил сохранить прогресс.');return false}
 }
 close(){this.ui.panel='';this.ui.bag=false;this.refresh()}
 show(active:boolean){
  this.ui.root.hidden=!active
  if(!active){this.stop();this.job=undefined;this.ui.node('work').hidden=true;this.close()}
  else this.refresh()
 }
 pause(value:boolean){this.paused=value;if(value)this.stop()}
 stop(){this.route=[];this.stuck=0;this.w.clear()}
 private walk(p:Point,approach=true){
  this.stop();this.close()
  const station=p===places.ore||p===places.anvil
  if(approach&&station){
   // Bring the hand to the exposed side of the work surface.
   this.route=path(this.w.area,this.w.pos,{x:p.x+34,y:p.y+4})
   return
  }
  this.route=path(this.w.area,this.w.pos,p)
  const end=this.route.findIndex(q=>dist(q,p)<=45)
  if(approach&&end>=0)this.route.length=end+1
 }
 private at(id:Place){const p=places[id];return this.w.area===p.area&&dist(p,this.w.pos)<=66}
 private nearest(){
  const p=this.w.pos
  return actors.filter(i=>this.at(i)).sort((a,b)=>dist(p,places[a])-dist(p,places[b]))[0] as Place|undefined
 }
 private goal(){return objective(this.s,this.w.area==='lodge')}
 private hint(){
  const i=this.goal(),s=this.s
  if(!i)return 'Заказ выполнен'
  if(i==='ore'&&s.wear.tool!=='pickaxe')return 'B · Наденьте кирку правой кнопкой'
  if(i==='anvil'&&s.wear.tool!=='hammer')return 'B · Наденьте молот правой кнопкой'
  if(i==='vendor')return 'Мирон · Купить '+(s.bag.ore?'молот':'кирку')
  return ({ore:'E · Добыть медь',anvil:'P · Изготовить слиток',lodge:'Войти в Зал странников',keeper:'Сдать слиток Эдрику',mining:'Бран · Изучить горное дело',smithing:'Торвин · Изучить ковку',courier:'Поговорить с Раданом',exit:'Вернуться в город'})[i]
 }
 private refresh(){
  this.ui.render(this.at('anvil'),this.hint())
  this.focus=''
 }
 private open(i:Place){
  this.stop()
  if(i==='ore'){this.start('mining',1);return}
  if(i==='anvil')this.ui.tab='smithing'
  this.ui.toggle(i==='anvil'?'jobs':i);this.refresh()
 }
 use(){
  if(this.job||this.paused)return true
  const i=this.nearest(),q=this.w.nearby()
  if(i&&(!q||dist(this.w.pos,places[i])<=dist(this.w.pos,q))){this.open(i);return true}
  this.stop();this.close();return false
 }
 plant(){
  if(this.job||this.paused||this.ui.panel||this.ui.bag||this.w.area!=='city')return
  const w=this.w
  if(!this.s.cityBombs){this.ui.tell('Нет бомб.');return}
  w.bombs.place(w.pos,w.dir,q=>passable('city',q),()=>{
   this.s.cityBombs--
   if(!this.save()){this.s.cityBombs++;return false}
   return true
  })
 }
 key(code:string){
  if(keys[code]){
   if(this.paused&&code!=='Escape')return true
   this.command(keys[code]);return true
  }
  if(this.job)return true
  if(['KeyW','KeyA','KeyS','KeyD'].includes(code)){
   if(this.route.length)this.stop()
   if(this.ui.panel||this.ui.bag)this.close()
  }
  return false
 }
 private command(a:string){
  const u=this.ui,s=this.s,[cmd,id,to]=a.split(' '),p=u.panel
  if(cmd==='escape'){u.toggle(cmd);this.refresh();return}
  if(this.paused||this.job){u.tell(this.job?'Дождитесь окончания работы.':'Игра на паузе.');return}
  if(cmd==='heroes'&&p==='hero'){this.chooseHero?.();return}
  if(cmd==='use'){this.interact();return}
  if(cmd==='go'||cmd==='goto'){
   const i=cmd==='go'?this.goal():id as Place
   if(i&&places[i].area===this.w.area)this.walk(places[i])
   else u.tell('Сначала вернитесь в город.')
   return
  }
  if(cmd==='stop'){this.stop();return}
  this.stop()
  const item=id as Item,slot=id as Slot
  let msg=''
  if(['hero','bag','jobs','log'].includes(cmd))u.toggle(cmd)
  if(cmd==='cut'&&p==='hero'){
   const styles=['auto','base','guard','ranger','sage']
   s.cut=styles[(styles.indexOf(s.cut)+1)%styles.length]
  }
  if(cmd==='style'&&p==='hero')s.style=(s.style+1)%8
  if(cmd==='fit'&&p==='hero')s.fit=s.fit==='human'?'troll':'human'
  if(cmd==='accept'&&p==='courier'&&this.at('courier')&&s.quest==='available'){s.quest='active';u.panel='';msg='Задание принято.'}
  if(cmd==='deliver'&&p==='keeper'&&this.at('keeper')){msg=deliver(s);if(s.quest==='complete')u.panel=''}
  if(cmd==='learn'&&(p==='mining'||p==='smithing')&&this.at(p))msg=train(s,p)
  if((cmd==='buy'||cmd==='sell')&&p==='vendor'&&this.at('vendor'))msg=trade(s,item,cmd==='buy')
  if(cmd==='charge'&&p==='vendor'&&this.at('vendor'))msg=buyBomb(s)
  if(cmd==='equip')msg=equip(s,item)
  if(cmd==='remove')msg=remove(s,slot)
  if(cmd==='move'&&id!==to){
   if(Object.hasOwn(slots,id)&&!isNaN(+to)){
    const target=s.cells[+to]
    if(target&&items[target].slot===slot){
     const old=s.wear[slot];msg=equip(s,target,slot)
     if(old){const j=s.cells.indexOf(old);s.cells[j]=null;s.cells[+to]=old}
    }else msg=remove(s,slot,+to)
   }else if(s.cells[+id]){
    if(Object.hasOwn(slots,to))msg=equip(s,s.cells[+id]!,to as Slot)
    else if(!isNaN(+to))[s.cells[+id],s.cells[+to]]=[s.cells[+to],s.cells[+id]]
   }
  }
  if(cmd==='details')u.expanded=!u.expanded
  if(cmd==='tab')u.tab=id as Trade
  if(cmd==='recipe'){u.index=+id;u.amount=1}
  if(cmd==='plus')u.amount=Math.min(999,u.amount+1)
  if(cmd==='minus')u.amount=Math.max(1,u.amount-1)
  if((cmd==='craft'||cmd==='all')&&p==='jobs'){
   const r=recipes[u.index]
   this.start('smithing',cmd==='all'?Math.max(1,Math.floor(count(s,r.input)/r.cost)):u.amount);return
  }
  if(msg)u.tell(msg)
  this.save();this.refresh()
 }
 private start(kind:Trade,left:number){
  const i=kind==='mining'?'ore':'anvil',index=this.ui.index
  const why=reason(this.s,kind,this.at(i),index,left)
  if(why){this.ui.tell(why);return}
  this.stop();this.close()
  const t=places[i],p=this.w.pos
  this.w.dir=(Math.round(Math.atan2(p.x-t.x,t.y-p.y)/(Math.PI/4))+8)%8
  this.job={kind,left,index,elapsed:0}
  this.ui.node('notice').hidden=true
 }
 tick(){
  const w=this.w,j=this.job
  if(w.area==='city'&&w.advanceBombs()){this.s.prisonOpen=true;this.save()}
  if(j){
   w.step();j.elapsed+=1000/60
   if(j.elapsed>=duration(j.kind)){
    const at=this.at(j.kind==='mining'?'ore':'anvil')
    const why=reason(this.s,j.kind,at,j.index)
    this.ui.tell(why||finish(this.s,j.kind,at,j.index));this.save()
    if(why||--j.left===0){this.job=undefined;this.ui.amount=1;this.refresh()}
    else j.elapsed=0
   }
   return
  }
  if(this.route.length){
   const t=w.area==='city'?1.65:1
   while(this.route.length&&dist(w.pos,this.route[0])<t*1.48)this.route.shift()
   const p=this.route[0]
   if(!p)this.stop()
   else{
    const x=p.x-w.pos.x,y=p.y-w.pos.y
    w.key('a',x< -t);w.key('d',x>t);w.key('w',y< -t);w.key('s',y>t)
   }
  }
  w.step()
  if(w.moving)this.stuck=0
  else if(this.route.length&&++this.stuck>15){this.stop();this.ui.tell('Путь преграждён. Выберите другую точку.')}
 }
 draw(c:CanvasRenderingContext2D){
  const u=this.ui,w=this.w,g=this.goal(),n=this.nearest(),j=this.job
  const bar=u.node('work');bar.hidden=!j
  if(j)bar.innerHTML='<i style="width:'+100*j.elapsed/duration(j.kind)+'%"></i>'+(j.kind==='mining'?'Добыча меди':items[recipes[j.index].out].name)+' · '+j.left
  const focus=[n,w.area,g,this.route.length>0,!!j,g&&this.at(g),this.hint(),u.bag].join('/')
  if(this.focus!==focus){
   this.focus=focus
   const track=u.node('track'),action=u.node('action')
   track.hidden=!!j||u.bag
   const go=g&&!this.at(g)&&!this.route.length
   track.innerHTML='<b>Медная печать</b><br>'+this.hint()+(this.route.length?'<br><button data-do="stop">Остановиться</button>':go?'<br><button data-do="go">К цели</button>':'')
   action.hidden=!n||!!j||u.bag||!!this.route.length
   action.textContent=n?'E · '+places[n].name:''
  }
  if(g&&w.area==='city'){
   c.save();c.fillStyle='#ffcb53';c.strokeStyle='#191509';c.lineWidth=1.5
   c.beginPath();c.arc(807+places[g].x*140/2400,16+places[g].y*140/2400,4.2,0,Math.PI*2);c.fill();c.stroke();c.restore()
  }
 }
 chooseHero?:()=>void
 get working(){return !!this.job}
 selectHero(model:number,dye:number,style:number){
  if(this.job||!Number.isInteger(model)||model<0||model>=modelCount||!Number.isInteger(dye)||dye<0||dye>3||!Number.isInteger(style)||style<0||style>7)return false
  Object.assign(this.s,{model,dye,style,fit:'human'})
  this.save();this.refresh()
  return true
 }
 volume?:import('./volume/scene.js').Volume
 walkHero?:import('./render').View['hubHero']
 hero=(c:CanvasRenderingContext2D)=>{
  if(this.volume?.active){
   const w=this.w,p={...w.pos,dir:w.dir},time=w.elapsed
   const frame={x:p.x-480,y:p.y-285,scale:1}
   const work=this.job?{kind:this.job.kind,phase:this.job.elapsed%860/860}:null
   const cv=this.volume.draw({p,time,health:{dead:false}},frame,this.s,null,[],null,1.35,work)
   if(cv){c.drawImage(cv,0,0,cv.width,cv.height,-96,-148,192,192);return}
  }
  if(!this.art.player&&this.s.fit==='human'&&!this.job&&this.walkHero){
   this.walkHero(c,0,0,this.w.dir,this.w.frame,this.w.moving)
  }else this.art.hero(c,this.s,this.w,this.job?.kind,this.job?.elapsed)
 }
 object=(c:CanvasRenderingContext2D,id:Place)=>this.art.object(c,id,this.s,this.goal(),this.job?.kind)
}
