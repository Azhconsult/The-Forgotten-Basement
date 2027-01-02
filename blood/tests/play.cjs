// The same file:// payload without drawing. Fixtures place the player near a target.
const fs=require('fs'),assert=require('assert/strict'),path=require('path');
const load=f=>fs.readFileSync(path.join(__dirname,'../dist/Goldvale/',f),'utf8');
eval(load('data.js')+load('runtime.js')+`
const {Z,X,Y,HP,HERO,T,PAGE,CUR,NEAR,MSG,TTL,CD,BUFF,SAFE,ORE,ROCK,HERB,BAR,CASH,BOMB,AXE,KEY,LETTER,CAPTAIN,SCYTHE,MILL,COIL,DRILL,GATE,LATCH,PLAN,JOB,FACT,BAG,WEAR,SEEN,NODE,MOB,BULLET,FX,PROP,CHOICE,CLEAR,MORPH}=K;
const skip=n=>{while(n-->0)tick()};
function point(key,dest){
 let a=book.zones[s[Z]].points,i=a.findIndex(r=>r[0]===key&&(!dest||r[4]===dest));
 assert(i>=0,key+' missing '+s[Z]);s[X]=a[i][2];s[Y]=a[i][3];tick();assert.equal(s[NEAR],i,key+' zone '+s[Z]);tick(1)
}
function door(d){point('door',d);assert.equal(s[Z],d)}
function buy(k,n=0){point(k);assert.equal(s[PAGE],5);for(let j=0;j<n;j++)tick(10);tick(11);tick(4)}
init();assert.equal(s[NEAR],1);tick(1);assert.equal(s[LETTER],1);
point('gather');skip(53);assert.equal(s[HERB],1);
door(2);door(3);door(23);point('captain');point('captain');assert.equal(s[CASH],2);door(3);
for(let a of [20,21,22,23,24,25,26,4,5,6,8]){door(a);door(3)}
door(2);door(9);door(5);door(3);door(4);door(7);door(4);door(10);door(6);door(10);door(8);door(3);
point('gardener');door(4);point('garden');assert(s[LATCH]);door(3);
door(6);point('coil');point('drill_bit');assert(!s[FACT+3]);s[DRILL]=1;point('drill_bit');assert(s[FACT+3]);door(3);
door(20);point('ratmir');assert.equal(s[JOB+1],2);assert.equal(s[CASH],3);
s[ORE]=8;s[ROCK]=3;for(let i=0;i<4;i++)buy('forge');assert.equal(s[BAR],4);
buy('smith');buy('bench');assert(s[BAG+18]&&s[BAG+19]);buy('smith',1);buy('bench',1);assert(s[AXE]&&s[KEY]);
door(3);door(21);buy('bombshop',1);assert(s[PLAN]);door(3);door(20);buy('bench',2);assert.equal(s[BOMB],2);assert.equal(s[ROCK],0);
console.log('PASS world, doors, harvest, quests, transactions, both tools, 6 recipes');
for(let i=0;i<22;i++){
 init(i,19,true);skip(183);tick(3,0,0,0,-1);if(i<20)assert(s[CD]>0);
 if(i>>1==2)assert(s.slice(BULLET,4400).filter(x=>x>0).length>40);
 skip(18);assert(s.every(Number.isFinite))
}
console.log('PASS 22 forms plus ability dispatch');
for(let seed=1;seed<=20;seed++){
 init(seed%22,seed,true);
 for(let n=0;n<9;n++){
  assert.equal(s[Z],30+n);skip(182);
  for(let i=0;i<20;i++)s[MOB+i*40+2]=0;
  tick();
  if(n==8){assert.equal(s[PAGE],8);break}
  assert.equal(s[PAGE],6);
  let options=s.slice(CHOICE,CHOICE+3);
  assert.equal(new Set(options).size,3);
  let item=options[0];assert(!s[BAG+item]);tick(11);assert(s[WEAR+item]);
  if(n>=6)assert(s[MORPH]);s[X]=0;s[Y]=-4.1;tick(1)
 }
}
console.log('PASS forced clears, offers, transitions, 20 seeds, Guard form');
init(2,123,true);skip(182);
let started=performance.now();
for(let i=0;i<36000;i++){
 if(s[PAGE]==7)tick(11);
 if(s[PAGE]==6)tick(11);
 if(s[CLEAR]){s[X]=0;s[Y]=-4;tick(1)}
 if(s[PAGE]==8)init(2,123,true);
 tick(i%701==0?3:0,Math.sin(i/47),Math.cos(i/95),Math.sin(i/20),Math.cos(i/20));
}
assert(s.every(Number.isFinite));console.log('36000 ticks ms:',(performance.now()-started).toFixed(2),'wasm memory',engine.memory.buffer.byteLength)
`)
