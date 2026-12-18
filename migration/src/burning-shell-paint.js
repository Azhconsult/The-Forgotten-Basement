import {capPalette} from './cap-palette.js'
import {courier} from './shell-courier.js'
import {rushWidth} from './burning-shell.js'
import {mantle,accent} from './duel-ornaments.js'
const tau=Math.PI*2,rad=tau/360
function oval(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill()
}
function rim(c,color='#ffcd68'){
 c.lineWidth=4;c.strokeStyle='#4b241b';c.stroke()
 c.lineWidth=2;c.strokeStyle=color;c.stroke()
}
function disc(c,x,y,r,fire){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(fire){c.fillStyle='#ff5a257d';c.fill()}
 rim(c,fire?'#ff9b32':'#ffce87')
}
function area(c,m,progress=1){
 c.beginPath()
 if(m.kind==='rush'){
  const d=(m.distance-m.travel)*progress,w=rushWidth
  c.roundRect(-w,-w,d+2*w,2*w,w)
 }else if(m.kind==='stomp')c.arc(0,0,m.radius*progress,0,tau)
 else{c.moveTo(0,0);c.arc(0,0,m.radius*progress,-75*rad,75*rad);c.closePath()}
}
export function shellGround(c,b){
 const {s,shell:m}=b
 c.save()
 for(const v of m.spots){
  c.globalAlpha=Math.min(1,v.ttl/20);disc(c,v.x,v.y,42,true)
  for(let i=0;i<8;i++){
   const t=(m.age+13*i)%32/32
   oval(c,v.x+Math.sin(i*9)*30,v.y+Math.cos(i*9)*25-10*t,4-3*t,5+4*t,i%2?'#ffda5e':'#ff7936')
  }
 }
 c.globalAlpha=1
 if(m.stage==='route'){
  c.beginPath();c.moveTo(s.x,s.y);c.lineTo(m.node.x,m.node.y);rim(c,'#83deff')
  disc(c,m.node.x,m.node.y,10,false)
 }
 const w=m.runner
 if(w?.hp){
  c.beginPath();c.moveTo(s.x,s.y);c.lineTo(w.x,w.y);c.setLineDash([6,6]);rim(c,'#faca4d');c.setLineDash([])
 }
 if(m.stage==='wind'||m.stage==='active'||m.stage==='recover'&&m.time<12){
  const active=m.stage!=='wind'
  if(m.stage==='recover')c.globalAlpha=1-m.time/12
  c.translate(s.x,s.y);c.rotate(m.dir)
  if(m.kind!=='fire'){
   area(c,m)
   c.fillStyle=active?'#ff9c496e':'#eb552548';c.fill();rim(c,active?'#fff5b0':accent[b.variant.rank])
   if(!active){
    area(c,m,m.time/m.length);c.lineWidth=2;c.strokeStyle='#ffedb9';c.stroke()
   }
   if(m.kind==='stomp'&&active){
    for(let i=0;i<16;i++){
     c.rotate(tau/16);c.beginPath();c.moveTo(49,0)
     c.lineTo(84,-9);c.lineTo(103,3);c.lineTo(m.radius-10,0)
     rim(c,'#ffb653')
    }
   }
   if(b.variant.rank===2&&m.kind==='vent'){
    c.beginPath()
    for(let i=-25;i<=25;i++){
     const a=i*3*rad,r=m.radius-(i%2?12:4);c.lineTo(r*Math.cos(a),r*Math.sin(a))
    }
    rim(c)
   }
  }
  if(m.kind==='vent'&&!active){
   c.rotate(-m.dir)
   for(const v of m.marks)disc(c,v.x-s.x,v.y-s.y,42,false)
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
export function paintShell(c,img,b){
 const {shell:m,s}=b
 if(s.defeated)return
 const {dx,dy,lean,sink,lift,spread,pitch,jaw,open,step,death,fall,mx,my}=m.pose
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
  const y=-21+sink*.24-lift-d*6*(1-contact)+rock*4+fall*9
  const k=1-d*.105
  const r=z*(lift*.015+.06*open+fall*.45)+rock*.15
  tile(4+i,x,y,i?259:55,254,k,k,r)
  tile(6+i,x-z*11,y-20+lift*.22,i?237:83,219,k,k,r*.7+z*open*.24)
 }
 const behind=Math.max(0,Math.min(1,(side-.16)/.44))
 if(behind>0)hand(1-near)
 tile(2,lean,-42+sink,157,216,1-side*.13,1-.34*fall,step*.038)
 if(back<1){
  c.save();c.globalAlpha*=1-back
  tile(3,lean+dx*24,-45+sink,158,211,1-side*.34,1-.5*fall,dx*.06)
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
 const cap=(i)=>tile(i,lean,-66+sink-7*open+dy*3,157,173,1-.11*side+.04*fall,1-.35*fall-.065*back,pitch*dx+step*.042+fall*.23)
 cap(0)
 if(back>0){c.save();c.globalAlpha*=back;cap(1);c.restore()}
 for(let i=0;i<Math.max(1,m.heat);i++){
  c.save();c.globalAlpha*=m.heat?.93+.07*Math.sin(m.age*.19+i):.26*Math.min(1,m.age/30);cap(13+i);c.restore()
 }
 if(!fall){
  for(const z of [-1,1]){
   const rank=b.variant.rank
   mantle(c,rank,lean+z*(46-side*6),sink-90-7*open+z*dx*pitch*40,z,m.age,m.heat*.25)
  }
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
   const d=erupt?m.radius*t:death?100*t:dust?12+18*t:steam?52+t*24:52+(m.radius-52)*(m.time+t)/15
   const x=steam?Math.sin(i*12)*41:Math.cos(a)*d-(dust?dx*56*t:0)
   const y=steam?-42-94*t:Math.sin(a)*d-(dust?dy*56*t:0)-(erupt?54*(1-t):death?65+Math.sin(t*Math.PI)*56-70*t:16*t)
   c.globalAlpha=3*t*(1-t)*(steam?open:1)
   oval(c,x,y,steam?4+t*7:5,erupt?10:4+t*4,steam?'#fff2cb':erupt||death?i%2?'#ffc249':'#ff6b20':'#d6b180')
  }
 }
 c.restore()
 if(m.stage==='wind'){
  c.save()
  if(m.kind==='fire'){
   c.translate(m.source.x,m.source.y)
   for(const a of m.rays)for(let i=1;i<=12;i++){
    const d=i*17+m.time%17
    c.globalAlpha=1-i*.045
    oval(c,d*Math.cos(a),d*Math.sin(a),3,3,'#713125')
    oval(c,d*Math.cos(a),d*Math.sin(a),2,2,'#ffdf87')
   }
  }else{
   c.translate(s.x,s.y);c.rotate(m.dir)
   area(c,m)
   c.globalAlpha=.66;c.strokeStyle='#ffe0a2';c.lineWidth=1.5;c.stroke()
  }
  c.restore()
 }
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
