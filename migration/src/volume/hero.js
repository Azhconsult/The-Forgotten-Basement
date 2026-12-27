import {rig,sides,hinge,foot,tau} from './mesh.js'
const skins=[0xf1ad78,0xb6c4a4,0xffcb97,0x88af50,0x97be62,0x985938,0x499492,0xb04b61,0xb06d42,0x6292ad,0x70ebf6]
const cloth=[0x883647,0x376052,0x415caa,0x277780,0x673377,0x4c8235,0xe9c281,0x395384]
const gems=[0xffb13c,0x97dc7a,0x63dfff,0x97f6ff,0xd78aff,0xaff453,0xffed91,0xffc64a]
const leather=0x603322,gold=0xf5b64e,iron=0x536076,dark=0x271e30,ivory=0xffe6b0
export function hero(batch,s,look,state,factor=1,work=null){
 const {p,attack,slots={},time}=s
 const id=look.fit==='troll'?12:look.model||0,race=id>>1,style=look.style||0
 const skin=skins[race],tone=cloth[style],gem=gems[style],wear=look.wear||{}
 const broad=[3,5,6,9].includes(race),slim=id%2===1,scale=factor*(race===4?.84:broad?1.12:1)
 const w=(broad?1.21:1)*(slim?.9:1),stride=state.distance/40*tau
 const dir=-(attack?.dir??p.dir)*Math.PI/4
 state.yaw??=dir
 state.yaw+=Math.atan2(Math.sin(dir-state.yaw),Math.cos(dir-state.yaw))*Math.min(1,state.dt*(attack?38:22))
 const hit=attack?.release||.069
 const u=work?work.phase:attack?Math.min(1,attack.age<hit?.5*attack.age/hit:.5+.5*(attack.age-hit)/Math.max(.001,attack.duration-hit)):0
 const air=s.pose?.air||0,drink=s.pose?.drink?Math.sin(s.pose.drink*Math.PI/32):0
 const reach=Math.sin(u*Math.PI),bend=work?Math.max(0,-Math.sin(u*tau))*8:0
 const duck=s.rogue?.dash?7:0
 const bob=state.speed*2.6*Math.abs(Math.sin(stride))+.67*Math.sin(time*3.8)-bend-duck
 const B=rig(batch.write,p.x,air*(31+3*Math.sin(time*5.58)),p.y,state.yaw,scale,s.health?.age<.12?.52:0)
 const {part:a,link:l}=B
 batch.shade(p.x,p.y,25*scale,14*scale)
 const coat=wear.coat==='linen'?0xc29567:tone
 const armor=slots.torso||wear.armor
 const hair=[0x612d1c,0xc86a2f,0xebca83,0x34304b][look.dye||0]
 const H=55+bob
 // Pelvis, skirt, belt, clasp, mantle and cowl.
 a('coat',coat,0,26+bob,-1,13*w,13,10,.08)
 a('tube',leather,0,26+bob,0,12*w,2.4,10)
 a('box',gold,0,26+bob,10,3.8,2.9,1)
 a('box',leather,0,26+bob,11,2,1.3,1)
 if(wear.back)a('coat',tone,0,29+bob,-10,16*w,15,4,.28+.15*Math.sin(stride)*state.speed)
 a('bead',armor?iron:coat,0,35+bob,0,13*w,10,10)
 a('band',tone,0,41+bob,0,16*w,19,14)
 a('crystal',gem,0,39+bob,13,3,4,2)
 // Head and face, with independently fitted racial features.
 const hood=slots.head==='hood'
 a('bead',hood?tone:hair,0,H+2,-2,18*w,18,16)
 a('bead',skin,0,H+1,6,16*w,15,14)
 a('bead',hood?0x462333:hair,0,H+12,1,16*w,7,13,-.19)
 if(!hood){
  for(let j=-2;j<=2;j++){
   const x=j*6*w
   a('bead',hair,x,H+13-Math.abs(j)*1.6,6-Math.abs(j),5,7,11,.42,.18*j,-.35)
   l(j%2?hair:0x874125,[x,H+14,9],[x-5,H+10,17-1.6*Math.abs(j)],4,4,'point')
  }
 }else a('band',gold,0,H+11,1,17*w,9,16)
 if(slots.face)a('bead',dark,0,H-6,9,14*w,7.8,9)
 else a('bead',skin,0,H-2,17,4,3,race===5||race===8?8:4)
 if(slots.head==='crown'||style===7){
  a('band',gold,0,H+10,1,18*w,14,17)
  a('crystal',gem,0,H+10,16,3,5,2)
 }
 if(slots.eyes==='monocle')a('band',gold,7,H+4,21,6,6,6,Math.PI/2)
 if(race===9)a('point',skin,0,H+18,-5,4,11,10,-.45)
 for(const i of sides){
  const x=i*6.6*w
  a('bead',dark,x,H+4,18,3.5,4.6,2.4)
  a('small',race===1||race===10?gem:ivory,x-.55,H+5.6,19.8,1.47)
  l(hair,[x-i*3,H+7,20],[x+i*4,H+9,17],1.45)
  if([2,4,6].includes(race))l(skin,[i*12,H,2],[i*27,H+10,0],5,4,'point')
  if([5,7,8].includes(race)){
   l(ivory,[i*13,H+7,2],[i*23,H+14,0],4)
   l(ivory,[i*23,H+14,0],[i*22,H+25,3],3,3,'point')
   if(race===8)l(ivory,[i*21,H+13,0],[i*15,H+22,0],2,2,'point')
   if(race===7)a('cap',tone,20*i,H-17,-12,14,4,10,.75,0,i*.7)
  }
  if([3,6,9].includes(race))l(ivory,[i*7,H-9,15],[i*9,H,20],2.7,2.5,'point')
  if(slim)a('bead',hair,15*i,H-4,-3,4,15,6,.22)
  const hip=[i*6*w,21+bob,0],ankle=air?[i*7*w,4.5+air*4,1-air*10]:foot(state,'leg'+i,B.root,i*7*w,1,(stride/tau+(i>0?.5:0)),11,7,4.5)
  const knee=hinge(hip,ankle,[i*.29,0,1],11.7)
  l(dark,hip,knee,5.3);l(leather,knee,ankle,5)
  a('bead',slots.feet?iron:leather,ankle[0],ankle[1],ankle[2]+2,5.9,5,8)
  a('band',0xb97439,ankle[0],ankle[1]+3,ankle[2],5.9,6,5.9)
  const shoulder=[i*13*w,37+bob,0]
  const swing=state.speed*Math.sin(stride)*i
  const arm=s.rogue?.pick?Math.sin(Math.PI*Math.min(1,s.rogue.pick.age/.72)):i===1?reach:0
  const hand=[i*(17*w-3*arm),24+bob+arm*(s.rogue?.pick?32:work?19:10)+3*swing,6+10*swing+19*arm]
  if(drink&&i>0){
   hand[0]-=drink*13;hand[1]+=drink*24;hand[2]+=drink*13
   a('jar',0xac2039,hand[0],hand[1]+4,hand[2]+3,5,7,5,-drink*1.6)
  }
  if(air&&race!==7)a('cap',gem,i*24,41,-10,15,3,7,.54,0,i*(.5+.43*Math.sin(time*13)))
  const elbow=hinge(shoulder,hand,[i,-1,-1],12.2)
  l(coat,shoulder,elbow,5.6);l(slots.arms?iron:leather,elbow,hand,4.6)
  a('bead',gold,...shoulder,7.5,6,8);a('cap',armor?iron:coat,shoulder[0],shoulder[1]+2,0,8,7.2,8)
  a('bead',leather,...hand,5.3)
  if(s.rogue?.pick||drink)continue
  if(i<0){
   if(style===7){a('tube',gold,...hand,13,2,14,1.25);a('bead',iron,hand[0],hand[1],hand[2]+3,11,12,4)}
   continue
  }
  const [X,Y,Z]=hand
  if(work||style===7){
   const ang=work?1.1+1.55*Math.sin(u*tau-2):arm*1.5
   const tip=[X,Y+Math.cos(ang)*22,Z+Math.sin(ang)*22]
   l(leather,hand,tip,2.1)
   a('box',iron,...tip,6,5,9,ang)
   if(work?.kind==='mining')l(iron,tip,[X,tip[1]-12*Math.sin(ang),tip[2]+12*Math.cos(ang)],4,3,'point')
  }else if(style===1){
   for(const j of sides){l(0xd99842,hand,[X,Y+j*16,Z-6],2);l(ivory,[X,Y+j*16,Z-6],[X,Y,Z-12],.55)}
  }else if(style===0){
   l(gold,[X-6,Y+4,Z+2],[X+6,Y+4,Z+2],1.6)
   l(0xe4f6fb,[X,Y+4,Z+2],[X,Y+21-arm*12,Z+12+arm*9],3.7,1.8,'point')
  }else{
   l(leather,[X,Y-15,Z-4],[X,Y+23,Z+6],2)
   a('crystal',gem,X,Y+26,Z+6,6,8,6,0,time*2)
   a('band',gold,X,Y+22,Z+6,6,8,6)
  }
 }
}
