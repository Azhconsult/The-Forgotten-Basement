import {sample,track} from './spore-motion.js'

const stamp=(c,img,sx,sy,w,h,x,y,scale,angle=0,flip=1)=>{
 c.save();c.translate(x,y);c.rotate(angle);c.scale(flip*scale,scale)
 c.drawImage(img,sx,sy,w,h,-w/2,-h/2,w,h);c.restore()
}
function shadow(c,x,y,w,h,alpha){
 c.fillStyle='rgba(20,9,24,'+alpha+')'
 c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
function joint(c,atlas,x,y,u,v,size){
 const len=Math.hypot(u-x,v-y)
 c.save();c.translate((x+u)/2,(y+v)/2);c.rotate(Math.atan2(v-y,u-x))
 c.drawImage(atlas,480,192,64,32,-len/2-9,-size/2,len+18,size)
 c.restore()
}

export function paintSpore(c,atlas,boss,motion){
 const s=boss.s,legs=motion.legs,dir=motion.row
 const [action,time]=track(s,boss.recovery)
 const [,lean,sink,roll,reach,lift,second,raise,spread,open,brace]=sample(action,time)
 const dx=Math.cos(motion.angle),dy=Math.sin(motion.angle)
 const gait=legs.blend,step=Math.sin(legs.pace),breath=Math.sin(boss.age*.081)
 const sway=step*2.7*gait,heave=breath*1.65*(1-gait)-Math.abs(step)*3.4*gait
 const x=(lean+brace*5)*dx+sway,y=sink+heave+lean*dy*.32
 const row=[2,1,0,1,2,3,4,3][dir],flip=[0,1,7].includes(dir)?-1:1
 const rootY=y*.46
 const rotation=dx*.23*brace+roll*flip+gait*step*.029
 c.save();c.translate(s.x,s.y)
 shadow(c,0,0,54,10,.29)
 if(boss.variant.tint)c.filter='hue-rotate('+boss.variant.tint+'deg) saturate(1.25)'
 for(const f of legs.feet){
  const u=f.x-s.x,v=f.y-s.y
  shadow(c,u,v,13,3,.32-f.z*.02)
  joint(c,atlas,x+f.side*13,-23+rootY*.7,u,v-8-f.z,13)
  stamp(c,atlas,320,192,40,22,u,v-9.5-f.z,.88,-f.side*f.z*.022,-f.side)
 }
 function hand(side,layer){
  const main=side===-flip
  const fw=main?reach:second,up=main?lift:raise
  const extent=main||action==='slam'?open:0
  const travel=step*side*gait
  const profile=Math.abs(dx)
  const arc=(main?profile*10:0)+(main&&action==='sweep'?Math.abs(dy)*(Math.max(0,up)*.57-Math.max(0,fw)*.46):0)
  const u=x+side*(42+arc-18*profile+spread*(1-profile*.55))+dx*(fw+8+travel*10+(main?Math.max(0,up)*.54:0)-(action==='slam'&&!main?extent*19:0))+side*brace*7
  const v=Math.min(-18-extent*11,-28+rootY*.64+dy*(fw*.29+travel*4)-up+side*dx*5-2*travel+breath*1.2)
  const sign=-side
  const ax=x+side*(23-profile*6),ay=-32+rootY
  if(layer===0){joint(c,atlas,ax,ay,u,v,21+extent*6);return}
  const size=.455+extent*.325
  const tilt=sign*(-.91+extent*(.48-.65*dy)+.16*travel)+side*up*.008
  stamp(c,atlas,384,192,96,64,u+dx*extent*7,v,size,tilt,sign)
 }
 const front=side=>dy>-.46||Math.abs(dx)>.5&&side===flip
 for(const side of [-1,1]){hand(side,0);if(!front(side))hand(side,1)}
 c.save();c.translate(x,rootY-18);c.rotate(rotation)
 c.scale(flip*166/192,166/192*(1-sink*.005))
 c.drawImage(atlas,192*row,0,192,180,-96,-168,192,180)
 c.restore()
 for(const side of [-1,1])if(front(side))hand(side,1)
 c.restore()
}

export function paintBud(c,atlas,w,b,tint){
 const k=Math.max(0,Math.min(1,1-(w.rising||0)/.55)),size=Math.round(18+30*k)
 c.save();c.translate(w.x,w.y)
 shadow(c,0,0,14,5,.34)
 if(k<.7){
  stamp(c,atlas,608,192,64,64,0,-16*k,size/64)
  if(tint)c.filter='hue-rotate('+tint+'deg) saturate(1.25)'
  stamp(c,atlas,544,192,64,64,0,-16*k,size/64)
  c.restore();return
 }
 const rise=Math.min(1,(k-.7)/.3)
 if(rise<1){
  c.save();c.globalAlpha=1-rise;stamp(c,atlas,608,192,64,64,0,-16*k,size/64);c.restore()
 }
 const a=b.angle,dx=Math.cos(a),dy=Math.sin(a)
 const g=b.legs,step=Math.sin(g.pace),rock=step*g.blend
 const lift=-Math.abs(rock)*3+(1-rise)*13
 const scale=size/64,flip=dx>.15?1:-1
 c.save();c.globalAlpha=Math.min(1,rise*2)
 for(const f of g.feet){
  const x=f.x-w.x,y=f.y-w.y-f.z
  const side=f.side
  stamp(c,atlas,128+12,241,16,15,x*rise,y-4.4,scale*1.12*rise,.17*side*rock,-side)
  stamp(c,atlas,128+5,226,14,15,side*(6+rise*6)+dx*rock*side*2,lift-12-side*rock*2,scale*rise,rock*.32,-side)
 }
 // Shift only the facial features in profile. The back has no eyes.
 const back=dy<-.45,offset=dx*2
 stamp(c,atlas,back?192:Math.abs(dx)>.88?256:64,192,64,64,offset,lift-19,scale*(.52+.48*rise),rock*.04,flip)
 c.restore();c.save()
 if(tint)c.filter='hue-rotate('+tint+'deg) saturate(1.25)'
 stamp(c,atlas,0,192,64,64,offset+rock,lift-18+Math.sin(g.pace-.6)*g.blend,scale*(.68+.32*rise),.1*rock,flip)
 c.restore();c.restore()
}

// Buds and cracks are anchored to the once-sampled damage sites, including
// the central eruption that produces no runner in the ordinary two-bud cast.
export function sporeRoots(c,atlas,boss,duration){
 const {s,age}=boss
 if(s.attack!=='roots'||!s.hp||!['active','windup'].includes(s.state))return
 const u=s.state==='active'?1:1-s.ticks/duration
 const power=.3+.7*u,blink=1+.1*Math.sin(age*.5)
 c.save()
 for(const [j,q] of s.targets.entries()){
  c.save();c.translate(q.x,q.y)
  shadow(c,0,0,38+power*7,19+power*7,.38)
  for(let i=0;i<7;i++){
   const a=i*2.39+j*.88
   const x=Math.cos(a),y=Math.sin(a),r=(31+(i*5)%14)*(.82+.18*u)
   c.beginPath();c.moveTo(6*x,6*y)
   c.lineTo(19*x-5*y,19*y+5*x);c.lineTo(26*x+2*y,26*y-2*x);c.lineTo(r*x,r*y)
   c.strokeStyle='#32151b';c.lineWidth=5;c.stroke()
   c.strokeStyle=u>.7?'#fff39a':'#ff9b37';c.lineWidth=1.6*blink+power;c.stroke()
   const z=((age+i*9)%28)/28
   c.fillStyle=i%2?'#ff8b38':'#ffe284'
   c.beginPath();c.arc(x*r+z*4,y*r-z*power*36,1.4+(1-z)*2,0,Math.PI*2);c.fill()
  }
  if(atlas){
   const f=(.28+.57*u*u)*blink
   for(const side of [-1,1]){
    c.save();c.translate(side*(24+5*j),7+side*5);c.rotate(side*.27)
    stamp(c,atlas,608,192,64,64,0,-12*f,f)
    stamp(c,atlas,544,192,64,64,0,-12*f,f)
    c.restore()
   }
  }
  c.restore()
 }
 c.restore()
}
