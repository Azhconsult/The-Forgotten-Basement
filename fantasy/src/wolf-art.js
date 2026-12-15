/* EN02 authored sprite animation: fixed direction frames, no whole-body rotation. */
const WolfArt=(()=>{
 const image=new Image();image.src='data:image/png;'+'base64,'+WOLF_ATLAS_B64;
 const names=['N','NE','E','SE','S','SW','W','NW'];
 const indexFor=a=>((Math.round(a/(Math.PI/4))+2)%8+8)%8;
 const ready=()=>image.complete&&image.naturalWidth===1024&&image.naturalHeight===1904;
 const rows={stand:0,walk:1,paw:5,bite:9,death:13};
 function sprite(c,i,row,x,y){c.drawImage(image,i*128,row*112,128,112,x-64,y-82,128,112);}
 function pose(w,spec){
   if(w.phase==='dead')return rows.death+Math.min(3,Math.floor(w.age/.18));
   const start=rows[w.attackKind]||rows.bite;
   if(w.phase==='windup')return start+(w.age<spec.windup*.45?0:1);
   if(w.phase==='recovery'&&w.age<.14)return start+2;
   if(w.phase==='recovery'&&w.age<.32)return start+3;
   if(w.flash>.08)return rows.bite+1;
   return w.phase==='chase'&&w.moving?rows.walk+Math.floor(w.walk*1.3)%4:0;
 }
 function draw(c,w,spec,showHP){if(!ready())return false;
   const x=Math.round(w.x),y=Math.round(w.y),i=indexFor(w.angle),row=pose(w,spec);
   c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
   c.fillStyle='rgba(12,10,8,.35)';c.beginPath();c.ellipse(0,0,i%4===0?13:29,w.phase==='dead'?8:i%4===0?19:9,0,0,Math.PI*2);c.fill();
   if(w.phase==='windup'){c.save();c.fillStyle='rgba(208,93,61,.19)';c.strokeStyle='#c37b55';c.lineWidth=1.5;c.beginPath();c.moveTo(0,0);c.arc(0,0,spec.reach,w.angle-spec.halfAngle,w.angle+spec.halfAngle);c.closePath();c.fill();c.stroke();c.restore();}
   if(w.flash>0&&w.phase!=='dead')c.filter='brightness(1.35)';sprite(c,i,row,0,0);c.filter='none';
   if(showHP&&w.hp>0){c.fillStyle='#201c19';c.fillRect(-21,-88,42,5);c.fillStyle='#ad5b4b';c.fillRect(-20,-87,40*w.hp/spec.hp,3);}
   c.restore();return true;
 }
 function gallery(canvas){if(!canvas||!ready())return;const c=canvas.getContext('2d');const mode=document.getElementById('wolfAnimation')?.value||'walk',t=performance.now()/1000;let row=0;
  if(mode==='turn')row=0;else if(mode==='walk')row=1+Math.floor(t*7)%4;else if(mode==='paw'||mode==='bite')row=rows[mode]+Math.min(3,Math.floor((t%1.3)/.19));else if(mode==='death')row=13+Math.min(3,Math.floor((t%2)/.18));else if(mode==='hurt')row=t%1<.18?10:0;
  c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;c.font='12px system-ui';c.textAlign='center';for(let i=0;i<8;i++){const x=60+i*120;c.fillStyle='#b4ad9e';c.fillText(names[i],x,124);sprite(c,mode==='turn'?(i+Math.floor(t*3))%8:i,row,x,90);}canvas.dataset.drawn='1';
 }
 return {ready,indexFor,pose,draw,gallery};
})();
