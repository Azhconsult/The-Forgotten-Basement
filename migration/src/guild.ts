import {count as modelCount} from './c10/roster.js'
import {blankLedger,validLedger} from './chronicle.ts'
import catalog from '../../fantasy/data/relics.json' with {type:'json'}
export type Relic=`IT-${string}`
export type Trade='mining'|'smithing'
export type Slot='tool'|'armor'|'coat'|'weapon'|'back'
export const slots:Record<Slot,string>={tool:'Инструмент',armor:'Плечи',coat:'Одежда',weapon:'Оружие',back:'Спина'}
export const trades={mining:'Горное дело',smithing:'Кузнечное дело'}
export type Item=Relic|'pickaxe'|'hammer'|'ore'|'ingot'|'cloak'|'pads'|'guard'|'knife'|'buckle'|'order'|'ranger'|'sage'
export const items:Record<Item,{name:string,icon:number,slot?:Slot,price:number}>={
 pickaxe:{name:'Кирка',icon:0,slot:'tool',price:3},hammer:{name:'Кузнечный молот',icon:1,slot:'tool',price:5},
 ore:{name:'Медная руда',icon:2,price:2},ingot:{name:'Медный слиток',icon:3,price:4},
 cloak:{name:'Походный плащ',icon:4,slot:'back',price:0},pads:{name:'Наплечники',icon:5,slot:'armor',price:0},
 guard:{name:'Туника стража',icon:6,slot:'coat',price:0},knife:{name:'Поясной кинжал',icon:7,slot:'weapon',price:0},
 buckle:{name:'Медная пряжка',icon:13,price:10},order:{name:'Хранитель печати',icon:14,slot:'coat',price:0},
 ranger:{name:'Кафтан следопыта',icon:15,slot:'coat',price:0},sage:{name:'Мантия мудреца',icon:6,slot:'coat',price:0}
}
for(const entry of catalog.entries)if(entry.id.startsWith('IT-')){
 items[entry.id as Relic]={name:entry.name,icon:14,price:0}
}
export const recipes=[
 {out:'ingot',input:'ore',cost:1,level:1,desc:'Переплавьте руду и придайте слитку форму на наковальне.'},
 {out:'buckle',input:'ingot',cost:2,level:3,desc:'Соедините два слитка в прочную застёжку. Мирон покупает пряжки.'}
] as const
export const ranks=[75,150,225,300]
export const titles=['Ученик','Подмастерье','Умелец','Мастер']
export function fresh(){
 return {ledger:blankLedger(),model:0,dye:0,style:0,prisonOpen:false,cityBombs:0,lastRun:'',receipts:[] as string[],cut:'auto',quest:'available' as 'available'|'active'|'complete',coins:20,fit:'human' as 'human'|'troll',
  skills:{mining:0,smithing:0},rank:{mining:0,smithing:0},
  wear:{armor:'pads',back:'cloak',weapon:'knife',coat:'guard'} as Partial<Record<Slot,Item>>,
  bag:{ranger:1,sage:1} as Partial<Record<Item,number>>,
  cells:['ranger','sage',...Array(14).fill(null)] as (Item|null)[]}
}
export type State=ReturnType<typeof fresh>
export function valid(s:State){
 const nat=(n:number)=>Number.isSafeInteger(n)&&n>=0
 return s&&(s.model===undefined||nat(s.model)&&s.model<modelCount)&&(s.dye===undefined||nat(s.dye)&&s.dye<4)&&(s.ledger===undefined||validLedger(s.ledger))&&(s.style===undefined||Number.isInteger(s.style)&&s.style>=0&&s.style<8)&&(s.prisonOpen===undefined||typeof s.prisonOpen==='boolean')&&(s.cityBombs===undefined||nat(s.cityBombs)&&s.cityBombs<=3)&&(s.receipts===undefined||Array.isArray(s.receipts)&&s.receipts.every(k=>typeof k==='string'))&&['auto','guard','ranger','sage','base'].includes(s.cut)&&['human','troll'].includes(s.fit)&&['available','active','complete'].includes(s.quest)&&nat(s.coins)
 &&(['mining','smithing'] as const).every(k=>nat(s.rank[k])&&s.rank[k]<4&&nat(s.skills[k])&&s.skills[k]<=ranks[s.rank[k]])
 &&Array.isArray(s.cells)&&s.cells.length===16&&s.cells.every(i=>i===null||Object.hasOwn(items,i)&&s.bag[i])
 &&Object.keys(s.bag).every(k=>nat(s.bag[k as Item]!)&&s.cells.filter(i=>i===k).length===1)
 &&Object.entries(s.wear).every(([k,i])=>items[i]?.slot===k)
}
export const count=(s:State,i:Item)=>s.bag[i]??0
function add(s:State,i:Item,n:number){
 const old=count(s,i)
 if(!old&&!s.cells.includes(null))throw Error('Сумка заполнена')
 if(!old)s.cells[s.cells.indexOf(null)]=i
 if(old+n)s.bag[i]=old+n
 else{delete s.bag[i];s.cells[s.cells.indexOf(i)]=null}
}
export function equip(s:State,i:Item,slot=items[i].slot){
 if(!slot||slot!==items[i].slot||!count(s,i))return 'Этот предмет не подходит.'
 const old=s.wear[slot];add(s,i,-1)
 if(old)add(s,old,1)
 s.wear[slot]=i
 return items[i].name+' — надето'
}
export function remove(s:State,k:Slot,cell=s.cells.indexOf(null)){
 const i=s.wear[k];if(!i||s.cells[cell]!==null)return 'Нужна свободная ячейка.'
 delete s.wear[k];add(s,i,1)
 const from=s.cells.indexOf(i);s.cells[from]=null;s.cells[cell]=i
 return 'Предмет в сумке.'
}
export function train(s:State,k:Trade){
 const r=s.rank[k],level=s.skills[k]
 if(!level){s.skills[k]=1;return 'Профессия изучена.'}
 if(r===3)return 'Высший ранг.'
 if(level<ranks[r]-25)return 'Требуется навык '+(ranks[r]-25)
 if(s.coins<10)return 'Нужно 10 монет.'
 s.rank[k]++;s.coins-=10;return 'Получен новый ранг.'
}
export function buyBomb(s:State){
 if(s.cityBombs>=3)return 'Не больше трёх зарядов.'
 if(s.coins<3)return 'Недостаточно монет.'
 s.coins-=3;s.cityBombs++
 return 'Бомба куплена · Q для установки'
}
export function trade(s:State,i:Item,buy:boolean){
 const price=items[i].price
 if(!price)return 'Личный предмет.'
 if(buy){
  if(i!=='hammer'&&i!=='pickaxe')return 'Нет в продаже.'
  if(count(s,i)||s.wear.tool===i)return 'Инструмент уже куплен.'
  if(s.coins<price)return 'Недостаточно монет.'
  if(!s.cells.includes(null))return "Сумка заполнена."
  add(s,i,1);s.coins-=price
 }else{
  if(!count(s,i))return 'Предмета нет в сумке.'
  add(s,i,-1);s.coins+=items[i].slot?price:price/2
 }
 return buy?'Покупка в сумке.':'Предмет продан.'
}
export function deliver(s:State){
 if(s.quest!=='active'||!count(s,'ingot'))return 'Принесите медный слиток.'
 if(!s.cells.includes(null)&&count(s,'ingot')>1)return 'Освободите ячейку.'
 add(s,'ingot',-1);s.quest='complete';s.coins+=10;s.cut='auto';add(s,'order',1);equip(s,'order')
 return 'Получено 10 монет и комплект «Хранитель печати».'
}
export function reason(s:State,k:Trade,at:boolean,index=0,n=1){
 const r=recipes[index]
 if(!s.skills[k])return 'Сначала изучите профессию «'+trades[k]+'».'
 if(k==='mining')return s.wear.tool!=='pickaxe'?'Экипируйте кирку.':!at?'Подойдите к медной жиле.':''
 if(!r||!Number.isSafeInteger(n)||n<1)return 'Проверьте рецепт и количество.'
 if(s.skills[k]<r.level)return 'Требуется кузнечное дело '+r.level
 if(s.wear.tool!=='hammer')return 'Экипируйте кузнечный молот.'
 if(!at)return 'Подойдите к наковальне.'
 return count(s,r.input)<r.cost*n?'Нужно '+r.cost*n+' шт. — '+items[r.input].name:''
}
export function finish(s:State,k:Trade,at:boolean,index=0){
 const why=reason(s,k,at,index);if(why)return why
 const r=recipes[index],i=k==='mining'?'ore':r.out
 if(!count(s,i)&&!s.cells.includes(null)&&(k==='mining'||count(s,r.input)>r.cost))return 'Сумка заполнена.'
 if(k==='smithing')add(s,r.input,-r.cost)
 add(s,i,1)
 s.skills[k]=Math.min(ranks[s.rank[k]],s.skills[k]+1)
 return items[i].name+' +1 · '+trades[k]+' '+s.skills[k]
}
export function credit(s:State,run:string,id:string,amount:number,item?:Relic){
 if(s.lastRun===run&&s.receipts.includes(id))return false
 if(!Number.isSafeInteger(amount)||s.coins+amount<0||!Number.isSafeInteger(s.coins+amount))return false
 if(item&&!count(s,item)){
  if(!s.cells.includes(null)||!Object.hasOwn(items,item))return false
  add(s,item,1)
 }
 s.coins+=amount
 if(s.lastRun!==run){s.receipts=[];s.lastRun=run}
 s.receipts.push(id)
 return true
}
export function objective(s:State,lodge:boolean){
 if(s.quest==='complete')return null
 if(lodge)return s.quest==='active'&&count(s,'ingot')?'keeper':'exit'
 if(s.quest==='available')return 'courier'
 if(count(s,'ingot'))return 'lodge'
 if(!count(s,'ore'))return !s.skills.mining?'mining':s.wear.tool==='pickaxe'||count(s,'pickaxe')?'ore':'vendor'
 return !s.skills.smithing?'smithing':s.wear.tool==='hammer'||count(s,'hammer')?'anvil':'vendor'
}
