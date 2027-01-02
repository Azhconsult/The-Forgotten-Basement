'use strict';
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d',{alpha:false});
c.scale(1.5,1.5);
c.imageSmoothingQuality='high';
const {Z,X,Y,HP,HERO,T,SEED,PAGE,CUR,NEAR,MSG,TTL,AIMX,AIMY,WALK,STEP,SHOT,SAFE,DASH,REST,CD,BUFF,DECOY_X,DECOY_Y,SLOW,PICK,ALERT,SOUND,ORE,ROCK,HERB,BAR,CASH,BOMB,STORE,AXE,KEY,LETTER,CAPTAIN,SCYTHE,MILL,COIL,DRILL,GATE,LATCH,PLAN,LESSON,SITE,FLASH,CAST,VISIT,MORPH,TARGET,CHOICE,CLEAR,LOCK,KILLS,JOB,FACT,BAG,WEAR,SEEN,NODE,MOB,BULLET,FX,PROP,SECRET,FUSE,BX,BY,COINS_LEFT,SUPPLY}=K;
const gold='#ffd287',cream='#fff1cf',mint='#a8efd2',ink='#1c1422',muted='#c5ac9b',red='#ff8469';
const colors=[cream,'#ff803d','#80dcff','#ffd363','#b0f34a','#ed93ff',red,gold];
const cache=new Map(), PI=Math.PI, tau=2*PI;
let camX=0,camY=0,zoneId=-1,run=false,z,heroX,heroY,race,time,assetsReady=false;
function tex(name){
 if(cache.has(name))return cache.get(name);
 let im=new Image();im.src='art/'+name+(/^(land|sealed|opened)/.test(name)?'.webp':'.png');
 cache.set(name,im);return im
}
function blit(name,x,y,w,h=w,sx=0,sy=0,sw,sh){
 let im=tex(name);if(im.naturalWidth)c.drawImage(im,sx,sy,sw||im.width,sh||im.height,x,y,w,h)
}
function round(x,y,w,h,r=5){c.beginPath();c.roundRect(x,y,w,h,r)}
function panel(x,y,w,h,fill='#1b1321ee',stroke='#976945',r=6){
 round(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}
}
function label(str,x,y,size=13,color=cream,align='center',width=950,weight=600){
 c.font=weight+' '+size+'px "Segoe UI",Arial,sans-serif';c.textAlign=align;c.textBaseline='middle';
 c.fillStyle=color;c.fillText(str,x,y,width)
}
function outlined(str,x,y,size=12,col=cream,w=180){
 c.shadowColor='#15101e';c.shadowBlur=4;c.shadowOffsetY=1;
 label(str,x,y,size,col,'center',w);label(str,x,y,size,col,'center',w);
 c.shadowBlur=c.shadowOffsetY=0
}
function oval(x,y,w,h,col,stroke=0){
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
 if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function light(x,y,r,col,alpha=.4){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;oval(x,y,r,r,g);c.restore()
}
function offsetX(x){return 480+(x-camX)*40}
function offsetY(y){return 270+(y-camY)*30.2}
function shadow(x,y,w){oval(x,y,w,w*.31,'#1b102747');oval(x,y,w*.67,w*.19,'#180e242e')}
function actor(x,y){
 const dir=(Math.round(Math.atan2(s[AIMX],s[AIMY])*4/PI)+8)%8;
 const atlas='hero'+(s[HERO]+22*s[MORPH]);
 let f=s[WALK]>.001?1+(Math.floor(s[STEP]*8)%8):0;
 if(s[SHOT]>.05)f=s[SHOT]>.14?9:10;
 if(s[CAST]>.22)f=11;
 let lift=race==10||race==7&&s[BUFF]>0?21+3*Math.sin(time*5):0;
 let bend=s[PICK]>0?Math.sin(PI*s[PICK]/.85):0;
 shadow(x,y,20);y-=lift;
 if(s[BUFF]>0||lift){let col='#'+book.traits[race][4];light(x,y-20,54,col,.2);oval(x,y,27,12,col,1.4)}
 if(s[FLASH]>.2){let i=Math.min(7,Math.floor(10*(1-s[FLASH])));blit('Seals',x-69,y-92,138,138,i*128,0,128,128)}
 if(s[CAST]>0||s[FLASH]>0){
  const q=s[FLASH]>0?1-s[FLASH]:1-s[CAST]/.45,rad=([5,9].includes(race)?(race==5?190:104):64)*q;
  const color=s[FLASH]>0?gold:'#'+book.traits[race][4];
  light(x,y-23,64,color,.6);oval(x,y,rad,.755*rad,color,2);
  for(let j=0;j<24;j++)oval(x+Math.sin(j*5)*rad,y+.755*Math.cos(j*5)*rad-22*q,2,2,color)
 }
 c.save();c.translate(x,y);c.rotate(s[DASH]>0?.26*s[AIMX]:.12*bend*s[AIMX]);
 if(s[SAFE]>.1&&Math.sin(time*26)<-.35)c.globalAlpha=.62;
 if(s[DASH]>0)light(0,-18,37,mint,.46);
 let h=112-15*bend+(f?0:Math.sin(3.6*time)*1.1);
 blit(tex(atlas).naturalWidth?atlas:'hero'+s[HERO],-56,-h+32.4,112,h,dir*168,f*168,168,168);
 c.restore();
}
function enemy(m,x,y){
 const id=s[m+3],boss=s[m+18],hp=s[m+2],spec=book.types[id],big=boss?1.26:1;
 const wind=s[m+9]>0,phase=s[m+9],r=spec[5]*40;
 let attack=phase<0&&phase< -spec[10]+.23||s[m+20]>0;
 let f=wind?8:attack?9+Math.floor(time*21)%3:Math.floor((s[m+17]*.52+time*([6,19,3,7,25].includes(id)?2:.34))*8)%8;
 shadow(x,y,Math.min(49,spec[13]*big*.38));
 if(wind){
  c.save();let hue=red;
  if([1,8,9,13,17,18,22,23,26].includes(id)){
   oval(x,y,r,r*.755,'#eb402c22');oval(x,y,r,r*.755,'#fc6352d0',1.5)
  }else{
   c.beginPath();c.moveTo(x,y);c.lineTo(x+s[m+10]*r,y+.755*s[m+11]*r);
   c.strokeStyle='#ff8666aa';c.lineWidth=4;c.setLineDash([7,4]);c.stroke()
  }c.restore();light(x,y-25,42,hue,.4)
 }
 let status=[12,13,14,15].filter(k=>s[m+k]>0);
 c.save();c.translate(x,y);
 if(wind||attack?s[m+10]<0:s[X]<s[m])c.scale(-1,1);
 c.scale(big,big);
 if(s[m+16]>0)c.filter='brightness(1.85)';
 blit('mob'+Math.floor(id/3),-320/3,-193/1.5,320/1.5,192,320*f,288*(id%3),320,288);c.restore();
 let by=y-Math.min(151,Math.max(54,spec[13]*big+6));
 if(id>0&&(s[m+8]>0||boss||hp<s[m+6]||id==26)){
  let w=boss?84:44;panel(x-w/2,by,w,5,ink,null);panel(x-w/2+1,by+1,(w-2)*hp/s[m+6],3,boss?gold:red,null);
  if(wind||boss||s[m+7]||id==26)outlined(boss?book.guards[Math.floor((s[Z]-30)/3)]:spec[0],x,by-10,11,wind?gold:cream)
 }
 status.forEach((k,i)=>{let j=[12,13,0,14,15].indexOf(k);light(x,y-18,29,colors[j+1],.25);blit('Elements',x-status.length*9+i*18,by-26,19,19,256*j,256,256,256)})
}
function decor(row,x,y){
 let [name,l,t,w,h,wx,wy,sz,p,elev]=row;
 let width=40*sz,height=width*h/w;
 if(p>=0&&s[NODE+s[Z]*32+p]>time)return;
 if(name=='folk'){height+=Math.sin(time*3+wx);shadow(x,y,15)}
 c.save();c.translate(x,y);
 if(elev){c.translate(0,-26*elev);c.rotate(time*(s[Z]!=7||s[MILL]?1:0));c.translate(0,height*.48)}
 if(width>115 && Math.abs(heroX-x)<width*.43&&heroY<y&&heroY>y-height)c.globalAlpha=.45;
 blit(name,-width/2,-height*.98,width,height,l,t,w,h);c.restore();
 if(name=='props'&&h>390){light(x,y-60,60,gold,.18)}
 if((name=='grove'||name=='town')&&l>800&&t>780){
  if(name=='grove')chain(x,y,s[LATCH]);
  let hue=s[LATCH]&&name=='grove'?mint:gold;light(x,y-68,86,hue,.21+.06*Math.cos(time*2));
  for(let i=0;i<14;i++)oval(x+Math.sin(i*2+time*.6)*40,y-(time*19+i*14)%96,1,2,hue)
 }
}
function world(){
 time=s[T];race=s[HERO]>>1;run=s[Z]>=30;z=book.zones[s[Z]];
 c.fillStyle='#211927';c.fillRect(0,0,960,540);
 let objects=[],tags=[];
 if(run){
  camX=camY=0;
  blit(s[CLEAR]&&s[SECRET]!=2?'opened':'sealed',0,0,960,540);
  if(s[Z]>=33){c.fillStyle=s[Z]<36?'#288b6919':'#3a7ace28';c.fillRect(0,0,960,540)}
  if(s[SECRET]>0){
   c.save();
   let x=s[SECRET]==2?926:34;
   c.translate(x,270);c.rotate(s[SECRET]==2?PI/2:-PI/2);
   blit('secret',-82,-34,164,86);c.restore();light(x,270,60,'#bd7bff',.43);
  }else if(s[CLEAR]){outlined('✦',47,270,18,'#dea4ff')}
  if(s[SECRET]==2){
   if(s[COINS_LEFT])blit('coin',408,247,44);
   if(s[SUPPLY])blit('trade',508,247,44,44,0,256,256,256)
  }
  if(s[FUSE]){let x=offsetX(s[BX]),y=offsetY(s[BY]);oval(x,y,88,66,s[FUSE]%12>6?red:gold,2);blit('trade',x-22,y-38,44,44,0,256,256,256)}
  if(s[CLEAR]&&s[SECRET]!=2){light(480,121,79,mint,.32);blit('stairs',425,68,110,76)}
  if(s[SECRET]!=2)for(let j=0;j<6;j++){
   let p=PROP+j*5;if(s[p+2]<0)blit('coin',offsetX(s[p])-16,offsetY(s[p+1])-22,32);if(s[p+2]<=0)continue;
   let x=offsetX(s[p]),y=offsetY(s[p+1]),a=s[p+4],w=[61,93,63,74][a];
   objects.push([y,()=>{shadow(x,y,24);blit(['stone','urn','crystals','jar'][a],x-w/2,y-w*.76,w,w)}])
  }
 }else{
  let bx=Math.max(0,z.bounds[0]-11),by=Math.max(0,z.bounds[1]-8);
  let tx=Math.max(-bx,Math.min(bx,s[X])),ty=Math.max(-by,Math.min(by,s[Y]));
  let q=s[Z]!=zoneId?1:.21;camX+=(tx-camX)*q;camY+=(ty-camY)*q;
  let land='land'+s[Z],im=tex(land);
  if(im.naturalWidth)blit(land,offsetX(0)-im.width/2,offsetY(0)-im.height/2,im.width,im.height);
  for(let row of z.sprites){
   let x=offsetX(row[5]),y=offsetY(row[6]);
   if(x< -200||x>1160||y< -10||y>950)continue;
   objects.push([y,()=>decor(row,x,y)])
  }
  z.points.forEach(([key,name,a,b,d],i)=>{
   let x=offsetX(a),y=offsetY(b),near=s[NEAR]==i;
   if(x<0||x>960||y<0||y>565||s[NODE+32*s[Z]+i]>time)return;
   if(key=='door') {light(x,y-8,40,gold,.3);oval(x,y,28,11,'#ffe89d',1.7)}
   if(key=='gather'){let lift=4*Math.sin(time*4+i);outlined('✦',x,y-35+lift,16,gold)}
   if(!near&&key=='hint')return;
   let top=y-(key=='door'?36:key=='gather'?52:key=='garden'?168:78);
   if(key!='gather'||near)tags.push(()=>{let w=Math.min(238,name.length*7+20),left=Math.min(954-w/2,Math.max(w/2+6,x)),py=Math.max(56,top);
    panel(left-w/2,py-10,w,20,near?'#312126f5':'#1c1422c9',near?gold:null,5);
    label(name,left,py,11.6,near||key=='door'?gold:cream,'center',w-8)})
  })
 }
 zoneId=s[Z];heroX=offsetX(s[X]);heroY=offsetY(s[Y]);
 objects.push([heroY,()=>actor(heroX,heroY)]);
 if(race==0&&s[BUFF]>0){let x=offsetX(s[DECOY_X]),y=offsetY(s[DECOY_Y]);objects.push([y-1,()=>blit('Decoy',x-37,y-65,74)])}
 for(let j=0;j<20;j++){
  let m=MOB+40*j;if(s[m+2]<=0)continue;
  let x=offsetX(s[m]),y=offsetY(s[m+1]);if(x< -110||x>1070||y< -80||y>740)continue;
  objects.push([y,()=>enemy(m,x,y)])
 }
 for(let i=0;i<32;i++){
  let p=K.FIELD+i*4;if(s[p+2]<=0)continue;
  let x=offsetX(s[p]),y=offsetY(s[p+1]);
  c.save();c.globalAlpha=Math.min(1,s[p+2]);
  if(s[p+3]){
   oval(x,y,84,63,'#bedd372a');light(x,y,84,'#bedd37',.22);
   for(let j=0;j<18;j++)oval(x+Math.sin(j*7)*64,y+Math.cos(j*17)*37-(time*13+j*5)%25,2.4,2.4,'#edff84')
  }else{
   c.strokeStyle='#eee9ff9a';c.lineWidth=1.2;
   for(let j=0;j<8;j++){
    c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(j*PI/4)*40,y+Math.sin(j*PI/4)*30);c.stroke()
   }
   for(let r of [13,24,35])oval(x,y,r,r*.75,'#eee9ff9a',1.2)
  }
  c.restore()
 }
 objects.sort((a,b)=>a[0]-b[0]);for(let obj of objects)obj[1]();
 for(let j=0;j<96;j++){
  let b=BULLET+14*j;if(s[b+4]<=0)continue;
  let x=offsetX(s[b]),y=offsetY(s[b+1])-19,k=s[b+5];
  let color=k>=3?k==4?cream:red:k==2?'#8cefff':gold;
  if(k==0||k==1){let l=0;for(let a=0;a<5;a++)if(s[WEAR+12+a]){
    let u=x-s[b+2]*(.56+l*.52),v=y-s[b+3]*(.43+l*.4);
    light(u,v,17,colors[a+1],.6);blit('Elements',u-12,v-12,24,24,256*a,256,256,256);l++
  }}
  light(x,y,14,color,.44);oval(x,y,6,6,ink);oval(x,y,4.6,4.6,color);oval(x-1,y-1,2,2,'#fff')
 }
 for(let i=0;i<64;i++){
  let a=FX+5*i,life=s[a+2]-time;if(life<=0)continue;
  let k=s[a+3],x=offsetX(s[a]),y=offsetY(s[a+1])-18,r=(.42-life)*(k==3?240:87);
  c.save();c.globalAlpha=life/.42;light(x,y,r+14,colors[k],.5);
  for(let n=0;n<10;n++)oval(x+r*Math.cos(n*4),y+.75*r*Math.sin(n*4),2,2,colors[k]);
  if(k==3)blit('Elements',x-r,y-r,2*r,2*r,512,512,256,256);
  c.restore()
 }
 let shade=c.createRadialGradient(480,270,170,480,270,570);shade.addColorStop(0,'#10091700');shade.addColorStop(1,'#150c2066');c.fillStyle=shade;c.fillRect(0,0,960,540);
 tags.forEach(f=>f())
}
// Brass pins, chain and shackle from kingdom/entrances.gd at the gate pivot.
function chain(x,y,open){
 for(let side of [-1,1]){
  let a=x+side*49,b=y-108;oval(a,b,6,6,ink);oval(a,b,4,4,gold);
  if(open)continue;
  for(let i=0;i<7;i++){
   let u=i/7;c.save();c.translate(a-side*49*u,b+20*u*(2-u));c.rotate(-side*.65*(1-u));
   oval(0,0,5,i%2?2.5:4,ink,5);oval(0,0,5,i%2?2.5:4,gold,2);c.restore()
  }
 }
 let a=x+(open?48:0),b=y-(open?91:87);
 oval(a+(open?7:0),b-8,7,7,ink,7);oval(a+(open?7:0),b-8,7,7,gold,3);
 oval(a,b,13,13,ink);oval(a,b,10,10,gold);oval(a,b,8,8,'#c17828');
 oval(a,b-2,3,3,ink);c.fillStyle=ink;c.fillRect(a-1.5,b,3,6)
}
