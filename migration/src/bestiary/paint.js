import {drawCrawl} from './crawl.js'
import sheet from '../../art/bestiary/game/frames.json' with {type:'json'}
import layers from '../../art/bestiary/game/wings.json' with {type:'json'}
import {sampleMotion} from './motion.js'
const tau=2*Math.PI
function disc(c,x,y,r,color,edge){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(color){c.fillStyle=color;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
}
function line(c,a,b,width,color){
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function stamp(c,img,rect,x,y,width){
 const [u,v,w,h]=rect,dy=h*width/w
 c.drawImage(img,u,v,w,h,x-width/2,y-dy/2,width,dy)
}
// Draw only live matter on the ground. No aim vector, future landing marker or sector.
export function paintGround(c,world,hazards,img){
 c.save()
 for(const z of hazards){
  const green=z.kind==='acid'||z.kind==='lob',left=z.until-world.time
  const color=green?'#bcf43c':'#ff9645'
  c.globalAlpha=z.start>world.time?.5:Math.min(1,left*4+.18)
  if(green&&img)stamp(c,img,sheet.frames.cen041[6],z.x,z.y,2.1*z.r)
  for(let i=0;i<9;i++){
   const a=tau*i/9,n=i%3?.72:.29
   const x=z.x+n*z.r*Math.cos(a),y=z.y+n*z.r*Math.sin(a)
   if(z.kind==='spike'){
    c.fillStyle='#ffdf9a';c.beginPath();c.moveTo(x-6,y);c.lineTo(x,y-24);c.lineTo(x+6,y);c.fill()
   }else{
    disc(c,x,y,z.r*.36,green?'#81ac268c':'#df622455')
    disc(c,x,y-5*Math.sin(i+world.time*7),2.2+1.6*Math.sin(i+world.time*7),color)
   }
  }
  c.globalAlpha=1
 }
 for(const w of world.actors){
  if(!w.spec.cen||!w.hp||w.phase!=='active')continue
  const k=w.spec.skill,a=w.angle,p=Math.min(1,w.age/w.spec.active)
  if(['web','cloud','lob','bomb'].includes(k)){
   const x=w.origin.x+(w.goal.x-w.origin.x)*p,y=w.origin.y+(w.goal.y-w.origin.y)*p
   disc(c,x,y,7,'#26142463')
   const h=y-25*(1-p)-58*Math.sin(Math.PI*p)
   if(k==='lob'&&img)stamp(c,img,sheet.frames.cen041[5],x,h,28)
   else{
    disc(c,x,h,9,k==='web'?'#f5e7d2':k==='bomb'?'#ff9411':'#c3ee2c','#492737')
    disc(c,x-3,h-3,3,'#fffada')
   }
  }else if(k==='echo'){
   // The wave itself is damaging; its open side is safe.
   const r=Math.max(3,277*p)
   c.beginPath();c.arc(w.x,w.y,r,a+1.33,a+tau+.35);c.strokeStyle='#ffb3fa';c.lineWidth=6;c.stroke()
  }else if(k==='link'&&w.link?.hp>0){
   const q=w.link
   line(c,w,q,5,'#59d9a6');line(c,w,q,1.4,'#dbffe7')
   for(let j=0;j<4;j++){
    const u=(p*3+j/4)%1
    disc(c,w.x+(q.x-w.x)*u,w.y+(q.y-w.y)*u,3,'#e1fff5')
   }
  }
 }
 c.restore()
}
function flight(c,w,bits,m,scale){
 const [,,width,height]=sheet.frames[w.type][0]
 const {axles,y}=layers[w.type],f=w.spec.family===1
 const swing=Math.sin(m.flap)*(f?.48:.35)+Math.sin(2*m.flap)*.08
 c.scale(scale,scale);c.translate(-width/2,-height)
 for(const [i,[x,h]] of axles.entries()){
  c.save();c.translate(x,h);c.rotate((i?1:-1)*swing)
  // The downbeat sweeps forward, then the joint folds on the return stroke.
  c.scale(.91+.09*Math.cos(m.flap),1)
  c.drawImage(bits,2+i*120,y,width,height,-x,-h,width,height)
  c.restore()
 }
 c.drawImage(bits,242,y,width,height,0,0,width,height)
}
export function paintCreature(c,w,img,bits,larva){
 if(!img||!w.hp&&w.age>.63)return
 const s=w.spec,k=s.skill,m=sampleMotion(w)
 const frames=sheet.frames[s.art??w.type]
 if(k==='dig'&&w.phase==='active'){
  c.save()
  const earth=w.motion?.crawl?.earth??[]
  for(let i=earth.length-1;i>=0;i--){
   const q=earth[i]
   stamp(c,img,frames[7],q.x,q.y-3,35-i*4)
  }
  for(let i=0;i<5;i++){
   const a=i*2+w.age*9
   disc(c,w.x+Math.sin(a)*13,w.y-5-14*Math.abs(Math.cos(a)),1+i*.55,'#af8050','#502e24')
  }
  c.restore();return
 }
 const [u,v,width,height]=frames[m.pose]
 const z=m.size/Math.max(width,height),h=z*height,b=z*width
 c.save()
 const segmented=larva&&w.motion?.crawl&&w.hp&&w.phase!=='emerge'
 if(w.hp&&!segmented){
  c.fillStyle='#170e1b74';c.beginPath()
  c.ellipse(w.x,w.y,(s.radius+5)*(1-.24*m.arc),6,0,0,tau);c.fill()
 }
 if(segmented){
  drawCrawl(c,w,larva)
  if(k==='dig'&&w.phase==='windup'){
   const t=Math.min(1,w.age/w.wind)
   stamp(c,img,frames[7],w.x,w.y+1,60*t)
  }
  c.restore();return
 }
 c.translate(w.x+m.ax,w.y+6-m.lift+m.ay-m.breath)
 c.rotate(m.pitch)
 if(w.hp&&w.flash>.01)c.filter=w.blocked>0?'brightness(1.3) saturate(.5)':'brightness(1.7)'
 c.globalAlpha=w.rising>0?Math.max(.15,1-w.rising/.4):m.fade
 if(m.wing&&bits){
  if(s.family===11&&m.side<0)c.scale(-1,1)
  flight(c,w,bits,m,s.size/frames[0][2])
 }else{
  if(m.mirror)c.scale(-1,1)
  const pivot=w.type==='cen102'&&m.pose===5?.34:w.type==='cen082'&&m.pose===4?.31:w.type==='cen050'&&m.pose===4?.35:.5
  c.drawImage(img,u,v,width,height,-b*pivot,-h,b,h)
 }
 c.restore()
}
