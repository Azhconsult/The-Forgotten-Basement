import {clips} from './actor.js'
import {races,opponent} from './game.js'

export function installChooser(hero,town,styles,talents,pause,start){
 const menu=document.createElement('dialog')
 menu.id='heroes'
 menu.setAttribute('aria-labelledby','heroes-title')
 menu.innerHTML=`
 <form method="dialog"><button class="dismiss" aria-label="Закрыть">×</button></form>
 <small>ОПЛОТ СТРАННИКОВ</small><h2 id="heroes-title">Выбор героя</h2>
 <div class="bands"><button id="hero-original">Первые 10</button><button id="hero-new">Новые 12</button></div>
 <div class="lineup"></div>
 <details id="hero-studio"><summary>Ракурсы и движения</summary>
 <div class="kin-preview"><canvas width="364" height="330"></canvas><div>
 <strong id="hero-name"></strong>
 <label>Движение<select id="hero-clip"></select></label>
 <label>Снаряжение для просмотра<select id="hero-outfit"><option>Походное</option><option>Латы и шлем</option><option>Следопыт со щитом</option></select></label>
 <div class="bands"><button id="hero-left" aria-label="Повернуть влево">↶</button><button id="hero-pause">Пауза</button><button id="hero-right" aria-label="Повернуть вправо">↷</button></div>
 <div class="bands"><button id="hero-prev">Кадр −</button><output id="hero-phase"></output><button id="hero-next">Кадр +</button></div>
 </div></div></details>
 <div class="choices"><label>Класс<select id="hero-class"></select></label>
 <label>Оттенок<select id="hero-hair"><option>Исходные</option><option>Медные</option><option>Пепельные</option><option>Сливовые</option></select></label>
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
 let id=0,band=0,dir=0,frame=0,running=true,last=0,request=0
 const studio=get('studio'),view=studio.querySelector('canvas'),g=view.getContext('2d')
 const clip=get('clip'),outfit=get('outfit')
 const names=['Покой','Шаг','Бег','Удар','Бросок','Добыча','Подбор','Зелье','Полёт','Превращение']
 Object.keys(clips).forEach((a,i)=>clip.add(new Option(names[i],a)))
 function inspect(time){
  cancelAnimationFrame(request)
  if(!menu.open||!studio.open)return
  const a=clip.value,[n,fps]=clips[a]
  if(time&&running&&time-last>=1000/fps){
   frame=(frame+1)%n;last=time-((time-last)%(1000/fps))
  }
  g.clearRect(0,0,364,330)
  const look=[{},{coat:2,helmet:1,metal:1},{coat:1,shield:true}][outfit.selectedIndex]
  const scale=a==='fly'?193:a==='throw'||a==='strike'||a==='pick'?166:223
  hero.preview(g,id,hair.selectedIndex,182,a==='fly'?261:a==='throw'?193:271,scale,a,dir,frame,look)
  get('name').textContent=races[id>>1]+' · '+['Ю','ЮВ','В','СВ','С','СЗ','З','ЮЗ'][dir]
  get('phase').textContent=(frame+1)+' / '+n
  get('pause').textContent=running?'Пауза':'Пуск'
  if(running)request=requestAnimationFrame(inspect)
 }
 studio.ontoggle=()=>inspect()
 clip.onchange=()=>{frame=0;inspect()}
 outfit.onchange=()=>inspect()
 get('pause').onclick=()=>{running=!running;inspect()}
 for(const step of [-1,1]){
  get(step<0?'left':'right').onclick=()=>{dir=(dir+step+8)%8;inspect()}
  get(step<0?'prev':'next').onclick=()=>{const n=clips[clip.value][0];frame=(frame+n+step)%n;running=false;inspect()}
  get(step<0?'original':'new').onclick=()=>{band=+(step>0);render()}
 }
 function render(){
  get('original').setAttribute('aria-pressed',String(!band))
  get('new').setAttribute('aria-pressed',String(!!band))
  lineup.classList.toggle('new',!!band)
  inspect()
  cards.forEach((card,i)=>{
   card.hidden=(i>=10)!==!!band
   if(card.hidden)return
   const a=card.querySelector('canvas'),c=a.getContext('2d')
   c.clearRect(0,0,a.width,a.height)
   hero.preview(c,i,hair.selectedIndex,90,166,154)
   card.setAttribute('aria-pressed',String(i===id))
  })
  get('talent').textContent=races[id>>1]+' · '+(id%2?'Ж':'М')+' — '+talents[job.selectedIndex]
 }
 for(let i=0;i<races.length*2;i++){
  const b=document.createElement('button')
  b.dataset.model=String(i)
  b.innerHTML='<canvas width="180" height="180"></canvas>'+races[i>>1]+' · '+(i%2?'Ж':'М')
  b.onclick=()=>{id=i;render()}
  cards.push(b);lineup.append(b)
 }
 const show=()=>{
  if(menu.open||town.working||town.ui.root.hidden)return
  id=town.s.model;band=+(id>=10);job.selectedIndex=town.s.style;hair.selectedIndex=town.s.dye
  town.stop();town.close();pause(true);render();menu.showModal();inspect();cards[id].focus()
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
 menu.onclose=()=>{cancelAnimationFrame(request);pause(false)}
 return {menu,show,destroy(){menu.remove();trigger.onclick=town.chooseHero=null}}
}
