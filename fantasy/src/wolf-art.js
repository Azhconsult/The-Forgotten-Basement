/* EN02 authored sprite animation: fixed direction frames, no whole-body rotation. */
const WolfArt=(()=>{
 const image=new Image();image.src='data:image/png;'+'base64,'+WOLF_ATLAS_B64;
 const extra=Atlas.load(WOLF_META,WOLF_EXTRA)
 const names=['N','NE','E','SE','S','SW','W','NW'];
 const indexFor=a=>((Math.round(a/(Math.PI/4))+2)%8+8)%8;
 const ready=()=>extra.ready()&&image.complete&&image.naturalWidth===1024&&image.naturalHeight===1904;
 const rows={stand:0,walk:1,paw:5,bite:9,death:13};
 function sprite(c,i,row,x,y){if(row>=17)return extra.draw(c,i,row-17,x,y);c.drawImage(image,i*128,row*112,128,112,x-64,y-82,128,112);}
 function pose(w,spec){
   if(w.phase==='dead')return rows.death+Math.min(3,Math.floor(w.age/.18));
   const start=rows[w.attackKind]||rows.bite;
   if(w.phase==='windup'&&w.flash>0&&w.age<.14)return Atlas.at(WOLF_META.hurt,.15-w.flash);
   if(w.phase==='windup')return start+(w.age<spec.windup*.45?0:1);
   if(w.phase==='recovery'&&w.age<.14)return start+2;
   if(w.phase==='recovery'&&w.age<.32)return start+3;
   if(w.flash>0)return Atlas.at(WOLF_META.hurt,.15-w.flash);
   if(!w.moving)return Atlas.at(WOLF_META.idle,Math.max(0,w.age-(w.phase==='recovery'?.32:0))%1.34);
   return w.phase==='chase'&&w.moving?rows.walk+Math.floor(w.walk*1.3)%4:0;
 }
 function draw(c,w,spec,showHP){if(!ready())return false;
   const x=Math.round(w.x),y=Math.round(w.y),i=w.phase==='chase'?(w.facing??indexFor(w.angle)):indexFor(w.angle),row=pose(w,spec);
   c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
   c.fillStyle='rgba(12,10,8,.35)';c.beginPath();c.ellipse(0,0,i%4===0?13:29,w.phase==='dead'?8:i%4===0?19:9,0,0,Math.PI*2);c.fill();
   if(w.phase==='windup'){c.save();c.fillStyle='rgba(208,93,61,.19)';c.strokeStyle='#c37b55';c.lineWidth=1.5;c.beginPath();c.moveTo(0,0);c.arc(0,0,spec.reach,w.angle-spec.halfAngle,w.angle+spec.halfAngle);c.closePath();c.fill();c.stroke();c.restore();}
   if(w.flash>0&&w.phase!=='dead')c.filter='brightness(1.35)';sprite(c,i,row,0,0);c.filter='none';
   if(showHP&&w.hp>0){c.fillStyle='#201c19';c.fillRect(-21,-88,42,5);c.fillStyle='#ad5b4b';c.fillRect(-20,-87,40*w.hp/spec.hp,3);}
   c.restore();return true;
 }
 let playing=true,elapsed=0,last=null
 const periods={stand:1.34,walk:4/8.2875,run:4/11,turn:2.4,paw:1.15,bite:1.15,hurt:.78,death:1.65}
 const button=id=>document.getElementById(id)
 button('species').onchange=()=>{elapsed=0;playback(true)}
 function period(mode){
  if(mode==='paw'||mode==='bite')return ({spider:2.2,boar:2.67,archer:1.5})[button('species').value]||1.15
  return periods[mode]
 }
 function playback(toggle){playing=toggle;button('playWolf').textContent=playing?'Пауза':'Продолжить'}
 button('playWolf').onclick=()=>playback(!playing)
 button('stepWolf').onclick=()=>{playback(false);elapsed+=1/60}
 button('wolfTime').oninput=()=>{playback(false);const mode=button('wolfAnimation').value;elapsed=+button('wolfTime').value/1000*period(mode)}
 button('wolfAnimation').onchange=()=>{elapsed=0;playback(true)}
 function gallery(canvas){
  if(!canvas||!ready())return
  const c=canvas.getContext('2d'),mode=button('wolfAnimation').value||'walk',now=performance.now()/1000
  if(playing&&last!==null)elapsed+=Math.min(.1,now-last)*(+button('wolfRate').value||1)
  const spider=button('species').value==='spider'
  const cast=mode==='paw'||mode==='bite'
  const archer=button('species').value==='archer'
  const boar=button('species').value==='boar',cycle=period(mode)
  last=now;elapsed%=cycle
  button('wolfTime').value=Math.floor(elapsed/cycle*1000)
  const t=elapsed
  let row=0
  if(mode==='walk'||mode==='run')row=1+Math.floor(t/periods[mode]*4)
  else if(mode==='paw'||mode==='bite')row=pose({attackKind:mode,phase:t<.35?'windup':'recovery',age:t<.35?t:t-.35},Encounters.types.get('EN02').spec)
  else if(mode==='death')row=pose({phase:'dead',age:t})
  else if(mode==='hurt')row=t<.15?Atlas.at(WOLF_META.hurt,t):0
  else if(mode==='stand')row=Atlas.at(WOLF_META.idle,t)
  if(spider){
   if(mode==='death')row=SpiderArt.pose({phase:'dead',age:t})
   else if(cast)row=SpiderArt.pose({phase:t<.95?'windup':'recovery',age:t<.95?t:t-.95})
   else if(mode==='hurt')row=t<.15?8:0
   else if(mode==='stand')row=SpiderArt.pose({phase:'chase',age:t})
  }
  if(boar){
   row=BoarArt.pose({phase:mode==='death'?'dead':cast?t<.75?'windup':t<1.57?'charge':'recovery':'chase',
    age:cast&&t>=.75?t-.75:t,flash:mode==='hurt'&&t<.15?.15-t:0})
   if(mode==='walk'||mode==='run')row=Math.floor(4*t/cycle)
  }
  if(archer){
   row=ArcherArt.pose({phase:mode==='death'?'dead':cast?t<.6?'windup':'recovery':'chase',
    age:cast&&t>=.6?t-.6:t,flash:mode==='hurt'&&t<.15?.15-t:0})
   if(mode==='walk'||mode==='run')row=Math.floor(4*t/cycle)
  }
  const active=cast&&(archer?t>=.6&&t<.75:boar?t>=.75&&t<1.57:spider?t>=.95&&t<1.09:t>=.35&&t<.49)
  button('wolfFrame').textContent=t.toFixed(3)+' с  ·  '+(active?(spider?'Сеть  ·  ':'Удар  ·  '):'')+'ряд '+row
  c.imageSmoothingEnabled=false;c.font='bold 12px system-ui';c.textAlign='center'
  for(let i=0;i<8;i++){
   const k=mode==='turn'?(i+Math.floor(t/.3))%8:i,x=60+120*i,d=(k+4)%8
   c.fillStyle=i%2?'#362f29':'#2e2924';c.fillRect(x-60,0,120,canvas.height)
   c.fillStyle=active?'#ffb16d':'#dbc89f';c.fillText(names[k],x,18)
   c.fillStyle='#504638';c.fillRect(x-42,119,84,1);c.fillRect(x-42,230,84,1)
   if(archer)ArcherArt.sprite(c,k,row,x,118);else if(boar)BoarArt.sprite(c,k,row,x,118);else if(spider)SpiderArt.sprite(c,k,row,x,118);else sprite(c,k,row,x,118)
   for(const key of ['neutral',...['feet','torso','arms','head','face','eyes'].map(a=>slots[a]&&slots[a]+'_neutral')]){
    if(key&&images[key])c.drawImage(images[key],d*192,0,192,192,x-54,132,108,108)
   }
  }
  canvas.dataset.drawn='1'
 }
 return {ready,indexFor,pose,draw,gallery};
})();
