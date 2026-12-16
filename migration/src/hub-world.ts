// HUB-CITY-001. Authored, permanent geometry. Coordinates are world-space feet.
export type Area='city'|'lodge'|'woodland'
export type Point={x:number,y:number}
export type Rect={x:number,y:number,w:number,h:number}
export type Feature={id:string,name:string,x:number,y:number,kind:'altar'|'storage'|'training'|'lodge'|'exit'|'prison'|'return'|'dungeon'|'secret'|'flight',description:string}
export type Zone={id:string,name:string,rect:Rect}
export const maps:Record<Area,{w:number,h:number,spawn:Point,blocks:Rect[],zones:Zone[],features:Feature[]}>={
 city:{w:2400,h:1620,spawn:{x:1200,y:1320},
 blocks:[
 // river: two crossing gaps, north-south stairs to upper terrace
 {x:0,y:910,w:540,h:150},{x:700,y:910,w:1000,h:150},{x:1860,y:910,w:540,h:150},
 {x:0,y:385,w:1110,h:85},{x:1290,y:385,w:1110,h:85},
 // buildings and monuments
 {x:950,y:125,w:500,h:180},{x:180,y:560,w:365,h:195},{x:1800,y:560,w:365,h:195},
 {x:930,y:610,w:540,h:140},{x:180,y:1170,w:350,h:200},{x:1840,y:1170,w:350,h:200},
 {x:1000,y:1460,w:400,h:80}],
 zones:[
 {id:'keep',name:'Верхний город',rect:{x:0,y:0,w:2400,h:385}},
 {id:'craft',name:'Ремесленный квартал',rect:{x:0,y:470,w:800,h:440}},
 {id:'magic',name:'Магическая площадь',rect:{x:800,y:470,w:800,h:440}},
 {id:'trade',name:'Торговый квартал',rect:{x:1600,y:470,w:800,h:440}},
 {id:'military',name:'Военный квартал',rect:{x:0,y:1060,w:800,h:560}},
 {id:'old',name:'Старый город',rect:{x:1600,y:1060,w:800,h:560}},
 {id:'gate',name:'Южные ворота',rect:{x:800,y:1060,w:800,h:560}}],
 features:[
 {id:'altar',name:'Алтарь Хаоса',x:1200,y:797,kind:'altar',description:'Будущие забеги используют потенциальный пул коллекции. Ритуал и экономика ещё не подключены.'},
 {id:'storage',name:'Хранилище',x:1980,y:805,kind:'storage',description:'Технический профиль: просмотр постоянной коллекции. Полноценный банк появится позже.'},
 {id:'training',name:'Тренировочная площадка',x:650,y:1300,kind:'training',description:'Открыть существующую боевую лабораторию. Награды за тренировку не начисляются.'},
 {id:'lodge',name:'Зал странников',x:1200,y:345,kind:'lodge',description:'Войти в интерьер.'},
 {id:'prison',name:'Городская тюрьма',x:2015,y:1415,kind:'prison',description:'Вход закрыт. Условия допуска будут определены будущим заданием.'},
 {id:'flight',name:'Площадка перелётов',x:1780,y:250,kind:'flight',description:'Маршруты пока недоступны.'},
 {id:'secret',name:'Забытый знак',x:300,y:260,kind:'secret',description:'На камне вырезан знак старого ордена. Кто оставил его здесь?'},
 {id:'gate',name:'Выход в Вересковые рубежи',x:1200,y:1405,kind:'exit',description:'Отправиться за город.'}]},
 lodge:{w:960,h:540,spawn:{x:480,y:430},blocks:[{x:100,y:100,w:190,h:90},{x:670,y:100,w:190,h:90},{x:345,y:190,w:270,h:105}],zones:[{id:'lodge',name:'Зал странников',rect:{x:0,y:0,w:960,h:540}}],features:[{id:'lodge-exit',name:'Выход на площадь',x:480,y:485,kind:'return',description:'Вернуться в город.'},{id:'lodge-book',name:'Старинная летопись',x:480,y:340,kind:'secret',description:'Первый путь странника начинается за южными воротами.'}]},
 woodland:{w:1920,h:1080,spawn:{x:110,y:540},blocks:[{x:390,y:0,w:130,h:400},{x:390,y:680,w:130,h:400},{x:960,y:0,w:130,h:360},{x:960,y:720,w:130,h:360},{x:1430,y:0,w:115,h:390},{x:1430,y:690,w:115,h:390}],zones:[{id:'edge',name:'Вересковая опушка',rect:{x:0,y:0,w:640,h:1080}},{id:'road',name:'Старый тракт',rect:{x:640,y:0,w:640,h:1080}},{id:'ruins',name:'Заброшенные руины',rect:{x:1280,y:0,w:640,h:1080}}],features:[{id:'back',name:'Городские ворота',x:65,y:540,kind:'return',description:'Вернуться в Оплот.'},{id:'dungeon',name:'Вход в подземелье',x:1810,y:540,kind:'dungeon',description:'Начать новый процедурный этаж. Сборка хаба не переносится.'}]}
}
export const radius=14
export const contains=(r:Rect,p:Point)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h
export function passable(area:Area,p:Point){
 const m=maps[area]
 return Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=radius&&p.y>=radius&&p.x<=m.w-radius&&p.y<=m.h-radius&&!m.blocks.some(b=>contains({x:b.x-radius,y:b.y-radius,w:b.w+radius*2,h:b.h+radius*2},p))
}
export class HubWorld{
 area:Area='city'
 pos:Point={...maps.city.spawn}
 dir=0
 phase=0
 frame=0
 moving=false
 private keys=new Set<string>()
 visited=new Set<string>(['gate'])
 key(k:string,down:boolean){if(down)this.keys.add(k);else this.keys.delete(k)}
 clear(){this.keys.clear();this.moving=false}
 change(area:Area,at:Point=maps[area].spawn){
  if(!passable(area,at))throw Error('Blocked arrival '+area)
  this.area=area;this.pos={...at};this.clear();this.phase=this.frame=0;this.dir=0;this.discover()
 }
 step(dt=1/60){
  const x=Number(this.keys.has('d'))-Number(this.keys.has('a')),y=Number(this.keys.has('s'))-Number(this.keys.has('w'))
  const n=Math.hypot(x,y)
  this.moving=false
  if(!n)return
  this.dir=(Math.round(Math.atan2(-x,y)/(Math.PI/4))+8)%8
  const dx=x/n*105*dt,dy=y/n*105*dt,old={...this.pos}
  const a={x:this.pos.x+dx,y:this.pos.y};if(passable(this.area,a))this.pos=a
  const b={x:this.pos.x,y:this.pos.y+dy};if(passable(this.area,b))this.pos=b
  const d=Math.hypot(this.pos.x-old.x,this.pos.y-old.y)
  this.moving=d>0
  if(this.moving){this.phase=(this.phase+d/84)%1;this.frame=Math.min(5,Math.floor(this.phase*6))}
  this.discover()
 }
 zone(){return maps[this.area].zones.find(z=>contains(z.rect,this.pos))}
 discover(){const z=this.zone();if(z)this.visited.add(z.id)}
 nearby(){return maps[this.area].features.filter(q=>Math.hypot(q.x-this.pos.x,q.y-this.pos.y)<=66).sort((a,b)=>Math.hypot(a.x-this.pos.x,a.y-this.pos.y)-Math.hypot(b.x-this.pos.x,b.y-this.pos.y))[0]}
 camera(){const m=maps[this.area];return {x:Math.max(0,Math.min(m.w-960,this.pos.x-480)),y:Math.max(0,Math.min(m.h-540,this.pos.y-285))}}
 interact(){const f=this.nearby();if(!f)return undefined
  if(f.kind==='lodge')this.change('lodge')
  else if(f.kind==='exit')this.change('woodland')
  else if(f.kind==='return')this.change('city',this.area==='lodge'?{x:1200,y:345}:{x:1200,y:1405})
  return f
 }
}
