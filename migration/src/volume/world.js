import {rig,sides,tau} from './mesh.js'
const wood=0x9b5128,metal=0x524759,gold=0xffac37,light=0xffed86
export const solid=new Set(['crate','caps','sac','amber','barrel','jar','urn','stool','pier','stone','slab'])
export function scenery(batch,blocks,g,t,s,traps){
 for(const b of blocks){
  if(!solid.has(b.art))continue
  const {part:a,link:l}=rig(batch.write,b.x,0,b.y,b.dropSeed%13*.016-.12)
  const dmg=b.state==='damaged',kind=b.art
  if(b.state==='destroyed'){
   if(b.age>45)continue
   // Ballistic splinters with a damped rebound, sampled on the game clock.
   for(let j=0;j<10;j++){
    const u=b.age/60,speed=70+(b.dropSeed+j*17)%54,land=2*speed/480
    const dt=u>land?u-land:u,h=Math.max(0,dt*((u>land?.38:1)*speed-240*dt))
    const r=(28+j*4)*(1-Math.exp(-4*u)),q=j*2.4
    a('rock',j%3?wood:gold,r*Math.sin(q),h+1,r*Math.cos(q),4,2,2,u*12,q)
   }
   continue
  }
  batch.shade(b.x,b.y,b.radius*1.52)
  if(kind==='crate'||kind==='stool'){
   for(const i of sides)for(const j of sides)a('box',wood,16*i,15,j*14,3,16,3)
   for(let j=-2;j<3;j++){
    a('box',j%2?wood:0xbf7037,j*8,32,0,3.8,2,18)
    if(kind==='crate'&&!(dmg&&j===1))a('box',j%2?wood:0xb26537,j*8,16,0,3.9,15,17)
   }
   if(kind==='crate')for(const i of sides)a('box',0xd98b48,0,17,18,24,2.4,1.8,0,0,i*.61)
  }else if(kind==='barrel'){
   a('bead',0x7d261c,0,19,0,20,24,20)
   for(let j=0;j<12;j++){
    const x=Math.cos(j*tau/12),z=Math.sin(j*tau/12)
    if(!dmg||j!==3)a('box',j%2?0xb9321e:0xe6572a,x*17,20,z*17,5,19,2,0,j*-tau/12+1.57)
   }
   for(const y of [6,33])a('band',metal,0,y,0,22,21,22)
   l(wood,[0,40,0],[6,52,1],2);a('small',light,6,52,1,3+Math.sin(17*t))
   a('crystal',gold,0,19,21,8,10,2)
  }else if(kind==='pier'){
   a('tube',0x776159,0,28,0,16,26,16)
   for(const y of [6,46])a('box',0x998276,0,y,0,20,6,20)
   a('band',gold,0,38,0,17,10,17)
  }else if(kind==='jar'||kind==='urn'){
   a('jar',kind==='urn'?0x89766e:0xbe542b,0,21,0,18,21,18)
   a('band',0xfab557,0,26,0,18,10,18)
   a('band',wood,0,41,0,11,14,11)
   a('bead',0x231522,0,41,0,7.8,1,7.8)
   for(const i of sides)a('band',wood,17*i,26,0,7,12,8,Math.PI/2)
   for(let j=0;j<9;j++)a('crystal',0xffb042,Math.sin(j*.7)*18,19,Math.cos(j*.7)*18,2,4,2)
   if(dmg)l(0x291822,[-6,32,13],[4,14,19],1.6)
  }else if(kind==='caps'||kind==='sac'){
   for(let j=0;j<3;j++){
    const x=(j-1)*13,h=j===1?25:13,z=j===1?-5:6,r=j===1?16:10
    a('tube',0xffdcaa,x,h*.5,z,5,h*.5,5)
    a('cap',kind==='sac'?0x9cdb32:j%2?0xd28026:0xb56a98,x,h,z,r,r*.79,r,.1,0,-x*.03)
    a('small',light,x-3,h+r*.64,z+3,3,1.8,3)
   }
  }else{
   a('rock',0x695a54,0,12,0,26,20,23,.4,.7)
   for(let j=0;j<5;j++){
    const u=j*2.4+b.dropSeed%13
    a('rock',j%2?0xa98c69:0x84714a,15*Math.cos(u),23-j,13*Math.sin(u),6,4,5,u)
   }
   l(0x483a39,[-7,29,8],[4,24,16],1.2)
   l(0x483a39,[4,24,16],[1,20,19],1.1)
   for(let j=0;j<5;j++)a('rock',j%2?0x9d8165:0x68585a,Math.cos(j*2.4)*16,8,Math.sin(j*2.4)*15,13,12,10,j)
   if(kind==='amber')for(let j=-1;j<2;j++)a('crystal',j?0xff9324:light,j*10,29,6,7,j?12:19,8,0,0,-j*.54)
   if(kind==='slab')a('box',0xa88b76,0,24,0,23,6,18,.18)
  }
 }
 for(const q of traps?.tiles||[])if(q.kind==='spike'&&traps.active){
  const {part:a}=rig(batch.write,q.x,0,q.y)
  for(const i of sides)for(const j of sides)a('point',0xe8cda4,i*9,11,j*8,5,11,5)
 }
 for(const e of g.segments)if(e.side===0&&!e.breach){
  const dark=g.type==='boss'||g.depth===2,edge=g.insetX||(960-g.width/g.cols)/2,start=edge?edge-9:145
  const jamb=e.state==='wall'?480:e.target==='boss'||g.type==='boss'?416:403
  const cx=start+(jamb-start)*(dark?(e.state==='wall'?.81:.56):.78)
  for(const x of [cx,960-cx]){
   const {part:a}=rig(batch.write,e.ox+x,0,e.oy+83)
   for(let j=0;j<9;j++){
    const f=(t*.84+j*.123)%1
    a('small',j%2?gold:light,Math.sin(j*5+t+f)*13,40+70*f,0,(1-f)*1.75)
   }
  }
 }
 for(const q of s.projectiles||[]){
  if(!Number.isFinite(q.x+q.y))continue
  const {part:a}=rig(batch.write,q.x,0,q.y)
  for(let j=0;j<3;j++)a('small',j?light:gold,Math.sin(t*9+j*2)*6,3,Math.cos(t*9+j*2)*7,1.7)
 }
}
export function treasure(batch,items,time){
 for(const d of items){
  if(d.item||d.flight)continue
  if(d.kind==='coin'){
   const {part:a}=rig(batch.write,d.x,11+Math.sin(time*4+d.x)*2,d.y,time*2.7)
   a('tube',gold,0,0,0,10,2.4,10,Math.PI/2)
   for(const i of sides){
    a('band',light,0,0,2*i,9,7,9,Math.PI/2)
    a('crystal',light,0,0,3*i,3,5,1.3)
   }
  }else if(d.kind==='chest'){
   const {part:a}=rig(batch.write,d.x,0,d.y)
   const f=d.opened?1:Math.min(1,(d.opening||0)/16)
   const tilt=-1.52*f
   a('box',wood,0,11,0,28,11,16)
   a('box',0x311a21,0,22,0,25,1,14)
   for(const j of sides)a('box',gold,j*20,11,0,2.5,12,17)
   const y=22-16*Math.sin(tilt),z=16*Math.cos(tilt)-16
   a('box',0xc87b38,0,y+3,z,28,6,16,tilt)
   for(const j of sides)a('box',gold,20*j,y+3,z,3,7,17,tilt)
   a('box',metal,0,16,17,6,7,2)
   a('crystal',d.locked?0xff4832:light,0,17,20,3,4,2)
  }
 }
}
