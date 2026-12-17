// Original hand-authored layered vector asset, rasterized once per eight views.
// Local coordinates are relative to the foot; no simulation state in draw.
const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),cache=new WeakMap()
const oval=(c,x,y,rx,ry,fill)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()}
const path=(c,p,fill,stroke='#33231b',w=1.5)=>{const a=new Path2D(p);c.fillStyle=fill;c.fill(a);if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.lineJoin='round';c.stroke(a)}}
function grad(c,x,y,x2,y2,stops){const g=c.createLinearGradient(x,y,x2,y2);for(const [p,v] of stops)g.addColorStop(p,v);return g}
function noise(n){return ((Math.sin(n*127.1+311.7)*43758.5453)%1+1)%1}
function head(c,row){
 const dx=Math.cos(row*Math.PI/4),dy=Math.sin(row*Math.PI/4),side=Math.abs(dx),face=dy>-.4;
 c.translate(64,68);c.scale(dx>.01?-1:1,1)
 const skin=grad(c,-22,-25,19,30,[[0,'#fff0bd'],[.35,'#c7ab70'],[.67,'#8d693f'],[1,'#503425']]);
 path(c,'M-23 -17 Q-31 -5 -24 13 Q-15 33 0 34 Q20 31 25 11 Q30 -4 22 -17Z',skin);path(c,'M-22 0 Q-24 13 -10 26 Q-18 15 -18 1Z','#f4e3a464',null);path(c,'M18 -3 Q25 8 15 24 Q22 17 20 7Z','#513b2b99',null)
 // The cap has actual side/back silhouettes, not a reflected front face.
 const capPath=side>.8?'M-42 -12 Q-42 -28 -29 -41 Q-12 -54 9 -49 Q29 -46 39 -27 Q48 -13 35 -7 Q22 -2 0 -7 Q-22 0 -42 -12Z':dy<-.5?'M-43 -13 Q-47 -25 -32 -39 Q-14 -53 5 -51 Q24 -50 39 -30 Q49 -16 39 -9 Q11 3 -8 -5 Q-30 2 -43 -13Z':'M-44 -13 Q-45 -25 -32 -39 Q-22 -51 -6 -49 Q4 -56 15 -47 Q29 -46 40 -28 Q51 -14 37 -8 Q24 -5 11 -9 Q0 -3 -12 -9 Q-32 -4 -44 -13Z';
 const cap=grad(c,-25,-49,17,-6,[[0,'#f1e68e'],[.22,'#bbce4c'],[.5,'#758d2d'],[.8,'#465722'],[1,'#292d1b']]);path(c,capPath,cap,'#252619',2.4);
 c.save();c.clip(new Path2D(capPath));
 // Irregular morel pits with illuminated rims, deterministic texture per view.
 for(let j=0;j<4;j++)for(let i=0;i<8;i++){const n=j*8+i,x=-42+i*12+(j%2)*5+(noise(n+row*41)-.5)*5,y=-46+j*11+(noise(n+74)-.5)*5,rx=4+noise(n+4)*3,ry=3+noise(n+10)*4;
  path(c,`M${x-rx} ${y} l${rx*.6} ${-ry} l${rx*1.1} ${-ry*.25} l${rx*.55} ${ry*.8} l${-rx*.35} ${ry*1.3} l${-rx*1.4} ${ry*.15}Z`,noise(n)>.4?'#5d6e24':'#82952e','#b6c957',.8);oval(c,x,y,rx*.52,ry*.55,'#3f4a23');}
 for(let i=0;i<80;i++){const x=-46+92*noise(i+55),y=-51+48*noise(i+224);oval(c,x,y,.5+noise(i)*.8,.5,noise(i+2)>.5?'#c9d66b80':'#27351e60')}
 c.restore();
 path(c,'M-42 -13 Q-30 -6 -17 -11 Q-4 -5 10 -10 Q23 -5 38 -10 Q28 1 11 -3 Q-4 3 -20 -3 Q-35 0 -42 -13Z','#493b25','#30251c',1.3);
 if(face){const x=-side*8,y=4;const eye=(x,y)=>{path(c,`M${x-8} ${y-5} Q${x} ${y-2} ${x+7} ${y-6} L${x+5} ${y+3} Q${x} ${y+9} ${x-6} ${y+2}Z`,'#33291c','#4f3c24',1);oval(c,x,y,4.2,3.8,'#f3d87c');oval(c,x-1,y+.3,1.8,2.8,'#34251a');oval(c,x-2,y-1,1,1,'#fff2bf')};eye(x-10,y);if(side<.85)eye(x+11,y+1);path(c,`M${x-19} ${y-8} L${x-2} ${y-3} L${x-4} ${y-7} L${x-16} ${y-12}Z`,'#523c26',null);if(side<.85)path(c,`M${x+2} ${y-3} L${x+20} ${y-9} L${x+15} ${y-12} L${x+4} ${y-8}Z`,'#523c26',null);path(c,`M${x-7} 19 Q${x} 12 ${x+8} 19 Q${x+1} 27 ${x-7} 19Z`,'#4c3522','#735737',1);path(c,`M${x-3} 18 l3 5 l3 -5Z`,'#e6d196',null);}
 else {for(let j=0;j<5;j++)path(c,`M${-18+j*8} -7 Q${-15+j*7} 8 ${-10+j*5} 28 L${-12+j*5} 27 Q${-21+j*8} 8 ${-18+j*8} -7Z`,'#735b35',null)}
 for(let i=0;i<12;i++){const x=-19+38*noise(i+100),y=8+22*noise(i+150);oval(c,x,y,.75,1,'#74563480')}
}
function body(c){c.translate(64,64);const g=grad(c,-24,-40,26,38,[[0,'#e8d7a2'],[.35,'#c1a06a'],[.7,'#785432'],[1,'#412f25']]);path(c,'M-30 -33 Q-40 -16 -28 4 Q-23 23 -15 30 L14 30 Q31 17 34 -2 Q40 -20 27 -34 Q0 -49 -30 -33Z',g,'#3b2b20',2);for(let i=0;i<7;i++){const x=-27+i*8;path(c,`M${x} -33 Q${x+7} -9 ${x*.55} 27 L${x*.55+3} 26 Q${x+12} -9 ${x+3} -33Z`,'#5c492c80',null)}for(let i=0;i<90;i++)oval(c,-26+52*noise(i+13),-27+52*noise(i+44),.5+noise(i)*1.1,.7,i%3?'#e4cb8566':'#5f432c66');for(let i=0;i<5;i++){const x=-24+i*12;path(c,`M${x-3} -20 Q${x+7} -9 ${x+2} 7 L${x} 3 Q${x+4} -7 ${x-3} -20Z`,'#f1d8a168',null)}}
function foot(c){c.translate(64,64);const g=grad(c,-18,-24,14,17,[[0,'#c7b474'],[.5,'#9b7948'],[1,'#5c3c29']]);path(c,'M-10 -25 Q-19 -15 -15 -4 Q-29 1 -21 12 Q-15 17 -8 12 Q-2 22 5 13 Q14 18 21 9 Q23 0 12 -5 Q18 -16 10 -25Z',g,'#3c2b21',2);path(c,'M-15 4 Q-9 0 -5 9 M2 4 Q9 1 12 9','transparent','#664629',1.5);path(c,'M-18 8 Q-24 13 -14 14 L-9 8 M-4 12 Q-6 20 2 15 L5 10 M11 9 Q14 16 21 9 L17 5','#e7c78c','#4f3626',1)}
function arm(c){c.translate(64,64);const g=grad(c,-11,-34,14,28,[[0,'#c7b574'],[.5,'#9a7946'],[1,'#583b29']]);path(c,'M-10 -34 Q-22 -23 -12 -5 Q-17 8 -19 19 Q-16 29 -10 23 L-5 15 Q-8 30 -1 30 Q5 29 7 15 Q12 26 18 21 Q20 13 13 1 Q21 -16 11 -34Z',g,'#3b2b21',2);path(c,'M-6 -29 Q-10 -12 -6 0 L-2 12 Q0 -12 1 -29Z','#d4bb7966',null);for(let i=0;i<28;i++)oval(c,-10+20*noise(i+61),-26+48*noise(i+18),.7,1.1,i%2?'#e4cb8555':'#5f432c55');path(c,'M-18 19 Q-21 29 -15 30 L-10 21 M-5 24 Q-6 34 0 31 L4 23 M12 20 Q16 29 20 21 L17 17','#e7c78c','#4f3626',1)}
export function morelAtlas(make=()=>document.createElement('canvas')){const a=make();a.width=512;a.height=384;const c=a.getContext('2d');for(let i=0;i<11;i++){c.save();c.translate(i%4*128,Math.floor(i/4)*128);if(i<8)head(c,i);else [body,foot,arm][i-8](c);c.restore()}return a}
function atlasFor(c){let a=cache.get(c.canvas);if(!a){a=morelAtlas();cache.set(c.canvas,a)}return a}
// Recolour the pitted caps once per active rank. Keep the faces, signal
// colours and limbs intact, and avoid per-sprite filters on the Canvas renderer.
const palettes=new WeakMap()
function ranked(atlas,rank){
 if(!rank||typeof document==='undefined')return atlas
 if(!palettes.has(atlas))palettes.set(atlas,new Map())
 const views=palettes.get(atlas)
 if(!views.has(rank)){
  const cv=document.createElement('canvas');cv.width=512;cv.height=384
  const p=cv.getContext('2d')
  p.drawImage(atlas,0,0)
  p.filter='hue-rotate('+[0,135,-77,-33,71,217][rank]+'deg) saturate(1.45)'
  for(const y of [0,128]){
   p.clearRect(0,y,512,62);p.drawImage(atlas,0,y,512,62,0,y,512,62)
  }
  views.set(rank,cv)
 }
 return views.get(rank)
}
export function morelSpore(c){
 const g=c.createRadialGradient(0,0,1,0,0,13)
 g.addColorStop(0,'#fff694');g.addColorStop(1,'#b7ee3600')
 oval(c,0,0,13,13,g)
 oval(c,-8,0,5,2,'#cedb5888');oval(c,0,0,6,6,'#392325')
 oval(c,0,0,5,5,'#ffb537');oval(c,-1,-1,3,3,'#fff9c1')
}
function plate(c,h,m){
 const f=h.plate,live=m.stage==='window',shield=m.bud?.hp>0
 const color=shield?'#69f4c8':'#ff7160'
 c.save();c.translate(h.x,h.y-19);c.rotate(h.rot)
 // Two hinged pieces reveal the recessed, beating core.
 if(f>.01){
  c.globalAlpha*=f
  const glow=c.createRadialGradient(0,0,4,0,0,32)
  glow.addColorStop(0,color);glow.addColorStop(1,color+'00')
  oval(c,0,0,32,28,glow)
  c.scale(f,1)
  oval(c,0,0,17,15,'#382130');oval(c,0,0,14,13,'#821f37')
  const pulse=1+.09*Math.sin(m.age*.2)
  oval(c,0,0,11*pulse,10*pulse,color)
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1);c.translate(13,0);c.rotate(.56*f)
   path(c,'M-2 -13 Q13 -15 16 -3 Q12 11 0 14 Q5 -1 -2 -13Z','#acb951','#3d341e',2)
   path(c,'M0 -12 Q9 -4 1 11 Q14 -2 0 -12Z','#f4e299',null);c.restore()
  }
  path(c,'M0 -8 Q2 -2 7 0 Q1 2 0 8 Q-1 2 -7 0 Q-2 -2 0 -8Z','#fff3b7',null)
  if(live){
   c.lineWidth=2;c.strokeStyle='#fff4bd';c.beginPath()
   c.arc(0,0,17,-Math.PI/2,TAU*(1-(m.time||192)/192)-Math.PI/2);c.stroke()
  }
 }
 c.restore()
}
export function paintMorel(c,boss,atlas=atlasFor(c)){
 const s=boss.s,m=boss.morel,l=m.legs,{bx,by,sway,fall,death}=m.body
 const dx=Math.cos(m.angle),[,sink,,reach]=m.pose
 const tile=(id,x,y,w,h=w,rot=0,mirror=1)=>{
  c.save();c.translate(x,y);c.rotate(rot);c.scale(mirror,1)
  c.drawImage(atlas,id%4*128,Math.floor(id/4)*128,128,128,-w/2,-h/2,w,h);c.restore()
 }
 c.save();c.translate(s.x,s.y)
 oval(c,0,0,58,12,'#16101d70')
 atlas=ranked(atlas,boss.variant?.rank)
 if(death)c.globalAlpha=1-.76*fall
 for(const f of l.feet){
  const x=(f.x-s.x)*(1+fall*.3),y=f.y-s.y-f.z-9
  oval(c,x,f.y-s.y,14,4,'#140c1580')
  c.lineCap='round';c.beginPath();c.moveTo(bx+f.side*12,by-26);c.lineTo(x,y)
  c.lineWidth=15;c.strokeStyle='#48301d';c.stroke()
  c.lineWidth=10;c.strokeStyle='#987043';c.stroke()
  tile(9,x,y,83,81,fall*f.side*.5,f.side)
 }
 const arms=[-1,1].map(side=>({side,x:bx+side*(37-8*Math.abs(dx)),y:-32+by+side*dx*7,
  rot:side*.35-sway*side*.17+dx*reach*.005+fall*side*.8})).sort((a,b)=>a.y-b.y)
 const drawArm=a=>tile(10,a.x,a.y,74,78,a.rot,a.side)
 drawArm(arms[0])
 const drawHead=h=>{
  tile(m.row,h.x,h.y,102,102,h.rot)
  if(m.blink){
   const g=c.createRadialGradient(h.x,h.y-20,1,h.x,h.y-20,34)
   g.addColorStop(0,'#fff2fdce');g.addColorStop(1,'#ed92ff00')
   oval(c,h.x,h.y-20,35,21,g)
   if(Math.sin(m.angle)>-.4)for(const offset of Math.abs(dx)>.85?[dx>0?8:-8]:[-9,9]){
    const x=h.x+dx*6+offset,y=h.y+6
    oval(c,x,y,7,5,'#84613e');oval(c,x,y+1,6,1.8,'#3f2a22')
   }
  }
  if(h.jaw>.03){
   c.save();c.translate(h.mx-s.x,h.my-s.y);c.rotate(h.rot)
   const f=h.jaw
   c.scale(.55+.55*f,.25+.85*f)
   oval(c,0,0,13,12,'#794532');oval(c,0,0,11,10,'#351928')
   oval(c,0,5,8,4,'#be5438')
   path(c,'M-9 -6 L-6 0 L-4 -9 M4 -9 L6 0 L9 -6 M-5 8 L-3 5 L-1 9 M1 9 L3 5 L5 8','#fff0ad',null)
   if(m.cue.kind==='triple'){
    c.globalAlpha=f;oval(c,0,0,6*f,6*f,'#ffcf52');oval(c,-1,-1,3*f,3*f,'#ffffbe')
   }
   c.restore()
  }
 }
 // Draw passive head first when the striking neck crosses its projection.
 const heads=m.heads.slice().sort((a,b)=>Number(a.jaw>.15)-Number(b.jaw>.15))
 for(const h of heads){
  const neckX=bx+h.side*12,neckY=-40+by
  c.lineCap='round';c.beginPath();c.moveTo(neckX,neckY)
  c.quadraticCurveTo(h.x,-61+by,h.x,h.y+16)
  for(const [w,color] of [[25,'#49341f'],[19,'#b18c52'],[8,'#f0d7a07d']]){
   c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
 }
 tile(8,bx,-38+by,122,109*(1-sink*.004-fall*.25),sway*.035-fall*.55+m.body.twist*.16+dx*.055)
 // Lobed collar, with the far side receding under the necks.
 for(let i=-3;i<=3;i++){
  const x=bx+i*8,y=by-51+Math.cos(i*.51)*6+dx*i
  oval(c,x,y,7,5,'#4e3729');oval(c,x,y-2,6,5,'#9b863c')
  oval(c,x-1,y-4,4,2,'#dcd279')
 }
 drawArm(arms[1])
 for(const h of heads)drawHead(h)
 if(boss.flash>0&&s.hp){c.globalAlpha=boss.flash/20;oval(c,bx,-55+by,33,23,'#fff6b8');c.globalAlpha=1}
 if(m.bud?.hp>0){
  const b=m.bud,h=m.heads.find(h=>h.side===m.side),x=b.x-s.x,y=b.y-s.y-26
  c.strokeStyle='#76f3cd';c.lineWidth=2;c.beginPath();c.moveTo(h.x,h.y-16);c.quadraticCurveTo(x,y-38,x,y);c.stroke()
  oval(c,x,y+17,15,5,'#130d2177');tile(9,x-7,y+13,32);tile(9,x+7,y+13,32)
  tile(2,x,y,49,49,.09*Math.sin(m.age*.16))
  for(let i=0;i<3;i++)oval(c,x-7+i*7,y-23,3,3,i<b.hp?'#a1ffe2':'#221d28')
 }
 for(const h of heads)plate(c,h,m)
 if(death)for(let i=0;i<22;i++){
  const t=clamp((death-.02*i)*1.8)
  c.globalAlpha=4*t*(1-t)
  oval(c,Math.sin(i*7)*(32+51*t),-66-75*t+123*t*t+noise(i)*29,4-2*t,3,i%2?'#b8bd58':'#efd087')
 }
 c.restore()
 // Rim over the silhouette, translucent fill underneath it.
 morelGround(c,boss,true)
}
export function morelGround(c,boss,rim=false){
 const q=boss.morel.cue
 if(!q||q.elapsed>q.wind+9)return
 const f=clamp(q.elapsed/q.wind),fade=1-clamp((q.elapsed-q.wind)/10)
 const {x,y,r,angle}=q
 c.save();c.globalAlpha=fade*(rim?.92:.4);c.lineJoin='round';c.lineCap='round'
 const triple=q.kind==='triple',over=q.kind==='overhead'
 const color=q.second?'#ff8d71':'#ffca65'
 if(triple){
  if(rim&&q.elapsed<=q.wind){
   c.translate(x,y)
   for(const a of q.rays){
    c.save();c.rotate(a)
    const plate=boss.morel.heads.find(h=>h.plate>.1)
    for(let i=0;i<12;i++){
     const d=15+i*15+f*10
     if(plate&&Math.hypot(x+Math.cos(a)*d-boss.s.x-plate.x,y+Math.sin(a)*d-boss.s.y-plate.y+19)<29)continue
     c.globalAlpha=(1-i*.060)*(.6+.4*f)
     oval(c,d,0,3.8,2.9,'#432523');oval(c,d,0,2.8,2,color)
    }
    c.restore()
   }
  }
 }else{
  c.beginPath()
  if(over)c.arc(x,y,r,0,TAU)
  else {c.moveTo(x,y);c.arc(x,y,r,angle-Math.PI/4,angle+Math.PI/4);c.closePath()}
  if(!rim){c.fillStyle=f<1?'#cb502e':'#ffed9f';c.fill()}
  else{
   c.strokeStyle='#472435';c.lineWidth=4;c.stroke()
   c.strokeStyle=color;c.lineWidth=2;c.stroke()
   c.beginPath();c.arc(x,y,Math.max(1,r*f),over?0:angle-Math.PI/4,over?TAU:angle+Math.PI/4)
   c.strokeStyle='#fff2b4';c.stroke()
   if(f===1)for(let i=0;i<14;i++){
    const a=over?i*TAU/14:angle+(i/13-.5)*Math.PI/2
    oval(c,x+Math.cos(a)*(r+q.elapsed-q.wind),y+Math.sin(a)*(r+q.elapsed-q.wind),3,3,color)
   }
  }
 }
 c.restore()
}
