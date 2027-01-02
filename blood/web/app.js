const keys=new Set(),queue=[],saveKey='forgotten.goldvale.B1';
let mouse=null,ac=null,perf=false,last=0,acc=0,times=[],frames=0,autosave=0,mutedAudio=false,localOK=true;
function sound(i){
 if(!ac||mutedAudio||!i)return;
 const osc=ac.createOscillator(),env=ac.createGain(),a=ac.currentTime;
 const [from,to,dur]=[[0,0,0],[420,100,.079],[147,41,.21],[722,960,.1],[255,380,.18],[185,28,.37]][i];
 osc.type=i==2||i==5?'sawtooth':'triangle';osc.frequency.setValueAtTime(from,a);
 osc.frequency.exponentialRampToValueAtTime(to,a+dur);
 env.gain.setValueAtTime(.0001,a);env.gain.exponentialRampToValueAtTime(.055,a+.008);env.gain.exponentialRampToValueAtTime(.0001,a+dur);
 osc.connect(env);env.connect(ac.destination);osc.start();osc.stop(a+dur)
}
function unlock(){ac??=new AudioContext();if(ac.state=='suspended')ac.resume()}
function save(){
 if(s[Z]>=30||s[HP]<=0||!s[Z])return;
 try{let a=Array.from(s.slice(0,5200));a[PAGE]=a[PICK]=a[TTL]=0;localStorage.setItem(saveKey,JSON.stringify(a))}catch{localOK=false}
}
function surface(){
 init(0,Math.floor(Math.random()*2e9));
 try{
  let a=JSON.parse(localStorage.getItem(saveKey));
  if(Array.isArray(a)&&a.length==5200&&a.every(Number.isFinite)&&book.zones[a[Z]]&&a[HP]>0&&a[HERO]>=0&&a[HERO]<22)s.set(a)
 }catch{localOK=false}
}
function expedition(){
 if(s[Z]>=30)return;
 save();init(s[HERO],Math.floor(Math.random()*2e9),true);queue.length=0
}
const codes={KeyF:1,Space:2,ShiftLeft:2,ShiftRight:2,KeyQ:3,Escape:4,KeyP:4,KeyN:5,KeyM:6,KeyJ:7,KeyR:8,ArrowUp:9,ArrowLeft:9,ArrowDown:10,ArrowRight:10,Enter:11,F2:12,KeyG:13,KeyB:14,KeyC:16};
addEventListener('keydown',e=>{
 let k=e.code;
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(codes[k]||['F3','F6','F8','F11'].includes(k))e.preventDefault();
 keys.add(k);if(e.repeat)return;
 unlock();
 if(k=='F6')expedition();
 if(k=='F8'&&s[Z]>=30){surface();queue.length=0}
 if(k=='F3')perf=!perf;
 if(k=='KeyV')mutedAudio=!mutedAudio;
 if(k=='F11')(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});
 if(codes[k]&&(!k.startsWith('Arrow')||s[PAGE]))queue.push(codes[k])
});
addEventListener('keyup',e=>keys.delete(e.code));
function pointer(e){
 let r=canvas.getBoundingClientRect();
 mouse=[(e.clientX-r.x)/r.width*960,(e.clientY-r.y)/r.height*540]
}
canvas.onpointerdown=e=>{if(e.button==0){unlock();pointer(e)}};
canvas.onpointermove=e=>{if(mouse)pointer(e)};
addEventListener('pointerup',()=>mouse=null);
addEventListener('blur',()=>{mouse=null;keys.clear();save();if(!s[PAGE])queue.push(4)});
addEventListener('pagehide',save);
const key=k=>+keys.has(k);
function step(){
 let u=key('ArrowRight')-key('ArrowLeft'),v=key('ArrowDown')-key('ArrowUp');
 if(mouse&&heroX!==undefined){u=(mouse[0]-heroX)/40;v=(mouse[1]-heroY+20)/30.2}
 let code=queue.shift()||0;
 tick(code,key('KeyD')-key('KeyA'),key('KeyS')-key('KeyW'),u,v);
 if(s[SOUND])sound(s[SOUND]);
 if(++autosave>=180||code||s[SOUND]==3){save();autosave=0}
}
function ready(){
 const needed=['hero'+s[HERO],'hero'+(s[HERO]+22*s[MORPH]),'Relics','Elements','Decoy','Seals','trade'];
 if(s[Z]>=30)needed.push('sealed','opened','stone','urn','jar','crystals','stairs','coin','secret');
 else needed.push('land'+s[Z],...new Set(book.zones[s[Z]].sprites.map(a=>a[0])));
 for(let i=0;i<20;i++)if(s[MOB+i*40+2]>0)needed.push('mob'+Math.floor(s[MOB+i*40+3]/3));
 let ok=true;for(let k of needed){
  let im=tex(k);if(!im.complete)ok=false;else if(!im.naturalWidth)throw Error('Нет ресурса '+k)
 }
 for(let name of cache.keys())if(!needed.includes(name))cache.delete(name);
 return ok
}
function draw(now){
 let delta=last?now-last:0;last=now;
 if(delta>0){times.push(delta);if(times.length>180)times.shift()}
 if(assetsReady){
  acc+=Math.min(.1,delta/1000);
  while(acc>=1/60){step();acc-=1/60}
 }
 assetsReady=ready();
 if(assetsReady){
  document.querySelector('#msg').textContent='';world();hud();frames++;
  if(perf){panel(752,62,190,30);label((1000*times.length/times.reduce((a,b)=>a+b,0)).toFixed(1)+' FPS   •   Blood  B1',847,77,13,mint)}
  if(!localOK)outlined('Сохранение недоступно',480,63,14,red)
 }else{c.fillStyle=ink;c.fillRect(0,0,960,540);label('Златоземье',480,240,29,gold)}
 requestAnimationFrame(draw)
}
surface();requestAnimationFrame(draw)
