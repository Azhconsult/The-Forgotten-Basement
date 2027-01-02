// No coordinate or inventory writes. Search the projected H8.1 collision grid,
// then walk with ordinary input and use the nearest interaction.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const load=f=>fs.readFileSync(path.join(__dirname,'../dist/Goldvale/',f),'utf8');
eval(load('data.js')+load('runtime.js')+`
const {Z,X,Y,HP,MOB,NEAR,PAGE,DRILL,COIL,CAPTAIN,ORE,BAG,MILL,LATCH,SCYTHE,JOB,HERB,CASH}=K;
let steps=0;
function approach(key,dest,index=0){
 const area=s[Z],z=book.zones[area],p=z.points.filter(r=>r[0]==key&&(!dest||r[4]==dest))[index];
 assert(p,'missing '+key+' in '+area);
 const idx=z.points.indexOf(p);
 const size=256,xy=(x,y)=>Math.round(128+x*2)+size*Math.round(128+y*2),px=i=>(i%256-128)/2,py=i=>((i>>8)-128)/2;
 const walls=new Set();
 for(let [l,t,r,b] of z.blocks)for(let x=Math.ceil(2*l-.76)/2;x<=r+.38;x+=.5)for(let y=Math.ceil(2*t-.76)/2;y<=b+.38;y+=.5)walls.add(xy(x,y));
 const start=xy(s[X],s[Y]),q=[start],prev=new Map([[start,null]]);
 let end;
 for(let i=0;i<q.length;i++){
  let a=q[i];
  if(Math.hypot(px(a)-p[2],py(a)-p[3])<.72){end=a;break}
  for(let n of [a-1,a+1,a+size,a-size])if(!walls.has(n)&&!prev.has(n)){prev.set(n,a);q.push(n)}
 }
 assert(end,'path '+key+' zone '+area);
 let pts=[];for(let i=end;i!=null;i=prev.get(i))pts.unshift(i);
 for(let a of pts){
  for(let t=0;t<36;t++){
   if(s[NEAR]==idx)break;
   let x=px(a)-s[X],y=py(a)-s[Y];
   if(Math.hypot(x,y)<.07)break;
   let u=0,v=0,d=10;
   for(let i=0;i<20;i++){
    let m=MOB+i*40;if(s[m+2]<=0)continue;
    let dx=s[m]-s[X],dy=s[m+1]-s[Y],r=Math.hypot(dx,dy);
    if(r<d){d=r;u=dx;v=dy}
   }
   tick(0,x,y,u,v);steps++;
   assert(s[HP]>0,'death in '+area)
  }
 }
 assert.equal(s[NEAR],idx,'near '+key+' '+area+' '+s[X]+','+s[Y]);
 tick(1);
 if(dest)assert.equal(s[Z],dest)
}
const door=d=>approach('door',d);
init(0,713);approach('mentor');door(2);door(3);door(23);approach('captain');assert(s[CAPTAIN]&&s[CASH]==2);door(3);
console.log('PASS letter, Old Road, capital, captain',steps,s[HP]);
approach('gardener');door(4);approach('garden');assert(s[LATCH]);
console.log('PASS garden latch',steps,s[HP]);
door(3);
door(6);approach('coil');assert(s[COIL]);
for(let i=0;i<4;i++){approach('gather',0,i);for(let t=0;t<55;t++)tick()}
assert.equal(s[ORE],4);door(3);door(20);
for(let station of ['forge','forge','smith','bench']){approach(station);tick(11);tick(4)}
assert(s[BAG+18]&&s[BAG+19]);console.log('PASS 4 ores, smelt, smith, bench',steps,s[HP]);
door(3);approach('well');door(4);approach('farmer');door(7);approach('mill');
for(let t=0;t<540&&!s[SCYTHE];t++){
 let m=MOB+80;
 tick(0,0,0,s[m]-s[X],s[m+1]-s[Y]);
}
assert(s[SCYTHE]);approach('mill');assert(s[MILL]);door(4);approach('farmer');
assert(s[BAG+20]);console.log('PASS mill and all three Harvest pieces',steps,s[HP]);
`)
