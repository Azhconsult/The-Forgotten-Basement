import {ATTACKS} from '../art/dungeon-003/guardian/boss-rules.mjs'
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
export function paintMorel(c,boss,atlas=atlasFor(c)){
 const s=boss.s,m=boss.morel,l=m.legs,[,sink,lean,lr,ll,rr,rl,spread,power]=m.pose;const dx=Math.cos(m.angle),dy=Math.sin(m.angle),death=s.hp?0:clamp(1-s.ticks/90),fall=clamp(death*1.6),sway=l.blend*Math.sin(l.pace),bob=Math.abs(sway)*2;const bx=dx*lean,by=sink*.55-bob+fall*26;
 const tile=(id,x,y,w,h=w,rot=0,mirror=1)=>{c.save();c.translate(x,y);c.rotate(rot);c.scale(mirror,1);c.drawImage(atlas,id%4*128,Math.floor(id/4)*128,128,128,-w/2,-h/2,w,h);c.restore()};
 c.save();c.translate(s.x,s.y);oval(c,0,0,58,12,'#16101d70');if(boss.variant?.tint)c.filter=`hue-rotate(${boss.variant.tint}deg) saturate(1.25)`;if(death)c.globalAlpha=1-.55*fall;
 for(const f of l.feet)tile(9,(f.x-s.x)*(1+fall*.3),f.y-s.y-f.z-15,62,68,fall*f.side*.5,f.side);
 const heads=[-1,1].map(side=>{const reach=side<0?lr:rr,lift=side<0?ll:rl;return{side,x:bx+side*(28-13*Math.abs(dx)+spread+fall*19)+dx*reach,y:-83+by+side*dx*16+dy*reach*.35-lift+fall*20,rot:side*(.10+fall*.55)+dx*reach*.009}}).sort((a,b)=>a.y-b.y);
 const arms=[-1,1].map(side=>({side,x:bx+side*(37-8*Math.abs(dx)),y:-32+by+side*dx*7,rot:side*.35-sway*side*.17+dx*(lr+rr)*.005+fall*side*.8})).sort((a,b)=>a.y-b.y);
 const drawArm=a=>tile(10,a.x,a.y,74,78,a.rot,a.side);
 const drawNeck=h=>{const neckX=bx+h.side*12,neckY=-40+by;c.strokeStyle='#49341f';c.lineWidth=25;c.lineCap='round';c.beginPath();c.moveTo(neckX,neckY);c.quadraticCurveTo(h.x,-61+by,h.x,h.y+16);c.stroke();c.strokeStyle='#c2a570';c.lineWidth=19;c.stroke();c.strokeStyle='#f0d7a04d';c.lineWidth=6;c.stroke();};const drawHead=h=>{tile(m.row,h.x,h.y,102,102,h.rot);if(power>.1&&!death){c.save();c.globalAlpha=.6*power;oval(c,h.x,h.y+7,8,4,'#e4f68c');c.restore()}};
 drawArm(arms[0]);for(const h of heads)drawNeck(h);tile(8,bx,-38+by,111,105*(1-sink*.004-fall*.25),sway*.035-fall*.55);drawHead(heads[0]);drawHead(heads[1]);drawArm(arms[1]);if(boss.flash>0&&s.hp){c.globalAlpha=boss.flash/18;oval(c,bx,-65+by,37,29,'#fff6b8')};c.restore();
}
// Ground indications use the actual controller extents, not the pose reach.
export function morelGround(c,boss){
 const s=boss.s,h=ATTACKS[s.attack];c.save()
 for(const p of boss.morel.dust){const u=p.age/18;oval(c,p.x,p.y-4-u*10,5+u*13,3+u*6,`rgba(158,132,91,${.35*(1-u)})`)}
 if(!h||s.state!=='windup'){c.restore();return}
 const f=clamp(1-s.ticks/h.windup);c.lineWidth=2;c.strokeStyle=`rgba(184,216,85,${.35+.45*f})`;c.fillStyle=`rgba(165,190,69,${.05+.14*f})`;
 const circle=(x,y,r,a=0,b=TAU)=>{c.fillStyle=`rgba(165,190,69,${.05+.14*f})`;c.beginPath();if(b-a<TAU-.001)c.moveTo(x,y);c.arc(x,y,r,a,b);c.closePath();c.fill();c.stroke()};
 if(s.attack==='roots'){for(const q of s.targets){circle(q.x,q.y,h.radius);for(let i=0;i<8;i++){const a=i*TAU/8,r=h.radius*(.75+.2*Math.sin(i+f*4));oval(c,q.x+Math.cos(a)*r,q.y+Math.sin(a)*r,2+2*f,1.5,'#b3c661')}}}
 else if(s.attack==='charge'){let x=s.x,y=s.y;for(let i=0;i<=h.active;i++){if(i%6===0)circle(x,y,h.radius);x=Math.max(90,Math.min(870,x+Math.cos(s.aim)*h.speed));y=Math.max(130,Math.min(463,y+Math.sin(s.aim)*h.speed))}}
 else circle(s.x,s.y,h.radius,s.attack==='sweep'?s.aim-h.halfAngle:0,s.attack==='sweep'?s.aim+h.halfAngle:TAU);
 c.restore()
}
