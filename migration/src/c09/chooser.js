import {races,opponent} from './game.js'

export function installChooser(hero,town,styles,talents,pause,start){
 const menu=document.createElement('dialog')
 menu.id='heroes'
 menu.setAttribute('aria-labelledby','heroes-title')
 menu.innerHTML=`
 <form method="dialog"><button class="dismiss" aria-label="Закрыть">×</button></form>
 <small>ОПЛОТ СТРАННИКОВ</small><h2 id="heroes-title">Выбор героя</h2>
 <div class="lineup"></div>
 <div class="choices"><label>Класс<select id="hero-class"></select></label>
 <label>Волосы<select id="hero-hair"><option>Исходные</option><option>Медные</option><option>Пепельные</option><option>Сливовые</option></select></label>
 <button class="enter" id="hero-apply">Войти в город</button></div>
 <p id="hero-talent"></p>
 <hr><h3>Тренировка с боссом</h3>
 <div class="choices"><label>Тюрьма · первый этаж<select id="hero-boss"></select></label>
 <label>Форма<select id="hero-rank"></select></label>
 <button id="hero-fight">Начать бой</button></div>
 <p>Выбранный герой сохранится. Награды и победы тренировки в кампанию не переносятся.</p>`
 document.body.append(menu)
 const get=id=>menu.querySelector('#hero-'+id)
 const lineup=menu.querySelector('.lineup'),cards=[]
 const hair=get('hair'),job=get('class'),boss=get('boss'),rank=get('rank')
 styles.forEach(([label],i)=>job.add(new Option(label,i)))
 for(let i=0;i<4;i++)boss.add(new Option(opponent(i,0).name,i))
 for(let i=0;i<6;i++)rank.add(new Option(i?opponent(1,i).name.split(' · ')[1]:'Обычная',i))
 let id=0
 function render(){
  cards.forEach((card,i)=>{
   const a=card.querySelector('canvas'),c=a.getContext('2d')
   c.clearRect(0,0,a.width,a.height)
   hero.preview(c,i,hair.selectedIndex,90,166,154)
   card.setAttribute('aria-pressed',String(i===id))
  })
  get('talent').textContent=talents[job.selectedIndex]
 }
 for(let i=0;i<10;i++){
  const b=document.createElement('button')
  b.dataset.model=String(i)
  b.innerHTML='<canvas width="180" height="180"></canvas>'+races[i>>1]+' · '+(i%2?'Ж':'М')
  b.onclick=()=>{id=i;render()}
  cards.push(b);lineup.append(b)
 }
 const show=()=>{
  if(menu.open||town.working||town.ui.root.hidden)return
  id=town.s.model;job.selectedIndex=town.s.style;hair.selectedIndex=town.s.dye
  town.stop();town.close();pause(true);render();menu.showModal();cards[id].focus()
 }
 const trigger=document.getElementById('choose-hero')
 trigger.onclick=town.chooseHero=show
 hair.onchange=job.onchange=render
 const accept=duel=>{
  if(!town.selectHero(id,hair.selectedIndex,job.selectedIndex))return
  menu.close()
  if(duel)start(opponent(boss.selectedIndex,rank.selectedIndex))
 }
 get('apply').onclick=()=>accept(false)
 get('fight').onclick=()=>accept(true)
 menu.onclose=()=>pause(false)
 return {menu,show,destroy(){menu.remove();trigger.onclick=town.chooseHero=null}}
}
