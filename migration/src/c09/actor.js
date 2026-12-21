// The public API takes a canvas context, ground anchor and normalized pose.
export const clips={idle:[48,20],walk:[24,30],run:[18,36],strike:[24,32],throw:[30,30],pick:[30,30],take:[36,30],drink:[42,30],fly:[36,24],shift:[48,30]}
export const defaultLook={id:0,coat:0,metal:0,helmet:0,dye:0,expression:0,weapon:'none',shield:false,scarf:true}
export const rigs=[
 // height to chin, coat width, shoulder, fist, boot gap, limb scale, skull offset
 [208,1,58,87,46,1,0],[198,.86,49,76,38,.88,0],
 [205,.94,54,76,43,.94,0],[198,.81,47,70,40,.88,0],
 [204,.84,48,74,40,.86,0],[193,.78,45,73,37,.83,0],
 [220,1.22,71,97,51,1.15,0],[204,.96,53,75,42,.94,0],
 [190,.8,45,69,39,.86,0],[190,.8,44,68,37,.85,0]]
const pi=Math.PI,sin=Math.sin,cos=Math.cos
function key(t,points){
 for(let j=1;j<points.length;j++){
  const [a,x]=points[j-1],[b,y]=points[j]
  if(t<=b)return x+(y-x)*(.5-.5*cos(pi*(t-a)/(b-a)))
 }
 return points.at(-1)[1]
}
export function actorKit(images,meta,parts){
 const heads=new Map()
 function portrait(o,d,blink){
  const k=[o.id,d,o.dye,o.expression,blink,o.helmet].join(',')
  if(heads.has(k))return heads.get(k)
  const canvas=document.createElement('canvas');canvas.width=280;canvas.height=212
  const g=canvas.getContext('2d'),prefix=o.id+'_'+d+'_'
  g.translate(150,198)
  for(const [j,l] of ['skin','hair','face'].entries()){
   const rect=meta[prefix+l];if(!rect)continue
   const [u,v,w,h,x,y]=rect
   if(l==='face'&&(blink||o.expression)){
    let [a,b,r,s]=meta[prefix+'eyes']
    g.strokeStyle=(o.id>>1)===1?'#e7f529':'#2f1811';g.lineCap='round'
    for(const i of d===2?[.56]:[.25,.78]){
     const cx=a+r*i,cy=b+s*.64
     const base=["#ffbb78","#ccbe9a","#ffba74","#bca942","#beb341"][o.id>>1]
     if(!blink){g.fillStyle=base;g.beginPath();g.ellipse(cx,cy-2,d===2?6:7,11,0,0,pi*2);g.fill()}
     g.beginPath()
     if(blink||o.expression===2){g.lineWidth=5;g.moveTo(cx-6,cy);g.quadraticCurveTo(cx,cy+(blink?2:-10),cx+6,cy)}
     else{g.lineWidth=8;g.moveTo(cx,cy-8);g.lineTo(cx,cy+4)}
     g.stroke()
    }
    continue
   }
   if(l==='hair'&&o.dye)g.filter=['none','sepia(.7) saturate(2.4) brightness(1.38)','grayscale(.95) brightness(1.65)','hue-rotate(245deg) saturate(1.5)'][o.dye]
   g.drawImage(images[l],u,v-1900*j,w,h,x,y,w,h);g.filter='none'
  }
  if(heads.size>=32)heads.delete(heads.keys().next().value)
  heads.set(k,canvas);return canvas
 }
 function paint(c,look,action,dir,frame,x=0,y=0,size=340,live=null){
  const len=clips[action][0],t=((frame%len+len)%len)/len
  const shift=action==='shift',changed=shift&&t>=.25&&t<.75
  const o=changed?{...look,id:(look.id+2)%10}:look
  const [height,width,shoulder,palm,gap,bulk]=rigs[o.id],race=o.id>>1
  const d=dir>4?8-dir:dir,flip=dir>4?-1:1,dx=sin(d*pi/4),dy=cos(d*pi/4),rear=d>2
  const flight=action==='fly'||!!live?.air,running=action==='run',moving=action==='walk'||running||!!live?.walk
  const melee=action==='strike'||action==='pick',toss=action==='throw',loot=action==='take',drink=action==='drink'
  const beat=2*pi*(live?.stride??t),swing=moving?sin(beat):0,lift=moving?Math.abs(swing):0,breathe=sin(beat)
  const reach=melee||toss?key(t,[[0,0],[.28,-.48],[.48,1],[.6,.89],[.9,0]]):0
  const bend=loot?key(t,[[0,0],[.15,.18],[.4,1],[.5,1],[.73,0],[1,0]]):0
  const sip=drink?key(t,[[0,0],[.3,1],[.65,1],[.94,0]]):0
  const float=live?.air?0:flight?49+8*breathe:0,impact=Math.max(reach,0)
  const sink=bend*48+impact*13+(moving?-lift*(running?11:6):breathe*2)
  const hips=sink*.74,lean=dx*(bend*25+reach*24+(running?16:0))+swing*3
  const neck=-height+sink,torso=neck+7
  const item=live&&(toss||loot)?'none':action==='pick'?'pick':toss?'axe':melee&&o.weapon==='none'?'sword':loot||drink?'potion':o.weapon
  function stamp(name,x,y,r=0,w=1,h=1){
   const [u,v,a,b,l,m]=parts[name]
   c.save();c.translate(x,y);c.rotate(r);c.scale(w,h);c.drawImage(images.kit,u,v,a,b,l,m,a,b);c.restore()
  }
  function link(name,x,y,X,Y,w){
   const a=Math.atan2(x-X,Y-y)
   stamp(name,x,y,a,w,Math.hypot(X-x,Y-y)/63)
   return a
  }
  c.save();c.translate(x,y);c.scale(flip*size/340,size/340);c.translate(0,-float)
  const contacts=[],hands=[]
  function leg(side){
   const walkAngle=(live?.gait??dir)*pi/4,dx=live?.gait==null?sin(d*pi/4):flip*sin(walkAngle),dy=live?.gait==null?cos(d*pi/4):cos(walkAngle)
   const step=-side*swing,progress=moving?side*cos(beat):0
   const stride=(running?62:42)*bulk
   const sideGap=gap*(1-.82*dx*dx)
   const z=flight?(side===1?17:29)+3*breathe:Math.max(0,step)*(running?34:23)
   let fx=side*sideGap+dx*(progress*stride-(flight?18:0)+side*(moving?0:14)+side*impact*20)
   let fy=-z+dy*progress*stride*.34-side*dx*5
   let hx=side*gap*.62*(1-.82*dx)+lean*.28,hy=-110+hips
   let angle=flight?.37:dx*(step>0?.36*step:0)+dx*bend*.16
   let kx=fx+sin(angle)*48*bulk,ky=fy-cos(angle)*48*bulk
   const knee=dx*(Math.max(0,step)*18+bend*24+(flight?16:0))
   link('thigh',hx,hy,(hx+kx)/2+knee,(hy+ky)/2-3,bulk*1.04)
   link('thigh',(hx+kx)/2+knee,(hy+ky)/2-5,kx,ky+7,bulk)
   stamp('boot'+o.metal+(dy<-.95?2:Math.abs(dx)>.5?1:0),fx,fy,angle,(Math.abs(dx)>.5?Math.sign(dx):side)*bulk,bulk)
   contacts.push([flip*fx,fy-float])
  }
  leg(1);leg(-1)
  stamp('hips',lean*.28,-117+hips,0,width*(1-.28*dx),.94)
  function arm(side){
   const main=side===-1,a=side*shoulder*(1-.8*dx*dx)+lean,ay=torso+19-side*dx*5
   const travel=side*(moving?-cos(beat):0)
   let u=lean+side*palm*(1-.82*dx*dx)+dx*(travel*(running?66:43)+11)
   let v=torso+100*bulk+1-side*dx*6+dy*travel*14-Math.abs(travel)*(running?32:16)+side*breathe*1.7
   let tilt=-side*.12
   if(moving){u+=side*11*travel*dy;v+=dy*travel*17}
   if(flight){u+=side*(20-dx*17)-dx*28;v-=17+side*breathe*5}
   if(main){
    if(melee||toss){
     const wind=key(t,[[0,0],[.29,1],[.48,0],[1,0]])
     u+=(dx*101+46*(1-dx))*reach;v-=wind*117+impact*(56-40*dy)
     tilt+=wind*1.65-impact*1.08
    }
    if(loot){u+=bend*(41+dx*32);v+=bend*22
     if(t>=.48){let hold=key(t,[[.48,0],[.72,1],[1,.86]]);v-=hold*74;u+=hold*22}}
    if(drink){u+=(lean+dx*45-43-u)*sip;v+=(neck+31-v)*sip}
   }else if(o.shield){u+=dx*33;v-=34}
   else if(melee||toss){u-=dx*reach*48;v-=impact*21}
   if(main&&toss&&live?.grip){
    const blend=Math.max(0,1-Math.abs(t-.5)*5)
    u+=(flip*live.grip[0]-u)*blend;v+=(live.grip[1]-v)*blend
   }
   const r=link('arm'+race,a,ay,u,v,bulk*.94)
   const coat=o.coat===0&&race===1?3:o.coat
   stamp('sleeve'+(live?.pads?2:coat===3?2:coat),a,ay,r,side*bulk,bulk*.92)
   hands.push([flip*u,v-float])
   if(main&&item!=='none'&&(!loot||t>=.48)&&(!toss||t<.47||t>.94)){
    let angle=dx>.45?.58:-.62
    if(melee||toss)angle+=key(t,[[0,0],[.29,-1.59],[.5,1.12+dy*.56],[.63,1.22],[.95,0]])*(dx>.45?1:-1)
    if(drink||loot)angle=drink?sip*1.04:0
    stamp(item,u,v,angle,.95,.95)
   }
   if(main&&toss&&live?.held)live.held(c,u,v,dx,dy,t)
   stamp('hand'+(live?.arms??o.metal)+(main&&toss&&t>=.47&&t<.88?1:0),u,v,r+tilt,-side*bulk,bulk*.85)
   if(!main&&o.shield)stamp('shield',u+dx*17,v-3,.12,.97-dx*.36,1)
  }
  if(dx>.5||rear)arm(1)
  if(d===4&&!melee&&!toss)arm(-1)
  if(o.scarf&&(dx>.4||moving||flight))stamp('tail',lean,neck+10,-.1+breathe*.08,dx>.4?1:.8,1)
  const coat=o.coat===0&&race===1?3:o.coat
  if(!o.scarf)stamp('arm'+race,lean,neck-20,0,.91,.58)
  stamp('coat'+coat+d,lean*.71,torso,lean*.004,width*(1-.21*dx*dx),(height-103-sink*.26)/104)
  live?.belt?.(c,lean*.71,torso+75,d)
  if(o.scarf)stamp('tie'+d,lean,neck+1,lean*.002,width,.98)
  if(dx<.5&&!rear)arm(1)
  if(d!==4||melee||toss)arm(-1)
  c.save();c.translate(lean+dx*(bend*18+5),neck+3+bend*12-sip*6);c.rotate(dx*(bend*.34+impact*.13-sip*.21)+swing*.024)
  const head=portrait(o,d,action==='idle'&&frame>=34&&frame<=35)
  c.drawImage(head,-150,-198)
  live?.face?.(c,d)
  if(o.helmet)stamp('helm'+d,0,-8,0,1.04,1)
  c.restore()
  if(!live&&toss&&t>=.47&&t<.94){
   const f=(t-.47)/.47
   const X=hands[1][0]*flip
   c.save();c.globalAlpha=Math.min(1,(1-f)*5)
   stamp('axe',X+dx*(260*f+48*f*f),hands[1][1]+dy*f*226-sin(pi*f)*88,(dx>.45?1:-1)*(2.1+dy*.56+f*10),.94-.3*f,.94-.3*f);c.restore()
  }
  if(!live&&loot&&t<.48)stamp('potion',-palm*(1-.82*dx*dx)+41+dx*86,-7,0,.92,.92)
  if(shift){
   let strength=sin(beat)**8
   for(let j=0;j<14;j++){let a=j*2.4+beat*2,r=4+strength*6
    c.fillStyle='rgba(255,230,121,'+strength+')';c.beginPath()
    c.arc(cos(a)*127,-160+sin(a)*165,r,0,pi*2);c.fill()}
  }
  c.restore()
  return {contacts,hands,altitude:float}
 }
 return {paint,clear:()=>heads.clear(),count:()=>heads.size}
}
