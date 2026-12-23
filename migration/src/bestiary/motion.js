import {advanceCrawl} from './crawl.js'
// Fixed-step tracks: stride length, vertical travel, roll, ready/contact/settle/fall,
// pose-specific silhouette compensation and horizontal body anchor.
const profiles={
 '010':[34,3,.08,3,4,2,6,{4:1.28}],
 '011':[30,2,.07,3,4,2,6,{4:1.16}],
 '012':[37,2,.05,3,4,2,6],
 '013':[32,3,.1,3,4,2,6,{4:1.12}],
 '020':[32,2,.04,3,4,5,6,{1:1.08,4:1.13,7:.63}],
 '021':[38,2,.035,3,4,5,6,{1:1.15,4:1.24,7:.69}],
 '022':[35,2,.05,3,4,5,6,{4:1.11,7:.71}],
 '030':[35,3,.063,3,4,5,6,{4:1.1}],
 '031':[39,2,.045,3,4,5,6],
 '032':[32,3,.06,3,4,5,6,{3:1.08}],
 '040':[27,3,.054,3,4,1,6,{4:1.13}],
 '041':[30,2,.06,3,4,1,6],
 '042':[35,2,.08,3,4,5,7],
 '050':[26,1,.031,3,4,5,7,{4:1.31}],
 '051':[29,2,.035,3,4,5,7],
 '052':[33,1,.034,3,4,5,6],
 '060':[42,0,.013,3,4,5,6],
 '061':[41,0,.012,3,4,5,6],
 '062':[43,0,.012,3,4,5,6,{4:1.15}],
 '070':[29,1,.03,3,4,5,7,{4:1.22}],
 '071':[34,1,.02,3,4,5,6,{4:1.13}],
 '072':[29,2,.031,3,4,5,7,{4:1.23}],
 '080':[30,1,.035,3,4,5,7],
 '081':[24,1,.03,3,4,5,7,{4:1.17}],
 '082':[27,2,.05,3,4,5,7,{4:1.28}],
 '090':[27,2,.04,3,4,5,6],
 '091':[32,2,.06,3,4,5,6,{4:1.28,5:.87}],
 '092':[34,2,.05,4,5,3,7],
 '094':[24,3,.06,3,2,1,6],
 '100':[39,3,.065,4,5,3,7,{4:1.29,5:1.24}],
 '101':[39,3,.076,4,5,6,7,{5:1.16}],
 '102':[42,2,.057,4,5,6,7,{4:1.31,5:1.47}],
 '110':[32,4,.09,3,5,6,7],
 '111':[39,3,.08,4,5,6,7],
 '112':[36,4,.06,3,4,6,7],
 '120':[34,2,.045,3,4,5,6],
 '121':[38,1,.075,3,4,5,6],
 '122':[36,2,.04,3,4,5,6]
}
const child=[21,2,.06,0,1,0,1]
const clamp=x=>Math.min(1,Math.max(0,x)),tau=2*Math.PI
const ease=x=>x*x*(3-2*x)
export const profile=w=>profiles[w.type.slice(3)]??child
export function advanceMotion(w,clock){
 const m=w.motion??={x:w.x,y:w.y,clock:-1,step:0,intensity:0,turn:w.angle,side:Math.cos(w.angle)<0?-1:1}
 if(m.clock===clock)return
 const dx=w.x-m.x,dy=w.y-m.y,d=Math.hypot(dx,dy)
 const desired=w.phase==='chase'&&d>.08?Math.atan2(dy,dx):w.angle
 const error=Math.atan2(Math.sin(desired-m.turn),Math.cos(desired-m.turn))
 m.turn+=Math.max(-.26,Math.min(.26,error))
 if(Math.abs(Math.cos(m.turn))>.27)m.side=Math.sign(Math.cos(m.turn))
 m.step+=Math.min(6,d)/profile(w)[0]*tau
 m.intensity+=(Math.min(1,d*1.35)-m.intensity)*.32
 m.x=w.x;m.y=w.y;m.clock=clock
 if(w.spec.family===9&&w.hp)advanceCrawl(w,m,d)
}
// One sample per frame, no mutation in draw. Landing happens on the damage tick.
export function sampleMotion(w){
 const s=w.spec,k=s.skill,f=s.family,t=w.age
 const m=w.motion??{step:0,clock:0,side:1,turn:w.angle,intensity:0}
 const [,height,roll,ready,contact,settle,fall,sizes]=profile(w)
 const time=m.clock+w.id*.171,active=w.phase==='active',wind=w.phase==='windup',recover=w.phase==='recovery'
 const u=wind?clamp(t/w.wind):0,v=active?clamp(t/(s.active||1)):0,r=recover?clamp(t/Math.min(.42,s.rest*.65)):0
 const load=ease(u),impact=active?(1-ease(v)):0
 const fly=f===1||f===11,leap=['leap','jump'].includes(k)
 const beat=Math.sin(m.step),weight=m.intensity,plant=beat*weight
 const walking=weight>.16
 let pose=walking?(beat>=0?1:2):0
 if(s.child)pose=Number(beat>0)
 else if(f===6)pose=w.exhausted?5:1+Number(Math.sin(time*5)>0)
 else if(f===2&&Math.sin(m.turn)>.87)pose=7
 else if(f===3&&Math.sin(m.turn)<-.85)pose=7
 else if(f===10&&walking&&Math.abs(beat)<.2)pose=3
 else if(f===7&&walking)pose=beat>.5?2:beat<-.5?0:1
 else if(f===11&&k==='sleep'&&!w.awake)pose=1
 if(wind&&u>.12)pose=ready
 if(active)pose=contact
 if(w.phase==='emerge')pose=5
 if(recover&&r<.82)pose=settle
 if(!w.hp)pose=w.splitting?(k==='brood'?4:k==='scatter'?5:ready):fall
 let lift=height*Math.abs(plant),pitch=roll*plant
 let ax=0,ay=0
 const arc=active&&leap?4*v*(1-v):0
 if(fly){
  const dive=active&&['dive','sleep','orbit','flock','venom'].includes(k)
  lift=(f===1?17:24)+Math.sin(time*(f===1?10:7))*height+load*5
  if(dive)lift-=Math.sin(v*Math.PI)*12
  pitch=.10*Math.sin(m.turn)+.035*Math.sin(time*9)+(dive?.19:0)
 }else if(leap){
  lift+=arc*(f===3?74:k==='leap'?53:61)
  pitch+=arc*(2*v-1)*.49
 }else if(f===7||f===12){
  pitch+=.04*Math.sin(time*6)
 }else if(f===6){
  pitch=.013*Math.sin(time*5)
 }
 if(!fly&&f!==6){
  const shift=impact*(f===10?10:4)-load*(f===10?6:3)
  ax=shift*Math.cos(w.angle);ay=shift*Math.sin(w.angle)
  pitch+=.09*impact-.067*load
 }
 if(f===10&&wind&&u<.52)pose=3
 if(k==='sleep'&&!w.awake)lift=31+Math.sin(time*2)
 if(k==='dig'&&active)lift=0
 const fade=w.hp?1:clamp(1-(t-.22)/.4)
 if(!w.hp){pitch=0;lift=0;ay=w.splitting?0:3*(1-fade);ax=w.splitting?Math.sin(t*74)*2:0}
 const flap=time*tau*(f===1?8.2:4.3)
 const wing=fly&&w.hp&&!(k==='sleep'&&!w.awake)&&(!active||k==='echo'&&v>.2)&&(!wind||u<.62)&&(!recover||r>.4)
 // Most poses look right. Larvae and the neutral rat face left.
 const left=f===9||f===2&&pose===0
 const size=s.size*(sizes?.[pose]??1)
 const side=wind||active?Math.abs(Math.cos(w.angle))>.08?Math.sign(Math.cos(w.angle)):m.side:m.side
 const breath=(!walking&&!active&&!wind&&w.hp)?Math.sin(time*(f===6?5:3.9))*(f===6?1.8:1):0
 return {pose,lift,ax,ay,pitch:pitch*side,side,mirror:left?side>0:side<0,size,fade,flap,wing,breath,arc}
}
