import type {View} from './render'
import type {Mode,Attack,Action} from './core'
const get=(id:string)=>document.getElementById(id)!
export function controls(v:View,restart:()=>void){
 const mode=get('mode') as HTMLSelectElement,layout=get('layout') as HTMLSelectElement
 mode.onchange=()=>{
  if(mode.value==='targets')layout.value='-1'
  else if(layout.value==='-1')layout.value='0'
  restart();sync()
 }
 layout.onchange=restart
 const select=(k:keyof Attack,opts:string[],names:string[])=>{
  const label=document.createElement('label')
  const s=document.createElement('select')
  opts.forEach((value,i)=>s.add(new Option(names[i],value)))
  s.id=k
  s.onchange=()=>{v.configure(k,k==='emission'?Number(s.value):s.value);sync()}
  label.append(s);get('attack').append(label)
 }
 select('delivery',['projectile','beam','ring','field'],['Снаряд','Луч','Кольцо','Поле'])
 select('shape',['knife','hammer','orb','triangle','square','diamond','disc'],['Кинжал','Молот','Сфера','Треугольник','Квадрат','Ромб','Диск'])
 select('motion',['straight','homing','wave'],['Прямая','Наведение','Волна'])
 select('profile',['normal','rapid','heavy'],['Обычный','Скорострельный','Тяжёлый'])
 select('emission',['1','2','3'],['Один','Два','Три'])
 function sync(){
  const cfg=v.config()
  for(const s of get('tune').querySelectorAll<HTMLInputElement>('input[data-setting]')){
   s.value=String(v.settings[s.dataset.setting as keyof typeof v.settings]);const o=s.nextElementSibling as HTMLOutputElement;if(o)o.value=s.value
  }
  for(const s of get('attack').querySelectorAll('select'))s.value=String(cfg[s.id as keyof Attack])
  for(const b of get('attack').querySelectorAll('button')){
   const field=b.dataset.field as keyof Attack
   b.classList.toggle('on',field==='elements'?cfg.elements.includes(b.value):cfg[field]===true)
  }
 }
 for(const [id,title] of Object.entries({fire:'Огонь',cold:'Холод',poison:'Яд',storm:'Молния',light:'Свет',shadow:'Тьма',split:'Расщепление',pierce:'Пробитие',charge:'Заряд'})){
  const b=document.createElement('button')
  b.value=id;b.textContent=title
  const k=['split','pierce','charge'].includes(id)?id as keyof Attack:'elements'
  b.dataset.field=k
  b.onclick=()=>{
   const cfg=v.config(),e=new Set(cfg.elements)
   if(e.has(id))e.delete(id);else e.add(id)
   v.configure(k,k==='elements'?[...e]:!cfg[k]);sync()
  }
  get('attack').append(b)
 }
 get('normal').onclick=()=>{v.preset({});sync()}
 for(const b of document.querySelectorAll<HTMLButtonElement>('[data-action]'))b.onclick=()=>{
  const a=b.dataset.action as Action
  if(a==='empty'||a==='gear'||a==='runes'){mode.value='targets';layout.value='-1';restart()}
  v.action(a);sync()
 }
 for(const [name,title,min,max,step] of [['speed','Скорость',65,180,5],['stride','Шаг',42,126,6],['zoom','Масштаб',75,135,5],['rate','Темп',1,6,.1],['chargeRate','Заряд',.6,1.6,.1]] as const){
  const l=document.createElement('label'),s=document.createElement('input'),o=document.createElement('output')
  s.dataset.setting=name;s.type='range';s.min=String(min);s.max=String(max);s.step=String(step)
  s.value=o.value=String(v.settings[name])
  s.oninput=()=>{o.value=s.value;v.settings[name]=s.valueAsNumber}
  l.append(title,s,o);get('tune').append(l)
 }
 get('hp').onchange=e=>v.showHP((e.target as HTMLInputElement).checked)
 sync()
 return sync
}
export function selected(v:View):Mode{
 v.settings.layout=Number((get('layout') as HTMLSelectElement).value)
 return (get('mode') as HTMLSelectElement).value as Mode
}
