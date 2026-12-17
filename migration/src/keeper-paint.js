import {ATTACKS} from '../art/dungeon-003/guardian/boss-rules.mjs'
import {dustLife} from './keeper-motion.js'
const tau=2*Math.PI
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
function circle(c,x,y,rx,ry,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill()
}
function glow(c,x,y,r,power){
 if(power<.01)return
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba(255,235,105,'+power+')')
 g.addColorStop(.38,'rgba(255,117,18,'+(.78*power)+')')
 g.addColorStop(1,'#ff440000')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export function paintKeeper(c,img,boss){
 const {s,keeper:m,age}=boss,l=m.legs
 const dying=s.hp?0:clamp(1-s.ticks/90)
 const collapse=smooth((dying-.13)/.52),fade=Number(dying>=.64)
 const [_,lean,sink,roll,reach,lift,second,raise,spread,turn,light]=m.pose.map(v=>v*(1-smooth(dying/.25)))
 const dx=Math.cos(m.angle),dy=Math.sin(m.angle),profile=Math.abs(dx)
 const flip=[7,0,1].includes(m.row)?-1:1,view=[2,1,0,1,2,3,4,3][m.row]
 const shoulder=m.legs.blend*Math.sin(l.pace),sway=shoulder*3
 const pulse=Math.sin(age*.073)*(1-l.blend)
 const x=dx*lean+sway+dx*collapse*6
 const y=sink*.57-Math.abs(shoulder)*3+pulse*1.45+collapse*28
 const tilt=roll*flip+shoulder*.039+dx*lean*.007+Math.sin(dying*18)*collapse*.08
 const squash=1-sink*.0065-collapse*.38
 const tile=(id,u,v,w,h=w,angle=0,mirror=1,opacity=1)=>{
  if(opacity<=0)return
  c.save();c.translate(u,v);c.rotate(angle);c.scale(mirror,1)
  c.globalAlpha=opacity
  c.drawImage(img,id%4*192,Math.floor(id/4)*192,192,192,-w/2,-h/2,w,h)
  c.restore()
 }
 c.save();c.translate(s.x,s.y)
 circle(c,0,0,63,12,'#150c1870')
 if(boss.variant?.tint)c.filter='hue-rotate('+boss.variant.tint+'deg) saturate(1.25)'
 if(fade<1){
  for(const f of l.feet){
   const u=f.x-s.x,v=f.y-s.y
   circle(c,u,v,17,3,'#150c1860')
   tile(6,(u+x)*.5,v-f.z-25,33,38,tilt,f.side,1-fade)
   tile(7,u,v-f.z-13,37,35,-f.side*f.z*.025,profile>.5?flip:-f.side,1-fade)
  }
  function arm(side){
   const main=side===-flip
   const force=main?reach:second,height=main?lift:raise
   const travel=side*shoulder
   const wrist=turn*(main||s.attack!=='sweep'?1:.14)
   const depth=side*dx
   const forward=force+10+travel*9
   const width=51-16*profile+spread*(1-profile*.45)+wrist*(11+profile*9)
   const ax=x+side*(41-12*profile),ay=-59+y+depth*7
   const u=x+side*(width+collapse*7)+dx*forward
   const down=main&&s.attack==='sweep'?smooth((force-24)/14):0
   const v=Math.min(-21-Math.max(0,force)*.075,-29+depth*6+y*.42-height+dy*forward*.24-travel*4+collapse*7+down*13)
   const elbowX=ax+(u-ax)*.44+side*7,elbowY=ay+(v-ay)*.48-5
   const length=Math.hypot(u-elbowX,v-elbowY)
   const rotation=Math.atan2(v-elbowY,u-elbowX)-Math.PI/2
   const scale=1+depth*.065+Math.max(0,force)*.003
   const angle=side*(wrist*Math.PI+travel*.12+.1)+dx*force*.012
   tile(6,ax,ay,39,39,-side*.27,-side,1-fade)
   tile(6,(ax+elbowX)*.5,(ay+elbowY)*.5,35,Math.hypot(ax-elbowX,ay-elbowY)+22,Math.atan2(elbowY-ay,elbowX-ax)-Math.PI/2,-side,1-fade)
   tile(6,(elbowX+u)*.5,(elbowY+v)*.5,35,length+29,rotation,-side,1-fade)
   tile(5,elbowX,elbowY,40,41,-side*.14,-side,1-fade)
   const r=51*scale
   const pull=side*(.14+.09*Math.sin(age*.12+side)+travel*.19)-dx*force*.012
   // The cuff and chain must change attachment with the wrist, not
   // cross-dissolve between two hands at the same time.
   const lifted=wrist>.86, punch=force>20&&profile>.5&&wrist<.58
   const id=lifted?9:punch?10:force>17&&profile<=.5&&wrist<.58?11:8
   const rot=lifted?angle-side*Math.PI:punch?-dy*flip*.28:id===11?side*.08:angle
   const offX=punch?flip*16:side*(lifted?-16:16)
   const offY=punch?7:lifted?11:-11
   const linkX=u+(offX*Math.cos(rot)-offY*Math.sin(rot))*scale
   const linkY=v+(offX*Math.sin(rot)+offY*Math.cos(rot))*scale
   const chain=Math.min(25,Math.max(5,-linkY))
   tile(id,u,v,r,r,rot,punch?flip:-side,1-fade)
   tile(12,linkX-Math.sin(pull)*chain*.5,linkY+Math.cos(pull)*chain*.5,chain,chain,pull,1,1-fade)
  }
  const front=side=>dy>.85||profile>.52&&(side===flip||dy>0)
  for(const side of [-1,1])if(!front(side))arm(side)
  const fracture=smooth((dying-.29)/.19)
  tile(view,x,-73+y+fracture*14,130-36*fracture,(124-31*fracture)*squash,tilt,flip)
  if(fracture>0)tile(14,x,-92+y+fracture*11,126,112*squash,tilt,flip,fracture)
  for(const side of [-1,1])if(front(side))arm(side)
  glow(c,x+dx*24,-45+y,42,light*.85)
  if(boss.flash>0&&s.hp)glow(c,x,-72+y,60,.42*boss.flash/6)
 }
 if(fade)tile(15,0,-37,153,141,0,flip)
 if(dying>.5&&dying<.96){
  const u=(dying-.5)/.46
  c.globalAlpha=1-u*u
  for(let i=0;i<24;i++)chip(c,Math.sin(i*9)*(45+u*57),-6-(9+i%6*5)*Math.sin(Math.PI*u),4-u*2,i)
 }
 c.restore()
}
const colors=['#321d1b','#74513c','#bc8251','#f5bf72']
function chip(c,x,y,q,i){
 c.fillStyle=colors[i%3];c.fillRect(x-q,y-q,q*2,q*1.6)
 c.fillStyle=colors[i%3+1];c.fillRect(x-q,y-q,q*1.3,q*.55)
}
// Floor cues have the actual collision extents, independent of body tilt.
export function keeperGround(c,boss){
 const {keeper:m,s,age}=boss
 c.save()
 for(const p of m.trail){
  const u=p.age/dustLife
  c.globalAlpha=.68*(1-u)**1.4
  circle(c,p.x+p.sign*u*11,p.y-u*14,5+11*u,4+9*u,'#c49968')
  circle(c,p.x-p.sign*u*6,p.y-u*22,3+8*u,3+7*u,'#efc995')
  chip(c,p.x+p.sign*u*21,p.y-14*Math.sin(Math.PI*u),2,p.age%2)
 }
 c.globalAlpha=1
 const a=ATTACKS[s.attack]
 const elapsed=s.state==='active'?0:s.state==='recover'?(boss.recovery??a.recover)-s.ticks+1:-1
 const prep=s.state==='windup'
 if(a&&(prep||elapsed>=0&&elapsed<18)&&s.attack!=='charge'){
  const power=prep?1-s.ticks/a.windup:1-elapsed/18
  const arc=a.halfAngle??Math.PI
  const count=s.attack==='roots'?15:s.attack==='sweep'?27:48
  for(const q of s.attack==='roots'?s.targets:[s]){
   c.globalAlpha=prep?.48+.52*power:power
   // Stones follow the surface until contact. Debris leaves the contour only
   // after release, and the short cracks follow the collision sector.
   if(!prep||power>.62){
    const t=prep?smooth((power-.62)/.38):1
    for(let i=0;i<7;i++){
     const theta=s.aim+arc*(i-3)/3.5
     const d=a.radius*(.55+(i%3)*.06)
     const edge=a.radius*.93
     c.strokeStyle='#321c1b';c.lineWidth=4
     c.beginPath();c.moveTo(q.x+Math.cos(theta)*edge,q.y+Math.sin(theta)*edge)
     for(let j=1;j<=4;j++){
      const r=edge-(edge-d)*j/4*t
      const k=theta+.038*(j%2?1:-1)*t
      c.lineTo(q.x+Math.cos(k)*r,q.y+Math.sin(k)*r)
     }
     c.stroke()
     c.strokeStyle=prep?'#ff9b45':'#ffe796';c.lineWidth=1.6;c.stroke()
    }
   }
   for(let i=0;i<count;i++){
    const angle=s.aim-arc+2*arc*i/(count-1),dist=a.radius-(i%3)*1.5
    const x=q.x+Math.cos(angle)*dist,y=q.y+Math.sin(angle)*dist
    const h=prep?power*power*(3+3*Math.sin(age*.75+i*5)):Math.sin(Math.PI*elapsed/18)*(8+4*(i%4))
    chip(c,x,y-h,2.4+(i%3)*.65,i)
    if(prep&&i%2===0){c.fillStyle="#ffbd64";c.fillRect(x-2,y-h-3,4,2)}
    if(i%2===0){
     const u=.4+.45*Math.abs(Math.sin(i*12.7))
     chip(c,q.x+Math.cos(angle)*dist*u,q.y+Math.sin(angle)*dist*u-h*.75,1.8,i+1)
    }
   }
   if(a.halfAngle)for(const sign of [-1,1])for(let i=4;i<15;i++){
    const angle=s.aim+sign*arc,d=a.radius*i/15
    chip(c,q.x+Math.cos(angle)*d,q.y+Math.sin(angle)*d,2,i)
   }
   if(!prep){
    c.globalAlpha=.55*power
    c.lineWidth=3;c.strokeStyle='#ffbb5c'
    c.beginPath();c.arc(q.x,q.y,a.radius*(1-.59*power**3),s.aim-arc,s.aim+arc);c.stroke()
   }
  }
 }
 c.restore()
}
