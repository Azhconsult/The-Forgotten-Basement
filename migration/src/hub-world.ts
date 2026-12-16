// HUB-CITY-001. Authored, permanent geometry. Coordinates are world-space feet.
export type Area='city'|'lodge'|'woodland'
// City coordinates remain stable for the established routes; a larger rendered world
// and proportionally slower logical walking preserve screen-space walking speed.
import {Bombs,inBlast} from './bombs.ts'
export const GATE={x:2015,y:1369}
export const RETURN_GATE={x:2015,y:1415}
export const CITY_SCALE=1.25
export const CITY_WALK=180
export const CITY_MOUNT=195
export const CITY_HERO_SCALE=.72
export const STAIR={x:1200,top:347,bottom:477,width:180,landingTop:322}
export function animationFrame(time:number,fps:number,count=4){return Math.floor(Math.max(0,time)*fps)%count}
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
 // Solid bases for the vein and anvil, with open working space on both sides.
 {x:351,y:809,w:24,h:9},{x:235,y:802,w:22,h:9},
 // Scenery adds only its footprint, never the projected roof or crown.
 ],
 zones:[
 {id:'keep',name:'Верхний город',rect:{x:0,y:0,w:2400,h:385}},
 {id:'craft',name:'Ремесленный квартал',rect:{x:0,y:470,w:800,h:440}},
 {id:'magic',name:'Магическая площадь',rect:{x:800,y:470,w:800,h:440}},
 {id:'trade',name:'Торговый квартал',rect:{x:1600,y:470,w:800,h:440}},
 {id:'military',name:'Военный квартал',rect:{x:0,y:1060,w:800,h:560}},
 {id:'old',name:'Старый город',rect:{x:1600,y:1060,w:800,h:560}},
 {id:'gate',name:'Южные ворота',rect:{x:800,y:1060,w:800,h:560}}],
 features:[
 {id:'altar',name:'Алтарь Хаоса',x:1200,y:797,kind:'altar',description:'Кристалл молчит. Ритуал пока недоступен.'},
 {id:'storage',name:'Хранилище',x:1980,y:805,kind:'storage',description:'Собранные реликвии.'},
 {id:'training',name:'Тренировочная площадка',x:668,y:1290,kind:'training',description:'Открыть существующую боевую лабораторию. Награды за тренировку не начисляются.'},
 {id:'lodge',name:'Зал странников',x:1200,y:345,kind:'lodge',description:'Войти в интерьер.'},
 {id:'prison',name:'Старые ворота',x:2015,y:1415,kind:'prison',description:'Петли проржавели.'},
 {id:'flight',name:'Площадка перелётов',x:1780,y:250,kind:'flight',description:'Маршруты пока недоступны.'},
 {id:'secret',name:'Забытый знак',x:300,y:260,kind:'secret',description:'На камне вырезан знак старого ордена. Кто оставил его здесь?'},
 {id:'gate',name:'Выход в Вересковые рубежи',x:1200,y:1405,kind:'exit',description:'Отправиться за город.'}]},
 lodge:{w:960,h:540,spawn:{x:480,y:430},blocks:[{x:0,y:0,w:960,h:108},{x:0,y:0,w:48,h:540},{x:912,y:0,w:48,h:540}],zones:[{id:'lodge',name:'Зал странников',rect:{x:0,y:0,w:960,h:540}}],features:[{id:'lodge-exit',name:'Выход на площадь',x:480,y:485,kind:'return',description:'Вернуться в город.'},{id:'lodge-book',name:'Старинная летопись',x:480,y:340,kind:'secret',description:'Первый путь странника начинается за южными воротами.'}]},
 woodland:{w:1920,h:1080,spawn:{x:110,y:540},blocks:[{x:390,y:0,w:130,h:400},{x:390,y:680,w:130,h:400},{x:960,y:0,w:130,h:360},{x:960,y:720,w:130,h:360},{x:1430,y:0,w:115,h:390},{x:1430,y:690,w:115,h:390}],zones:[{id:'edge',name:'Вересковая опушка',rect:{x:0,y:0,w:640,h:1080}},{id:'road',name:'Старый тракт',rect:{x:640,y:0,w:640,h:1080}},{id:'ruins',name:'Заброшенные руины',rect:{x:1280,y:0,w:640,h:1080}}],features:[{id:'back',name:'Городские ворота',x:65,y:540,kind:'return',description:'Вернуться в Оплот.'},{id:'dungeon',name:'Заброшенный сад',x:1810,y:540,kind:'dungeon',description:'E · Войти в сад.'}]}
}
export type Scenery={id:string,x:number,y:number,width:number}
export const scenery:Record<'city'|'lodge',Scenery[]>={city:[],lodge:[]}
function place(area:'city'|'lodge',id:string,x:number,y:number,width:number,foot=.66,depth=28){
 scenery[area].push({id,x,y,width})
 if(foot)maps[area].blocks.push({x:x-width*foot/2,y:y-depth,w:width*foot,h:depth})
}
const city=place.bind(null,'city'),hall=place.bind(null,'lodge')
// South gate, guard posts and a garden on either side of the processional road.
for(const x of [115,389,663,937,1463,1737,2011,2285])city('wall_long',x,1536,288,.97,54)
city('gate_open',1200,1540,306,0)
maps.city.blocks.push({x:1060,y:1468,w:280,h:71})
for(const x of [1020,1380]){
 city('watchtower',x,1543,147,.68,66)
 city('brazier_lit',x+(x<1200?76:-76),1434,47)
 city('oak',x+(x<1200?-155:155),1430,196,.28)
}
for(const x of [880,1520]){
 city('house_timber',x,1275,254,.78,98)
 city('lantern_post',x+(x<1200?124:-124),1285,50,.36)
 city('planter',x-57,1282,64)
 city('barrel',x+91,1291,36)
}
city('fountain_static',1200,1203,204,.78,64)
// Monument and fountain form one composition; retain the central walking lane.
city('guardian_statue',1200,1087,122,.68,40)
for(const x of [1060,1340])city('bench',x,1186,88,.78)
city('signpost',739,1158,56,.32)
city('weapon_rack',711,1247,91)
city('house_stone',359,1347,266,.8,105)
city('watchtower',215,1364,142,.75,54)
city('crate',480,1360,51)
city('gate_closed',2015,1369,230,.86,84)
for(const x of [1865,2165])city('watchtower',x,1377,142,.72,62)
// Riverside stalls and the altar garden.
for(const x of [358,2010])city('house_timber',x,682,233,.77,94)
city('market_blue',1894,755,166,.8,58)
city('market_red',2090,755,160,.8,58)
city('chest',1980,764,57)
city('clay_jug',2178,778,30)
city('crate',1817,781,43)
city('awning',240,743,150,.8,54)
city('mine_cart',363,756,106)
city('barrel',443,759,43)
city('well',495,647,80)
city('chaos_altar_lit',1200,747,129,.8,59)
for(const x of [1037,1363]){
 city('guardian_statue',x,733,112,.72,42)
 city('planter',x,764,83)
}
for(const x of [530,710,1690,1870])for(const y of [897,1091])city('lantern_post',x,y,51,.34,17)
for(const x of [91,854,1560,2036,2298]){
 city('oak',x,880,146,.24)
 city('berry_bush',x+50,889,55)
}
for(const x of [118,767,1648,2282]){
 for(const y of [318,643,1211])city('oak',x,y,171,.29)
}
for(const x of [138,405,672,939,1461,1728,1995,2262])city('wall_long',x,467,286,0)
for(const x of [1090,1310])city('wall_pillar',x,470,70,0)
city('house_stone',1200,303,310,.82,122)
for(const x of [1007,1393]){
 city('watchtower',x,289,136,.75,65)
 city('brazier_lit',x+(x<1200?49:-49),334,41)
}
city('windmill_static',1876,232,189,.61,64)
city('ruined_arch',300,219,168,.8,40)
for(const x of [546,825,1546,2150])city('house_timber',x,198,193,.8,72)
for(const x of [239,472,790,1500,1942,2204])city('oak',x,105,182,.24)
for(const x of [115,486,1615,2260])city('wood_fence',x,1440,143,.92,12)
for(const x of [711,1672])city('oak',x,1513,164,.3)
for(const x of [103,267,431,595,759,923])hall('interior_wall',x,116,172,0)
for(const x of [173,787]){
 hall('bookshelf',x,182,135,.86,58)
 hall('floor_torch_lit',x<480?290:670,174,42,.53)
 hall('bench',x,368,101)
 hall('bedroll',x,292,103,.74,45)
}
hall('wooden_door',480,123,100,.87)
hall('writing_table',480,304,213,.83,79)
hall('chair',375,263,60)
hall('clay_jug',592,310,31)
hall('chest',831,444,75)
hall('barrel',100,443,55)
hall('crate',149,446,46)
hall('weapon_rack',816,241,94)
for(const area of ['city','lodge'] as const)scenery[area].sort((a,b)=>a.y-b.y)
export const radius=14
export const contains=(r:Rect,p:Point)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h
export function passable(area:Area,p:Point){
 const m=maps[area]
 return Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=radius&&p.y>=radius&&p.x<=m.w-radius&&p.y<=m.h-radius&&!m.blocks.some(b=>contains({x:b.x-radius,y:b.y-radius,w:b.w+radius*2,h:b.h+radius*2},p))
}
export class HubWorld{
 prisonOpen=false
 bombs=new Bombs()
 advanceBombs(){
  const old=this.prisonOpen
  this.bombs.tick(q=>{if(inBlast(q,GATE))this.prisonOpen=true})
  return this.prisonOpen&&!old
 }
 private insideGate(q:Point){
  return this.area==='city'&&this.prisonOpen&&Math.abs(q.x-GATE.x)<=23&&q.y>=GATE.y-38&&q.y<=GATE.y+16
 }
 entering(){return this.insideGate(this.pos)&&this.pos.y<=GATE.y-16}
 area:Area='city'
 pos:Point={...maps.city.spawn}
 dir=0
 phase=0
 frame=0
 moving=false
 mounted=false
 elapsed=0
 private keys=new Set<string>()
 visited=new Set<string>(['gate'])
 key(k:string,down:boolean){if(down)this.keys.add(k);else this.keys.delete(k)}
 clear(){this.keys.clear();this.moving=false}
 toggleMount(){return false}
 dismount(){this.mounted=false;this.phase=this.frame=0}
 change(area:Area,at:Point=maps[area].spawn){
  if(!passable(area,at))throw Error('Blocked arrival '+area)
  this.dismount();this.area=area;this.pos={...at};this.clear();this.phase=this.frame=0;this.dir=0;this.discover()
 }
 step(dt=1/60){
  this.elapsed+=dt
  const x=Number(this.keys.has('d'))-Number(this.keys.has('a')),y=Number(this.keys.has('s'))-Number(this.keys.has('w'))
  const n=Math.hypot(x,y)
  this.moving=false
  if(!n)return
  this.dir=(Math.round(Math.atan2(-x,y)/(Math.PI/4))+8)%8
  const speed=this.area==='city'?(this.mounted?CITY_MOUNT:CITY_WALK):105
  const dx=x/n*speed*dt,dy=y/n*speed*dt,old={...this.pos}
  const a={x:this.pos.x+dx,y:this.pos.y};if(this.insideGate(a)||passable(this.area,a))this.pos=a
  const b={x:this.pos.x,y:this.pos.y+dy};if(this.insideGate(b)||passable(this.area,b))this.pos=b
  const d=Math.hypot(this.pos.x-old.x,this.pos.y-old.y)
  this.moving=d>0
  if(this.moving){const frames=this.mounted?4:6;this.phase=(this.phase+d/(this.mounted?100:84))%1;this.frame=Math.min(frames-1,Math.floor(this.phase*frames))}
  this.discover()
 }
 zone(){return maps[this.area].zones.find(z=>contains(z.rect,this.pos))}
 discover(){const z=this.zone();if(z)this.visited.add(z.id)}
 nearby(){return maps[this.area].features.filter(q=>Math.hypot(q.x-this.pos.x,q.y-this.pos.y)<=66).sort((a,b)=>Math.hypot(a.x-this.pos.x,a.y-this.pos.y)-Math.hypot(b.x-this.pos.x,b.y-this.pos.y))[0]}
 camera(){const m=maps[this.area],s=this.area==='city'?CITY_SCALE:1;return {x:Math.max(0,Math.min(m.w-960/s,this.pos.x-480/s)),y:Math.max(0,Math.min(m.h-540/s,this.pos.y-285/s))}}
 interact(){const f=this.nearby();if(!f)return undefined
  if(f.kind==='lodge')this.change('lodge')
  else if(f.kind==='exit')this.change('woodland')
  else if(f.kind==='return')this.change('city',this.area==='lodge'?{x:1200,y:345}:{x:1200,y:1405})
  return f
 }
}
