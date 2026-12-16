// DUNGEON-003 · pure fixed-step boss controller. Integration adapter owns collisions and rendering.
export const TICK_HZ=60;
export const ATTACKS=Object.freeze({
  slam:{windup:66,active:1,recover:65,radius:128,damage:2},
  sweep:{windup:48,active:1,recover:48,radius:156,halfAngle:Math.PI/3,damage:1},
  roots:{windup:84,active:1,recover:54,radius:48,damage:1},
  charge:{windup:60,active:24,recover:78,radius:42,speed:8,damage:2},
});
const patterns=[['sweep','slam','roots','charge'],['slam','roots','charge','sweep','roots']];
const dirs=['e','se','s','sw','w','nw','n','ne'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const direction=a=>dirs[(Math.round(a/(Math.PI/4))+8)%8];
export function newGuardian(x=480,y=270,maxHp=60){
  if(!Number.isFinite(maxHp)||maxHp<=0)throw new RangeError('maxHp');
  return {x,y,hp:maxHp,maxHp,phase:1,state:'idle',ticks:36,attack:null,sequence:0,aim:Math.PI/2,targets:[],hit:false,defeated:false,rewardClaimed:false};
}
export function hurtGuardian(s,amount){
  if(!Number.isFinite(amount)||amount<=0||s.state==='dying'||s.state==='dead')return false;
  s.hp=Math.max(0,s.hp-amount);
  if(s.hp===0){s.state='dying';s.ticks=90;s.attack=null;s.targets=[];s.hit=false;}
  return true;
}
export function claimGuardianReward(s){if(!s.defeated||s.rewardClaimed)return false;s.rewardClaimed=true;return true;}
// Returns explicit events; the caller applies existing invulnerability/health rules once.
export function tickGuardian(s,p,bounds={left:64,right:896,top:64,bottom:476}){
  const events=[];
  if(s.state==='dead')return events;
  if(s.state==='dying'){
    if(--s.ticks<=0){s.state='dead';s.defeated=true;events.push({type:'defeated'});}
    return events;
  }
  if(s.state==='idle'&&s.phase===1&&s.hp<=s.maxHp*.5){s.phase=2;s.sequence=0;s.state='phaseShift';s.ticks=48;events.push({type:'phaseShift'});return events;}
  if(s.state==='idle'||s.state==='phaseShift'){
    if(--s.ticks>0)return events;
    if(s.state==='phaseShift'){s.state='idle';s.ticks=15;return events;}
    const pattern=patterns[s.phase-1];s.attack=pattern[s.sequence++%pattern.length];
    s.aim=angle(s,p);s.hit=false;s.targets=[];
    if(s.attack==='roots'){
      const offsets=[[0,0],[-60,35],[60,-35]];
      s.targets=offsets.map(([dx,dy])=>({x:clamp(p.x+dx,bounds.left,bounds.right),y:clamp(p.y+dy,bounds.top,bounds.bottom)}));
    }
    s.state='windup';s.ticks=ATTACKS[s.attack].windup;
    events.push({type:'telegraph',attack:s.attack,aim:s.aim,targets:s.targets.map(t=>({...t})),duration:s.ticks});return events;
  }
  const a=ATTACKS[s.attack];
  if(s.state==='windup'){
    if(--s.ticks<=0){s.state='active';s.ticks=a.active;events.push({type:'attack',attack:s.attack});}
    return events;
  }
  if(s.state==='active'){
    if(s.attack==='charge'){
      const prev={x:s.x,y:s.y};s.x=clamp(s.x+Math.cos(s.aim)*a.speed,bounds.left,bounds.right);s.y=clamp(s.y+Math.sin(s.aim)*a.speed,bounds.top,bounds.bottom);
      if(!s.hit){const dx=s.x-prev.x,dy=s.y-prev.y,l=dx*dx+dy*dy;const t=l?clamp(((p.x-prev.x)*dx+(p.y-prev.y)*dy)/l,0,1):0;if(dist(p,{x:prev.x+t*dx,y:prev.y+t*dy})<=a.radius){s.hit=true;events.push({type:'damage',halfHearts:a.damage,attack:s.attack});}}
    }else if(!s.hit){
      const hit=s.attack==='roots'?s.targets.some(t=>dist(t,p)<=a.radius):dist(s,p)<=a.radius&&(s.attack!=='sweep'||Math.abs(delta(angle(s,p),s.aim))<=a.halfAngle);
      if(hit){s.hit=true;events.push({type:'damage',halfHearts:a.damage,attack:s.attack});}
    }
    if(--s.ticks<=0){s.state='recover';s.ticks=a.recover;}
    return events;
  }
  if(s.state==='recover'&&--s.ticks<=0){s.state='idle';s.ticks=18;s.attack=null;s.targets=[];}
  return events;
}
export function guardianFrame(s){
 const pose=s.state==='dead'?'fallen':s.state==='dying'?(s.ticks>60?'idle':s.ticks>30?'slam':'fallen'):s.state==='windup'||s.state==='phaseShift'?'windup':s.state==='active'&&s.attack!=='charge'?'slam':'idle';
 return `${pose}-${direction(s.aim)}`;
}
