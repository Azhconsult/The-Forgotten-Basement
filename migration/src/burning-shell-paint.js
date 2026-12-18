import {capPalette} from './cap-palette.js'
import {courier} from './shell-courier.js'
import {kindle,ventFront} from './burning-shell.js'
import {heatGlow,effect,shotColors} from './duel-fx.js'
import {crest} from './shell-crests.js'
const tau=Math.PI*2,rad=tau/360
function oval(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill()
}
function rim(c,color='#ffcd68'){
 c.lineWidth=4;c.strokeStyle='#4b241b';c.stroke()
 c.lineWidth=2;c.strokeStyle=color;c.stroke()
}
function lava(c,v,fx){
 const lit=v.age>kindle,t=Math.min(1,v.age/kindle)
 c.save();c.translate(v.x,v.y);c.imageSmoothingEnabled=true
 c.globalAlpha=Math.min(1,v.ttl/18)
 if(lit){
  heatGlow(c,0,0,62,'#ff6300e0')
  effect(c,fx,1,v.age,-46,-46,92,79)
  for(let j=0;j<4;j++){
   const h=21+5*Math.sin(v.age*.19+j)
   effect(c,fx,2,v.age+j*6,Math.cos(j*2.7)*31-10,Math.sin(j*2.7)*17-h,20,h)
  }
 }else{
  // Hairline cracks and rising sparks are the first stage of ignition.
  heatGlow(c,0,0,22+t*32,'#ff6500b0')
  c.lineJoin='round'
  for(let i=0;i<7;i++){
   c.save();c.rotate(i*tau/7)
   c.beginPath();c.moveTo(0,0);c.lineTo(13*t,5);c.lineTo(24*t,-2);c.lineTo(38*t,3)
   c.lineWidth=4;c.strokeStyle='#411c16';c.stroke()
   c.lineWidth=1.8;c.strokeStyle=t>.74?'#fff39b':'#ff922d';c.stroke()
   c.restore()
   const u=(v.age+i*5)%21/21
   oval(c,Math.sin(i*7)*24*t,Math.cos(i*7)*14-22*u,1.8,2.4,'#ffdc62')
  }
 }
 c.restore()
}
export function shellGround(c,b,fx){
 const {s,shell:m}=b
 c.save()
 for(const v of m.spots)lava(c,v,fx)
 if(m.kind==='stomp'&&m.age-m.lastPulse<10&&s.hp){
  const k=1-(m.age-m.lastPulse)/10
  for(const x of b.variant.rank===4?[-m.separation,m.separation]:[0]){
   heatGlow(c,s.x+x,s.y-23,45+40*k,'#ffb037cf')
  }
 }
 if(m.kind==='vent'&&m.stage==='active'){
  const r=ventFront(m)
  c.imageSmoothingEnabled=true
  const n=Math.ceil(r*150*rad/15)
  for(let i=0;i<=n;i++){
   const a=m.dir+150*rad*(i/n-.5),x=s.x+Math.cos(a)*(r-5),y=s.y+Math.sin(a)*(r-5)
   heatGlow(c,x,y,23,'#ff7a00de')
   effect(c,fx,2,m.age+i*4,x-14,y-32,28,40)
  }
 }
 if(m.kind==='stomp'&&(m.stage==='active'||m.stage==='recover'&&m.time<=14)){
  const u=m.stage==='active'?0:m.time/15
  c.globalAlpha=1-u;c.translate(s.x,s.y)
  for(let j=0;j<14;j++){
   c.rotate(tau/14);const r=m.radius*(1+u*.36)
   c.beginPath();c.moveTo(12,0);c.lineTo(r*.7,6);c.lineTo(r*.83,0);c.lineTo(r,4)
   rim(c,'#ffbd50')
  }
 }
 c.restore()
}
export function flameRunner(c,b){
 const m=b.shell,w=m.runner
 if(!w?.hp)return
 const g=Math.min(1,1-w.rising/.55)
 c.save();c.translate(w.x,w.y)
 oval(c,0,0,21,6,'#25142280')
 c.translate(0,-18*g);c.scale(.65+.35*g,.45+.55*g)
 courier(c,m.bud.angle,m.bud.legs.pace/tau)
 for(let i=-1;i<=1;i++)oval(c,7*i,-41,3,3,w.hp>i+1?'#ffe89a':'#482021')
 c.restore()
}
export function paintShell(c,img,b,fx){
 const {shell:m,s}=b
 if(s.defeated)return
 const {sway,lag,dx,dy,lean,sink,lift,spread,pitch,jaw,open,step,death,fall,mx,my}=m.pose
 const side=Math.abs(dx),back=Math.max(0,Math.min(1,(-dy+.08)*2.5))
 const atlas=capPalette(img,b.variant.rank,true)
 function tile(i,x,y,ax,ay,sx=1,sy=1,rot=0){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(sx*.535,sy*.535)
  c.drawImage(i<2?atlas:img,i%4*320,Math.floor(i/4)*320,320,320,-ax,-ay,320,320)
  c.restore()
 }
 c.save();c.translate(s.x,s.y)
 oval(c,0,0,68-15*fall,13,'#23121274')
 c.globalAlpha=Math.min(1,(1-death)*4)
 const feet=m.legs.feet,near=dx>0?0:1
 for(const f of feet){
  const x=f.x-s.x,y=f.y-s.y
  c.beginPath();c.moveTo(lean+f.side*19,sink-34);c.lineTo(x,y-f.z-9)
  c.lineCap='round';c.lineWidth=19;c.strokeStyle='#281714';c.stroke()
  c.lineWidth=12;c.strokeStyle='#67351b';c.stroke()
  oval(c,x,y,15,4,'#1f131172')
  tile(f.side<0?8:9,x,y-f.z,f.side<0?114:201,294,1,1,f.z*.021*f.side)
 }
 const hand=i=>{
  const z=i?1:-1,d=z*dx,rock=z*step
  const x=lean*.65+z*(55-side*14+spread+fall*15)+dx*(lift*.24-rock*6)
  const strike=m.kind==='stomp'&&['wind','recover','active'].includes(m.stage)
  const contact=strike?Math.max(0,Math.min(1,(sink-3)/8)):0
  const y=-21+z*3*sway+sink*.24-lift-d*6*(1-contact)+rock*4+fall*9
  const k=1-d*.105
  const r=z*(lift*.015+.06*open+fall*.45)+rock*.15
  tile(4+i,x,y,i?259:55,254,k,k,r)
  tile(6+i,x-z*11,y-20+lift*.22,i?237:83,219,k,k,r*.7+z*open*.24)
 }
 const behind=Math.max(0,Math.min(1,(side-.16)/.44))
 if(behind>0)hand(1-near)
 tile(2,lean,-42+sink,157,216,1-side*.13,1-.34*fall,step*.038+.05*sway)
 if(back<1){
  c.save();c.globalAlpha*=1-back
  tile(3,lean+dx*24,-45+sink,158,211,1-side*.34,1-.5*fall,dx*.06+.05*sway)
  c.restore()
 }
 const cx=lean*.85+dx*13,cy=-21+sink*.53
 if(open>.01){
  oval(c,cx,cy-5,24*open,14*open,'#b45d36')
  oval(c,cx,cy-6,19*open,12*open,'#ffdc96')
  oval(c,cx-3,cy-8,11*open,8*open,'#fff2c2')
 }
 for(const i of [0,1]){
  const z=i?1:-1
  tile(10+i,cx+z*(18+open*12),cy-open*3,i?190:124,250,1-side*.15,1,z*(.49*open+.45*fall))
 }
 tile(12,cx,cy+open*9,157,253,1-side*.18,1-.34*open,step*.05)
 const base=-66+sink-7*open+dy*3,roll=pitch*dx+lag*.082+step*.042+fall*.23
 const scaleX=1-.11*side+.04*fall,scaleY=1-.35*fall-.065*back
 const cap=(i)=>tile(i,lean,base,157,173,scaleX,scaleY,roll)
 cap(0)
 if(back>0){c.save();c.globalAlpha*=back;cap(1);c.restore()}
 for(let i=0;i<Math.max(1,m.heat);i++){
  c.save();c.globalAlpha*=m.heat?.93+.07*Math.sin(m.age*.19+i):.26*Math.min(1,m.age/30);cap(13+i);c.restore()
 }
 if(b.variant.rank)for(const z of [-1,1]){
  c.save();c.translate(lean,base);c.rotate(roll);c.scale(z*scaleX,scaleY)
  c.translate(46,-26);crest(c,b.variant.rank,m.heat*.25);c.restore()
 }
 if(!fall){
  if(m.delivered&&m.age-m.delivered<22){
   c.save();const u=(m.age-m.delivered)/22;c.globalAlpha=1-u
   c.beginPath();c.arc(cx,cy-24,24+55*u,0,tau);rim(c,'#ffdc6b');c.restore()
  }
 }
 if(behind<1){c.save();c.globalAlpha*=1-behind;hand(1-near);c.restore()}
 hand(near)
 if(jaw>.01){
  oval(c,mx,my,11*jaw,9*jaw,'#63201a')
  oval(c,mx,my,8*jaw,6*jaw,'#ff752e')
  oval(c,mx,my,5*jaw,4*jaw,'#fffa8a')
 }
 if(b.flash&&s.hp)oval(c,lean,sink-58,25,15,'rgba(255,235,174,'+b.flash/18+')')
 // A fixed bank of procedural motes. No render-clock or random state.
 const steam=m.stage==='cool'||m.stage==='close',active=m.stage==='active'
 const dust=m.kind==='rush'&&(active||m.stage==='recover'&&m.time<15)
 const erupt=active&&m.kind==='vent'
 if(steam||dust||erupt||death||m.kind==='stomp'&&m.stage==='recover'&&m.time<14){
  for(let i=0;i<(erupt?44:18);i++){
   const t=death||((m.age+i*13)%32)/32
   const a=erupt?m.dir+((i%11)/10-.5)*150*rad:i*7
   const d=erupt?ventFront(m)*t:death?100*t:dust?12+18*t:steam?52+t*24:52+(m.radius-52)*(m.time+t)/15
   const x=steam?Math.sin(i*12)*41:Math.cos(a)*d-(dust?dx*56*t:0)
   const y=steam?-42-94*t:Math.sin(a)*d-(dust?dy*56*t:0)-(erupt?54*(1-t):death?65+Math.sin(t*Math.PI)*56-70*t:16*t)
   c.globalAlpha=3*t*(1-t)*(steam?open:1)
   oval(c,x,y,steam?4+t*7:5,erupt?10:4+t*4,steam?'#fff2cb':erupt||death?i%2?'#ffc249':'#ff6b20':'#d6b180')
  }
 }
 if(m.stage==='wind'){
  const f=m.time/m.wind
  c.imageSmoothingEnabled=true
  if(m.kind==='fire')heatGlow(c,mx,my,22*f,shotColors[b.variant.rank]||'#ffca4eff')
  if(m.kind==='rush'){
   const k=f*f
   for(let j=0;j<7;j++){
    const u=(m.age+j*7)%21/21
    c.globalAlpha=k*(1-u)
    oval(c,-dx*(30+u*42)+Math.sin(7*j)*32,-dy*(30+u*42)-6-u*14,4+7*u,4+4*u,'#efca91')
   }
   c.globalAlpha=1
   heatGlow(c,dx*42,-32+dy*25,32*k,'#ff912aee')
  }
  if(m.kind==='stomp'||m.kind==='vent'){
   for(const z of [-1,1]){
    const x=lean*.65+z*(55-side*14+spread)+dx*lift*.24,y=-21+sink*.24-lift-z*dx*6
    heatGlow(c,x,y,32*f,'#ff781bdf')
    effect(c,fx,2,m.age+z*6+6,x-13*f,y-30*f,26*f,32*f)
   }
  }
 }
 c.restore()
}
export function shellMeter(c,m){
 c.fillStyle='#231419';c.fillRect(397,101,166,10)
 for(let i=0;i<4;i++){
  c.fillStyle=i<m.heat?'#ff9437':'#66504a';c.fillRect(400+41*i,103,37,5)
 }
 if(m.stage==='cool'){
  c.fillStyle='#9bebee';c.fillRect(400,103,160*(1-m.time/180),5)
  c.fillStyle='#291617';c.fillRect(399,112,162,20)
  c.fillStyle='#b8fcff';c.font='bold 14px Georgia';c.textAlign='center';c.fillText('Броня раскрыта',480,127)
 }
}
