import {count} from './progression.mjs'
const names:Record<string,string>={ore:'Медная руда',ingot:'Медный слиток',pickaxe:'Горняцкая кирка',hammer:'Кузнечный молот'}
const icons:Record<string,string>={ore:'◆',ingot:'▰',pickaxe:'⛏',hammer:'⚒'}
export function makePanels(state:()=>any,perform:(a:string,id?:string)=>void,onOpen:()=>void,portrait:(kind:string)=>CanvasImageSource){
 const el=document.createElement('div');el.id='modal';el.hidden=true;el.innerHTML='<div class="dialog" role="dialog" aria-modal="true"><button class="close" aria-label="Закрыть">×</button><div class="panel-content"></div></div>';document.getElementById('field')!.append(el)
 const content=el.querySelector('.panel-content') as HTMLElement
 let current=''
 const close=()=>{el.hidden=true;current=''}
 ;(el.querySelector('.close') as HTMLButtonElement).onclick=close
 const button=(label:string,action:string,id='')=>'<button data-action="'+action+'" data-id="'+id+'">'+label+'</button>'
 function open(kind:string){onOpen();current=kind;el.hidden=false;render()}
 function render(){if(!current)return;const s=state(),item=(id:string)=>icons[id]+' '+names[id],head=(name:string,title:string)=>'<div class="npc-head"><canvas width="76" height="76"></canvas><div><small>'+name+'</small><h2>'+title+'</h2></div></div>'
 let html=''
 if(current==='courier')html=head('Гонец Радан','Медная печать')+'<p>Странник, ордену нужна медь для новой печати. Изучи горное дело и кузнечное ремесло в западном квартале. Купи кирку и молот у торговца, добудь руду у медной жилы и выкуй слиток у наковальни. Отнеси слиток хранителю в Зал странников в Верхнем городе.</p><p><strong>Награда:</strong> 10 монет и комплект «Хранитель печати».</p>'+(s.quest==='available'?button('Принять','accept')+button('Отклонить','close'):'<p>Задание уже принято или выполнено.</p>')
 if(current==='mining'||current==='smithing'){const label=current==='mining'?'Горное дело':'Кузнечное дело';html=head(current==='mining'?'Горняк Бран':'Кузнец Торвин',label)+'<p>Обучение начальной профессии.</p>'+ (s.skills[current]?'<p>Профессия изучена.</p>':button('Изучить','learn',current))}
 if(current==='vendor')html=head('Торговец Мирон','Инструменты')+'<p>Монеты: '+s.coins+'</p>'+['pickaxe','hammer'].map(id=>'<div class="recipe">'+item(id)+' · '+(id==='pickaxe'?3:5)+' монет '+(count(s,id)||s.hand===id?'(куплено)':button('Купить','buy',id))+'</div>').join('')
 if(current==='bag'){const entries=Object.keys(s.bag).filter(id=>count(s,id)>0);html='<h2>Сумка</h2><p>Монеты: '+s.coins+'</p><div class="slots">'+Array.from({length:16},(_,i)=>{const id=entries[i];return id?'<div class="item-slot" title="'+names[id]+'"><b>'+icons[id]+'</b><span>'+names[id]+' ×'+count(s,id)+'</span>'+(['pickaxe','hammer'].includes(id)?button('Экипировать','equip',id):'')+'</div>':'<div class="item-slot empty"></div>'}).join('')+'</div>'}
 if(current==='character')html='<h2>Персонаж</h2><div class="npc-head"><canvas width="76" height="76"></canvas><div><strong>Правая рука</strong><p>'+(s.hand?item(s.hand):'Свободна')+'</p></div></div>'+(s.hand?button('Снять','unequip'):'')+['pickaxe','hammer'].filter(id=>count(s,id)).map(id=>button('В руку: '+names[id],'equip',id)).join('')+button('Примерочная','wardrobe')
 if(current==='professions')html='<h2>Профессии</h2><p>Горное дело: '+(s.skills.mining?'изучено':'не изучено')+'</p><p>Кузнечное дело: '+(s.skills.smithing?'изучено':'не изучено')+'</p>'+(s.skills.smithing?'<div class="recipe"><strong>▰ Медный слиток</strong><p>Ингредиенты: медная руда '+count(s,'ore')+'/1</p><p>Инструмент: кузнечный молот в руке. Место: наковальня.</p>'+button('Изготовить','craft')+'</div>':'<p>Рецепты доступны после обучения.</p>')
 if(current==='journal')html='<h2>Журнал заданий</h2><strong>Медная печать</strong><p>'+ (s.quest==='available'?'Поговорите с гонцом Раданом.':s.quest==='complete'?'Выполнено.':'Изучи горное и кузнечное дело, купи и экипируй инструменты, добудь руду за западным мостом, изготовь слиток и отнеси хранителю в Зал странников.')+'</p><p>Горное дело: '+(s.skills.mining?'✓':'—')+' · Кузнечное дело: '+(s.skills.smithing?'✓':'—')+'</p><p>Руда: '+count(s,'ore')+' · Слиток: '+count(s,'ingot')+'</p>'
 if(current==='keeper')html=head('Хранитель Эдрик','Медная печать')+'<p>Принёс медный слиток? Орден благодарит тебя.</p>'+(s.quest==='active'&&count(s,'ingot')?button('Завершить задание','turnIn'):'<p>Задание ещё не готово к сдаче.</p>')
 content.innerHTML=html
 const c=content.querySelector('canvas');if(c){const ctx=c.getContext('2d');const img=portrait(current);if(ctx&&img)ctx.drawImage(img,112,0,112,112,0,0,76,76)}
 }
 content.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button[data-action]') as HTMLButtonElement|null;if(!b)return;const a=b.dataset.action!;if(a==='close'){close();return}perform(a,b.dataset.id);if(['accept','turnIn','craft','wardrobe'].includes(a))close();else render()})
 return {open,close,render,get visible(){return !el.hidden}}
}
