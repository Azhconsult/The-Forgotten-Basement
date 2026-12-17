import {actors,places,type Place} from './town'
import {maps,scenery,CITY_SCALE,CITY_HERO_SCALE,STAIR,animationFrame,type HubWorld,type Scenery} from './hub-world'
import type {Frontier} from './frontier'
import sheet0 from '../art/ART-002.1/atlases/atlas-00.json'
import sheet1 from '../art/ART-002.1/atlases/atlas-01.json'
import sheet2 from '../art/ART-002.1/atlases/atlas-02.json'
export const environment={
 prison:new URL('../art/dungeon-003/prison/atlas.png',import.meta.url).href,
 land0:new URL('../art/ART-002.1/atlases/atlas-00.png?no-inline',import.meta.url).href,
 land1:new URL('../art/ART-002.1/atlases/atlas-01.png?no-inline',import.meta.url).href,
 land2:new URL('../art/ART-002.1/atlases/atlas-02.png?no-inline',import.meta.url).href
}
type C=CanvasRenderingContext2D
const cell:Record<string,number>={oak:0,berry_bush:1,fern:2,boulder:3,ruined_arch:4,wall_pillar:6,house_timber:8,house_stone:9,lantern_post:10,gate_open:11}
function propHeight(id:string,w:number,f:Frame){
 if(id==='gate_open')return Math.round(w*.5)
 return cell[id]===undefined?w*f.h/f.w:w
}
type Ground='city'|'lodge'|number
type Frame={x:number,y:number,w:number,h:number,img:HTMLImageElement}
function layer(w:number,h:number){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 const c=cv.getContext('2d')!
 c.imageSmoothingQuality='high';return c
}
function shade(c:C,x:number,y:number,w:number,h:number,color='#11180966'){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill()
}
export class HubArt{
 private objects=(['city','lodge'] as const).map(area=>[
  ...scenery[area],...actors.filter(id=>places[id].area===area).map(id=>({...places[id],id,width:90}))
 ].sort((a,b)=>a.y-b.y))
 private frames:Record<string,Frame>={}
 private bases=new Map<Ground,HTMLCanvasElement>()
 private riverSurface?:HTMLCanvasElement
 constructor(private images:Record<string,HTMLImageElement>){
  ;[sheet0,sheet1,sheet2].forEach(({frames},i)=>{
   for(const [id,f] of Object.entries(frames))this.frames[id]={...f.frame,img:images['land'+i]}
  })
 }
 private stamp(c:C,id:string,x:number,y:number,w:number,h?:number){
  const index=cell[id]
  if(index!==undefined){
   const H=h??propHeight(id,w,this.frames[id])
   c.drawImage(this.images.world091,index%4*160,Math.floor(index/4)*160,160,160,Math.round(x-w/2),Math.round(y-H),w,H);return
  }
  const f=this.frames[id],height=h??Math.round(w*f.h/f.w)
  c.drawImage(f.img,f.x,f.y,f.w,f.h,Math.round(x-w/2),Math.round(y-height),w,height)
 }
 private ground(key:Ground){
  const cached=this.bases.get(key);if(cached)return cached
  const city=key==='city',w=city?2400:960,h=city?1620:540,c=layer(w,h)
  const pattern=(id:string,size:number)=>{
   const tile=layer(size,size)
   const colors:Record<string,string>={forest:'#50743f',grass:'#77994e',earth:'#bd8955',cobbles:'#706065',wood:'#663b35',water:'#387387'}
   tile.fillStyle=colors[id]??'#71644a';tile.fillRect(0,0,size,size)
   if(id==='wood'||id==='cobbles'){
    const wood=id==='wood',a=size/(wood?2:3),b=size/(wood?6:4)
    for(let i=0;i<size/b;i++)for(let j=-1;j<size/a;j++){
     const x=(j+i%2*.5)*a,y=i*b
     tile.fillStyle=wood?'#ac6543':(i+j)%3?'#ac907a':'#b79b81'
     tile.beginPath();tile.roundRect(x+1,y+1,a-2,b-2,wood?2:5);tile.fill()
     tile.fillStyle='#ffdfa357';tile.fillRect(x+5,y+2,a-10,2)
    }
   }else for(let i=0;i<25;i++){
    const x=(i*67+23)%size,y=(i*i*31+17)%size
    tile.fillStyle=i%2?'#25312c30':'#fff79d40';tile.fillRect(x,y,7,3)
    if(id==='grass'||id==='forest')tile.fillRect(x+4,y-4,3,5)
   }
   return c.createPattern(tile.canvas,'repeat')!
  }
  const prop=this.stamp.bind(this,c)
  const stone=pattern('cobbles',city?68:104),grass=pattern('grass',152),earth=pattern('earth',136)
  const wood=pattern('wood',126),water=pattern('water',165)
  const fill=(paint:string|CanvasPattern,x=0,y=0,width=w,height=h)=>{
   c.fillStyle=paint;c.fillRect(x,y,width,height)
  }
  const lane=(x:number,y:number,u:number,v:number,width:number,paint:CanvasPattern)=>{
   c.save();c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
   for(const [extra,opacity] of [[30,.18],[16,.32],[7,.6],[0,1]]){
    c.globalAlpha=opacity;c.strokeStyle=paint;c.lineWidth=width+extra;c.stroke()
   }
   c.restore()
  }
  const plaza=(x:number,y:number,r:number)=>{
   shade(c,x,y,r+7,r*.65+6,'#322b2160')
   c.fillStyle=stone;c.beginPath();c.ellipse(x,y,r,r*.65,0,0,2*Math.PI);c.fill()
   c.strokeStyle='#d3b576aa';c.lineWidth=3;c.stroke()
  }
  if(city){
   fill(grass);fill('#21372629')
   for(const y of [318,814,1320])lane(140,y,2260,y,114,stone)
   lane(1200,115,1200,790,135,stone);lane(1200,1170,1200,1620,140,stone)
   for(const x of [620,1780])lane(x,534,x,1410,122,stone)
   for(const x of [310,2070])lane(x,631,x,818,86,stone)
   for(const x of [910,1490])lane(x,457,x,792,81,stone)
   lane(612,521,1788,521,82,stone)
   for(const [x,y,r] of [[1200,1240,249],[1200,715,238],[1200,279,273],[1980,758,242],[370,750,223]])plaza(x,y,r)
   prop('plaza_emblem_patch',1200,836,192,124)
   fill('#27333835')
   fill(water,0,911,w,149)
   for(let x=0;x<w+90;x+=91){
    const d=Math.min(Math.abs(620-x),Math.abs(1780-x))
    if(d<95)continue
    const a=5*Math.cos(x),b=6*Math.sin(x*.45)
    prop('riverbank',x,932+a,122,48+a)
    c.save();c.translate(x,1045+b);c.scale(1,-1)
    prop('riverbank',0,0,124,44-b);c.restore()
    if(x%3===0)prop('reeds',x+18,1070,43)
    if(x%4===0)prop('boulder',x+7,933,43)
   }
   for(const x of [620,1780]){
    fill('#13212091',x-94,916,197,135)
    fill(x===620?wood:stone,x-81,895,162,183)
    for(const dx of [-83,76]){
     fill('#413325',x+dx,895,10,183);fill('#b79b68',x+dx,895,6,183)
     for(const y of [932,990,1047,1084])prop('wall_pillar',x+dx+4,y,27,42)
    }
   }
   // Top landing and bottom approach share the same masonry and clear gap.
   fill('#514a3c',1105,STAIR.landingTop,190,STAIR.bottom-STAIR.landingTop+10)
   fill(stone,1110,STAIR.landingTop,180,STAIR.bottom-STAIR.landingTop+42)
   prop('staircase',STAIR.x,STAIR.bottom,STAIR.width,STAIR.bottom-STAIR.top)
   for(const x of [68,473,777,962,1469,1624,1950,2332]){
    for(const y of [362,582,1142,1443]){
     prop('fern',x,y,46)
     if((x+y)%3===0)prop('flower_cluster',x+31,y+5,35)
    }
   }
  }else if(key==='lodge'){
   fill(wood);fill('#31180c62')
   for(const x of [0,910])fill('#150e0bab',x,0,50,540)
   fill('#331b17',321,93,318,367);fill('#9f703b',325,96,310,360);fill('#65292a',329,100,302,352)
   fill('#ba894f',337,106,286,338);fill('#792e2c',339,108,282,334)
   c.save();c.beginPath();c.ellipse(480,365,60,45,0,0,Math.PI*2);c.clip()
   prop('plaza_emblem_patch',480,417,128,100);c.restore()
   for(const x of [43,917])for(const y of [244,409,567])prop('wood_support',x,y,98,195)
   for(const x of [365,595])prop('floor_torch_lit',x,484,37)
   fill('#140c0855',0,508,w,32);fill(wood,418,508,124,32)
  }else{
   fill(key===0?pattern('forest',174):grass);fill(key===0?'#142d26a0':'#30352669')
   lane(-50,285,1010,285,124,key===2?stone:earth)
   if(key===1)lane(453,71,510,520,87,earth)
   if(key===2){plaza(477,291,233);prop('plaza_emblem_patch',476,356,175,125)}
   fill('#182b282b')
   for(let i=0;i<14;i++){
    const x=i*76-14
    prop(i%3?'fern':'berry_bush',x,130+13*Math.cos(i),52)
    prop('fern',x+26,479+20*Math.sin(i),59)
    if(key===0||i<2||i>11)prop(key===2?'dead_tree':'oak',x,107+18*Math.sin(i*3),144+i%4*11)
    if(key===2&&i%3===0)prop('wall_pillar',x,113,68)
   }
   if(key===0){
    prop('gate_open',35,308,166)
    prop('fallen_log',484,120,125);prop('boulder',661,108,129)
    prop('signpost',851,219,57)
   }else if(key===1){
    for(const x of [199,337,644,778])prop('wood_fence',x,103,145)
    prop('windmill_static',520,113,185)
    prop('hay_bale',669,124,79);prop('scarecrow',300,138,63)
    prop('signpost',910,235,60)
   }else{
    prop('ruined_arch',444,128,193);prop('bones',578,149,64)
    prop('berry_bush',877,152,70)
    c.save();c.imageSmoothingEnabled=false
    c.drawImage(this.images.world091,480,160,160,160,651,118,180,180)
    c.restore()
    prop('ruined_arch',88,175,146)
   }
   for(const x of [18,938]){
    prop('boulder',x,199,111);prop('boulder',x,443,132)
   }
   for(let i=0;i<10;i++)prop(key===2?'boulder':i%2?'berry_bush':'fern',i*107,566+12*Math.sin(i),125)
  }
  this.bases.set(key,c.canvas);return c.canvas
 }
 private river(c:C,t:number){
  if(!this.riverSurface){const surface=layer(2565,88);for(let x=0;x<2565;x+=165)this.stamp(surface,'tile_water',x+82.5,165,165,165);this.riverSurface=surface.canvas}
  const offset=Math.floor(t*12)%165
  // Animated inner channel only; banks and walkable bridge decks remain stationary.
  c.save();c.globalAlpha=.7
  for(const [x,w] of [[0,540],[700,1000],[1860,540]])c.drawImage(this.riverSurface,offset+x,0,w,88,x,941,w,88)
  c.restore()
 }
 private light(c:C,x:number,y:number,r:number,strength=1){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,`rgba(255,185,65,${.31*strength})`);g.addColorStop(1,'#ffbf4900')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 private object(c:C,o:Scenery,world:HubWorld){
  const {id,x,y,width:w}=o,f=this.frames[id],h=propHeight(id,w,f)
  if(id==='gate_closed'){
   c.save()
   if(world.pos.y<y-39&&Math.abs(world.pos.x-x)<123)c.globalAlpha=.5
   c.drawImage(this.images.prison,world.prisonOpen?320:0,0,320,352,x-124,y-246,248,273)
   c.restore();return
  }
  const p=world.pos
  c.save()
  if(y>p.y&&p.y>y-h+4&&Math.abs(x-p.x)<w*.48+15)c.globalAlpha=.38
  shade(c,x,y-6,w*.44,Math.min(w*.108,23),'#14180756')
  const t=world.elapsed+((x*13+y*7)%97)/97
  if(id==='brazier_lit'||id==='floor_torch_lit'){
   // Keep the solid pedestal and bowl. Replace, rather than duplicate, the painted flame.
   const fraction=id==='brazier_lit'?.58:.62,cut=Math.round(f.h*(1-fraction)),baseH=h*fraction
   c.drawImage(f.img,f.x,f.y+cut,f.w,f.h-cut,x-w/2,y-baseH,w,baseH)
   const frame=String(animationFrame(t,8)+1).padStart(2,'0'),large=id==='brazier_lit',fw=w*(large?1.18:1.55)
   this.stamp(c,(large?'fire_large_':'fire_torch_')+frame,x,y-baseH+Math.round(h*.06),fw,Math.round(h*(large?.58:.53)))
  }else this.stamp(c,id,x,y,w)
  if(id==='fountain_static'){
   // Animated glints follow the two visible fountain streams, then spread over the basin.
   c.save();c.lineWidth=1.6;c.strokeStyle='#d5faff';c.lineCap='round'
   for(const side of [-1,1])for(let i=0;i<5;i++){
    const p=(t*1.35+i/5)%1,yy=y-h*(.79-.38*p),xx=x+side*w*(.15+.09*p)
    c.globalAlpha=.18+.4*Math.sin(p*Math.PI);c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+side*1.1,yy+4);c.stroke()
   }
   for(let i=0;i<3;i++){const p=(t*.9+i/3)%1;c.globalAlpha=(1-p)*.33;c.beginPath();c.ellipse(x,y-h*.37,w*(.09+.26*p),h*(.014+.045*p),0,0,Math.PI*2);c.stroke()}
   c.restore()
  }
  if(id.includes('torch')||id.includes('brazier')||id==='lantern_post')this.light(c,x,y-h*.72,70,.76+.19*Math.sin(t*7)+.05*Math.cos(t*13))
  c.restore()
 }
 draw(c:C,world:HubWorld,hero:(c:C,x:number,y:number,dir:number,frame:number,moving:boolean)=>void,actor?:(c:C,id:Place)=>void){
  if(world.area==='woodland')return
  const cam=world.camera(),{x,y}=world.pos,s=world.area==='city'?CITY_SCALE:1
  c.save();c.scale(s,s);c.translate(-Math.round(cam.x),-Math.round(cam.y))
  c.drawImage(this.ground(world.area),0,0)
  if(world.area==='city')this.river(c,world.elapsed)
  const drawHero=()=>{
   const h=CITY_HERO_SCALE;shade(c,x,y-2,20*h,7*h)
   c.save();c.translate(x,y);c.scale(h,h);hero(c,0,0,world.dir,world.frame,world.moving);c.restore()
  }
  let drawn=false
  for(const o of this.objects[world.area==='city'?0:1]){
   if(o.y<cam.y-16||o.y>cam.y+540/s+330||Math.abs(o.x-cam.x-480/s)>490/s+o.width/2)continue
   if(!drawn&&o.y>=y){drawHero();drawn=true}
   if('area' in o)actor?.(c,o.id as Place)
   else this.object(c,o,world)
  }
  if(!drawn)drawHero()
  if(world.area==='city')world.bombs.draw(c)
  c.restore()
  this.overlay(c,world,true)
 }
 wild(c:C,world:HubWorld,field:Frontier){
  const v=field.view,{p}=v.snapshot()
  c.drawImage(this.ground(field.sector),0,0)
  v.groundEffects(c);v.actors(c,false)
  if(!field.dead)shade(c,p.x,p.y-2,20,7)
  v.hero(c);v.actors(c,true);v.effects(c)
  if(field.safe&&field.sector<2){
   c.fillStyle='#ffdb82';c.font='bold 30px Georgia';c.fillText('➜',897,295)
  }
  this.overlay(c,world,!field.dead&&(field.safe||field.sector===0))
  v.hud(c)
 }
 private overlay(c:C,world:HubWorld,canUse:boolean){
  c.save()
  const g=c.createRadialGradient(480,269,176,480,269,568)
  g.addColorStop(0,'#08172a00');g.addColorStop(.76,'#0e201b26');g.addColorStop(1,'#081417a6')
  c.fillStyle=g;c.fillRect(0,0,960,540)
  const m=maps[world.area],mx=807,my=16,k=140/m.w
  if(world.area!=='lodge'){
   const rect=(x:number,y:number,w:number,h:number)=>c.fillRect(mx+x*k,my+y*k,w*k,h*k)
   c.fillStyle='#112523ed';c.fillRect(mx-5,my-5,150,m.h*k+10)
   c.strokeStyle='#bba172';c.strokeRect(mx-5,my-5,150,m.h*k+10)
   for(const z of m.zones){
    c.fillStyle=world.visited.has(z.id)?'#846c47':'#465744'
    rect(z.rect.x,z.rect.y,z.rect.w-12,z.rect.h-12)
   }
   if(world.area==='city'){
    c.fillStyle='#34677a';rect(0,910,2400,150)
    c.fillStyle='#e2c78c';for(const x of [540,1700])rect(x,910,160,150)
    rect(1110,385,180,85)
   }
   for(const q of m.features)if(q.kind!=='secret'&&(q.kind!=='prison'||world.prisonOpen))shade(c,mx+q.x*k,my+q.y*k,2.4,2.4,q.kind==='dungeon'||q.kind==='exit'?'#ff9853':'#f3d9a1')
   shade(c,mx+world.pos.x*k,my+world.pos.y*k,4,4,'#10231a')
   shade(c,mx+world.pos.x*k,my+world.pos.y*k,3,3,'#77ffde')
  }
  const near=world.nearby()
  if(near&&near.kind!=='prison'&&canUse){
   c.fillStyle='#111f1deb';c.fillRect(326,491,308,34)
   c.strokeStyle='#c59a59';c.strokeRect(326,491,308,34)
   c.textAlign='center';c.font='bold 15px system-ui';c.fillStyle='#ffe1a3';c.fillText('E · '+near.name,480,513)
  }
  c.restore()
 }
}
