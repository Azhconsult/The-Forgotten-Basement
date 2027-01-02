// An input-only player. No writes to memory, no teleportation or forced kills.
const fs=require('fs'),path=require('path'),read=f=>fs.readFileSync(path.join(__dirname,'../dist/Goldvale/',f),'utf8');
eval(read('data.js')+read('runtime.js')+`
const {Z,X,Y,HP,MOB,CD,BULLET,PAGE,CHOICE,CLEAR,REST,LOCK,WEAR,CUR,MORPH,KILLS}=K;
function trial(seed,hero){
 init(hero,seed,true);
 let k=0,dir=1,t=0,stuck=0;
 const pts=[[-8,4],[-8,-3],[8,-3],[8,4]];
 const log=[];
 for(;t<36000;t++){
  if(s[PAGE]==7||s[PAGE]==8)break;
  if(s[PAGE]==6){
   let picks=Array.from(s.slice(CHOICE,CHOICE+3)),order=[2,3,17,14,12,9,10,13,4,0,1,5,8,15,16];
   let best=order.find(i=>picks.includes(i));
   while(best!=null&&picks[s[CUR]]!=best)tick(10);
   tick(11);log.push([s[Z],s[HP],picks[s[CUR]]]);continue
  }
  let px=s[X],py=s[Y];
  if(s[CLEAR]){tick(1,-px,-4.1-py,-px,-4.1-py);continue}
  if(s[LOCK]>0){tick();continue}
  let nearest=1e3,dx=0,dy=0;
  for(let j=0;j<20;j++){
   let m=MOB+40*j;if(s[m+2]<=0)continue;
   let d=Math.hypot(s[m]-px,s[m+1]-py);
   if(d<nearest){nearest=d;dx=s[m]-px;dy=s[m+1]-py}
  }
  if(Math.hypot(pts[k][0]-px,pts[k][1]-py)<.8||stuck>22){k=(k+1)%4;stuck=0}
  let mx=pts[k][0]-px,my=pts[k][1]-py;
  if(nearest<1.9){mx-=dx*7;my-=dy*7}
  tick(s[CD]<=0&&nearest<3?3:s[REST]<=0&&nearest<1.45?2:0,mx,my,dx,dy);
  if(Math.hypot(s[X]-px,s[Y]-py)<.03)stuck++;else stuck=0
 }
 return [s[PAGE],s[Z],s[HP],s[KILLS],t,s[MORPH],log]
}
let wins=0;
for(let hero of [4,12,6,2,18,20,0])for(let seed=1;seed<=5;seed++){
 let result=trial(seed,hero);
 console.log(hero,seed,...result.slice(0,6));
 if(result[0]==8){wins++;console.log(JSON.stringify(result));break}
}
if(wins!=7)process.exitCode=1
`)
