import {maps,type HubWorld,type Area} from './hub-world'
type C=CanvasRenderingContext2D
type Images=Record<string,HTMLImageElement>
const rects:Record<string,number[]>={oak:[2,2,111,115],fir:[130,2,78,117],rock:[514,2,66,51],fern:[386,130,38,30],altar:[130,258,42,45],portal:[258,258,91,87],arch:[386,258,88,80],torch:[130,386,84,38],fire:[642,386,46,39],heather:[258,130,41,33]}
function prop(c:C,im:Images,name:string,x:number,y:number,size:number){
 const [u,v,w,h]=rects[name],s=size/Math.max(w,h)
 c.drawImage(im.props,u,v,w,h,x-w*s/2,y-h*s,w*s,h*s)
}
function building(c:C,x:number,y:number,w:number,h:number,roof:string){
 c.fillStyle='#25251e';c.fillRect(x+12,y+15,w,h)
 c.fillStyle='#8c826c';c.fillRect(x,y+30,w,h-30)
 c.fillStyle='#504336';c.fillRect(x,y+h-14,w,14)
 c.fillStyle=roof;c.beginPath();c.moveTo(x-16,y+38);c.lineTo(x+w/2,y-36);c.lineTo(x+w+16,y+38);c.closePath();c.fill()
 c.fillStyle='#322a22';c.fillRect(x+w/2-24,y+h-66,48,66)
 for(let i=40;i<w-30;i+=84){c.fillStyle='#4b3b2b';c.fillRect(x+i,y+66,29,38);c.fillStyle='#edb85c';c.fillRect(x+i+4,y+70,21,30)}
}
export class HubArt{
 private tiles=new Map<string,HTMLCanvasElement>()
 constructor(private images:Images){}
 private tile(area:Area,tx:number,ty:number){
  const key=area+':'+tx+':'+ty
  let canvas=this.tiles.get(key);if(canvas)return canvas
  canvas=document.createElement('canvas');canvas.width=canvas.height=480
  const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false
  const ox=tx*480,oy=ty*480,m=maps[area]
  c.translate(-ox,-oy)
  c.fillStyle=area==='lodge'?'#514232':'#4b5938';c.fillRect(ox,oy,480,480)
  if(area!=='lodge')for(let y=oy;y<oy+480;y+=168)for(let x=ox;x<ox+480;x+=168)c.drawImage(this.images.grass,x,y,168,168)
  c.fillStyle='#29352c44';c.fillRect(ox,oy,480,480)
  const road=(x:number,y:number,w:number,h:number)=>{c.fillStyle='#786a53';c.fillRect(x,y,w,h);for(let j=y;j<y+h;j+=22)for(let i=x;i<x+w;i+=34){c.strokeStyle='#514b3c';c.strokeRect(i+(j%44?0:8),j,32,20)}}
  if(area==='city'){
   road(70,480,2260,420);road(75,1070,2250,475);road(90,35,2220,340)
   c.fillStyle='#345668';c.fillRect(0,910,m.w,150)
   for(let j=921;j<1060;j+=18){c.fillStyle='#648a9466';c.fillRect(0,j,m.w,2)}
   for(const x of [540,1700]){c.fillStyle='#705239';c.fillRect(x,900,160,170);for(let y=900;y<1070;y+=13){c.fillStyle='#b1905e';c.fillRect(x+5,y,150,10)}c.fillStyle='#483726';c.fillRect(x,900,9,170);c.fillRect(x+151,900,9,170)}
   for(const b of m.blocks.slice(3,5)){c.fillStyle='#4f4a40';c.fillRect(b.x,b.y,b.w,b.h);c.fillStyle='#847a64';c.fillRect(b.x,b.y,b.w,18)}
   for(let y=385;y<470;y+=12){c.fillStyle='#95896f';c.fillRect(1110,y,180,10);c.fillStyle='#605745';c.fillRect(1110,y+10,180,2)}
   for(const [x,y,w,h,roof] of [[950,125,500,180,'#41546b'],[180,560,365,195,'#66463a'],[1800,560,365,195,'#4d6265'],[930,610,540,140,'#60517b'],[180,1170,350,200,'#625844'],[1840,1170,350,200,'#48454d']] as [number,number,number,number,string][])building(c,x,y,w,h,roof)
   for(const [x,y] of [[340,850],[760,530],[1560,540],[2210,860],[310,1490],[2130,1500],[650,300],[1590,280]])prop(c,this.images,'oak',x,y,115)
   for(const [x,y] of [[855,805],[1555,805],[1120,485],[1280,485],[535,1090],[1865,1090]])prop(c,this.images,'torch',x,y,58)
   for(const q of m.features){if(q.kind==='altar')prop(c,this.images,'altar',q.x,q.y-12,80);else if(q.kind==='secret')prop(c,this.images,'rock',q.x,q.y-10,44);else if(q.kind==='flight')prop(c,this.images,'portal',q.x,q.y-10,92)}
  }else if(area==='woodland'){
   road(0,480,m.w,120)
   for(const b of m.blocks){for(let y=b.y+72;y<b.y+b.h;y+=90)prop(c,this.images,'fir',b.x+b.w/2,y,100)}
   for(let x=180;x<m.w-100;x+=160){prop(c,this.images,'heather',x,420,32);prop(c,this.images,'rock',x+30,660,38)}
   prop(c,this.images,'arch',1810,505,130)
  }else{
   road(32,32,896,476);for(const b of m.blocks){c.fillStyle='#533d2a';c.fillRect(b.x,b.y,b.w,b.h);c.strokeStyle='#b28b55';c.lineWidth=4;c.strokeRect(b.x,b.y,b.w,b.h)}
   prop(c,this.images,'fire',480,110,80)
  }
  this.tiles.set(key,canvas);return canvas
 }
 draw(c:C,world:HubWorld,hero:(c:C,x:number,y:number,dir:number,frame:number,moving:boolean)=>void){
  const m=maps[world.area],cam=world.camera()
  c.save();c.translate(-cam.x,-cam.y)
  for(let y=Math.floor(cam.y/480);y<=Math.floor((cam.y+539)/480);y++)for(let x=Math.floor(cam.x/480);x<=Math.floor((cam.x+959)/480);x++)c.drawImage(this.tile(world.area,x,y),x*480,y*480)
  c.textAlign='center';c.font='bold 14px system-ui'
  for(const q of m.features){
   if(q.kind==='secret'&&Math.hypot(world.pos.x-q.x,world.pos.y-q.y)>110)continue
   if(q.x<cam.x-100||q.x>cam.x+1060||q.y<cam.y-100||q.y>cam.y+640)continue
   c.fillStyle=q.kind==='prison'||q.kind==='flight'?'#a39588':'#e5bf74';c.beginPath();c.ellipse(q.x,q.y,9,5,0,0,Math.PI*2);c.fill()
   c.fillStyle='#1b211bdc';c.fillRect(q.x-100,q.y-48,200,23);c.fillStyle='#f7e1b4';c.fillText(q.name,q.x,q.y-32)
  }
  c.fillStyle='#11180c88';c.beginPath();c.ellipse(world.pos.x,world.pos.y-2,20,7,0,0,Math.PI*2);c.fill()
  hero(c,world.pos.x,world.pos.y,world.dir,world.frame,world.moving)
  c.restore()
  c.fillStyle='#171e1be8';c.fillRect(10,10,310,47);c.fillStyle='#f6d69d';c.font='bold 17px system-ui';c.textAlign='left';c.fillText(world.zone()?.name??'Переход',22,30);c.font='12px system-ui';c.fillText('TECH · геометрия и временное оформление',22,47)
  const scale=Math.min(140/m.w,94/m.h),mx=804,my=14
  c.fillStyle='#172019e8';c.fillRect(mx-5,my-5,150,104)
  for(const z of m.zones){c.fillStyle=world.visited.has(z.id)?'#9a8b61':'#52614b';c.fillRect(mx+z.rect.x*scale,my+z.rect.y*scale,z.rect.w*scale-1,z.rect.h*scale-1)}
  c.fillStyle='#ffdb76';c.beginPath();c.arc(mx+world.pos.x*scale,my+world.pos.y*scale,3,0,Math.PI*2);c.fill()
  const near=world.nearby();if(near){c.fillStyle='#141b16eb';c.fillRect(220,484,520,39);c.textAlign='center';c.font='bold 16px system-ui';c.fillStyle='#ffe1a3';c.fillText('E · '+near.name,480,509)}
 }
}
