import sheet from '../../art/bestiary/game/frames.json' with {type:'json'}
const tau=2*Math.PI
function disc(c,x,y,r,color,edge){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(color){c.fillStyle=color;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
}
function line(c,a,b,width,color){
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function ring(c,p,r,progress){
 disc(c,p.x,p.y,r,'#df57202c','#f8994a')
 c.beginPath();c.arc(p.x,p.y,r-3,-tau/4,tau*progress-tau/4)
 c.lineWidth=3;c.strokeStyle='#ffdd93';c.stroke()
}
export function paintGround(c,world,hazards,areas,melee){
 c.save()
 for(const z of hazards){
  const warn=z.start>world.time,green=z.kind==='acid'||z.kind==='lob'
  const color=green?'#bcf43c':'#ff9645'
  c.globalAlpha=warn?.4:Math.min(1,(z.until-world.time)*4+.18)
  disc(c,z.x,z.y,z.r,green?'#80a71a8a':'#d54e2891',color)
  for(let i=0;i<5;i++){
   const a=tau*i/5
   const x=z.x+.66*z.r*Math.cos(a),y=z.y+.66*z.r*Math.sin(a)
   if(z.kind==='spike'){
    c.fillStyle='#ffdf9a';c.beginPath();c.moveTo(x-6,y);c.lineTo(x,y-24);c.lineTo(x+6,y);c.fill()
   }else disc(c,x,y,2+1.6*Math.sin(i+world.time*7),color)
  }
  c.globalAlpha=1
 }
 for(const w of world.actors){
  if(!w.spec.cen)continue
  if(w.splitting){ring(c,w,w.spec.skill==='burst'?57:28,Math.min(1,w.age/.51));continue}
  if(!w.hp)continue
  const k=w.spec.skill,a=w.angle,wind=w.phase==='windup',active=w.phase==='active',p=wind?Math.min(1,w.age/w.wind):Math.min(1,w.age/w.spec.active)
  const v=(r,angle=a)=>({x:w.x+r*Math.cos(angle),y:w.y+r*Math.sin(angle)})
  if(w.phase==='emerge')ring(c,w,52,w.age/.31)
  if(!wind&&!active)continue
  if(wind&&w.reach){
   const q=v(w.reach)
   line(c,w,q,w.spec.radius*1.6,'#ed662f2e');line(c,w,q,2,'#ffb14d')
   disc(c,q.x,q.y,4,'#ffe9a1')
  }
  if(melee[k]){
   const [r,h]=melee[k]
   c.beginPath();c.moveTo(w.x,w.y);c.arc(w.x,w.y,r,a-h,a+h);c.closePath()
   c.fillStyle=wind?'#ff8b4140':'#ffcf7559';c.fill();c.strokeStyle='#ffb95c';c.lineWidth=2;c.stroke()
   if(active){
    const q=v(r,a-h+2*h*p)
    line(c,w,q,5,'#352438');line(c,w,q,2,'#d7c6a9')
    disc(c,q.x,q.y,9,'#67584f','#ead4aa')
   }
  }else if(areas[k]){
   const toward=['web','cloud','lob','bomb','dig','jump'].includes(k)
   ring(c,toward?w.goal:w,areas[k],wind?p:1)
   if(active&&toward&&!['dig','jump'].includes(k)){
    const x=w.x+(w.goal.x-w.x)*p,y=w.y+(w.goal.y-w.y)*p
    disc(c,x,y,7,'#26142463')
    disc(c,x,y-24*(1-p)-58*Math.sin(Math.PI*p),8,k==='web'?'#f5e7d2':k==='bomb'?'#ff9411':'#c3ee2c','#492737')
   }
  }else if(k==='spikes'){
   for(const q of w.spikes.slice(w.emitted))ring(c,q,30,wind?p:1)
  }else if(k==='echo'){
   const r=active?Math.max(3,277*p):43
   c.beginPath();c.arc(w.x,w.y,r,a+1.33,a+tau+.35);c.strokeStyle='#ffb3fa';c.lineWidth=active?6:2;c.stroke()
  }else if(k==='link'&&(w.link||w.ally)){
   const q=w.link||w.ally
   if(q.hp>0){
    line(c,w,q,wind?2:6,wind?'#ffd86b':'#59d9a6')
    if(active)disc(c,q.x,q.y-19,q.spec.radius+9,'#80faca27','#aeffcc')
   }
  }else if(wind&&['bolt','fan'].includes(k)){
   for(const h of k==='fan'?[-.3,0,.3]:[0])line(c,w,v(105,a+h),2,'#ffdf796e')
  }
 }
 c.restore()
}
export function paintCreature(c,w,img){
 const s=w.spec,k=s.skill,frames=sheet.frames[w.type]
 if(!img||!w.hp&&w.age>.63)return
 const active=w.phase==='active',t=w.age,p=active?Math.min(1,t/s.active):0
 const fly=s.family===1||s.family===11
 const back=Math.sin(w.angle)<-.72
 const idle=!w.moving,walk=Math.floor(w.walk*1.6)%2
 let pose=!w.hp?6:w.phase==='windup'?3:active||w.phase==='emerge'?4:w.phase==='recovery'?5:idle?0:1+walk
 if(w.hp&&w.phase==='recovery'&&['fan','lob'].includes(k))pose=2
 if(s.child)pose=(walk+Number(active))%2
 else if(w.splitting)pose=3
 else if(w.hp&&w.phase==='chase'){
  if(s.family===3&&back)pose=7
  if(s.family===2&&Math.sin(w.angle)>.75)pose=7
  if(fly)pose=Math.floor(t*13)%2+1
  if(k==='sleep'&&!w.awake)pose=1
  if(s.family===6)pose=w.exhausted?5:1+Math.floor(t*3)%2
 }
 if(k==='dig'&&active){
  c.save()
  for(let i=0;i<4;i++)disc(c,w.x+Math.sin(i*2+t*9)*10,w.y+i*2,5+i,'#906039','#502e24')
  c.restore();return
 }
 const [u,v,width,height]=frames[pose]
 const lift=!w.hp?0:active&&k==='jump'?Math.sin(p*Math.PI)*67:fly?18+Math.sin(t*12+w.id)*3:0
 const z=s.size/Math.max(width,height)
 const h=z*height,b=z*width
 const flip=s.family===10||s.family===2&&[1,2,3,4,5,6].includes(pose)||s.family===3&&pose!==7||s.family===7
 c.save()
 c.fillStyle='#170e1b74';c.beginPath();c.ellipse(w.x,w.y,s.radius+5,6,0,0,tau);c.fill()
 if(k==='chain'&&w.hp&&w.trail){
  for(let i=w.trail.length-1;i>=4;i-=5){
   const q=w.trail[i]
   disc(c,q.x,q.y-10,9,'#a34425','#472127');disc(c,q.x-2,q.y-14,4,'#ffb764')
  }
 }
 c.translate(w.x,w.y+6-lift-(w.moving&&!fly?Math.abs(Math.sin(w.walk*1.8))*3:0))
 if(w.hp&&w.flash>.01)c.filter='brightness(1.7)'
 if(!w.hp)c.globalAlpha=1-(t/.63)**2
 if(w.splitting)c.translate(Math.sin(t*88)*3,0)
 if(w.rising>0)c.globalAlpha=Math.max(.15,1-w.rising/.4)
 const mirror=(Math.cos(w.angle)<0)===flip
 if(mirror)c.scale(-1,1)
 const breath=w.hp&&idle?.024*Math.sin(t*6+w.id):0
 c.drawImage(img,u,v,width,height,-b/2,-h*(1+breath),b,h*(1+breath))
 c.restore()
 if(w.hp&&['guard','ram'].includes(k)&&w.phase!=='recovery'){
  c.save();c.beginPath();c.arc(w.x,w.y-8,s.radius+10,w.angle-.97,w.angle+.97)
  c.strokeStyle=w.blocked>0?'#fff':'#ffe19a';c.lineWidth=w.blocked>0?5:2;c.stroke();c.restore()
 }
}
