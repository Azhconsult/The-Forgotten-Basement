/* EN02 / P01 combat laboratory; review candidate. */
const WolfLab = (() => {
  const spec = Object.freeze({hp:2, speed:89.25, windup:.35, recovery:.8, reach:47, halfAngle:Math.PI/3, damage:1, contactDamage:.5, contactRadius:42, contactCooldown:.85});
  let enabled=false, showHP=false, wolf, attacks=0, bites=0, kills=0, contacts=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  function reset(){wolf={x:730,y:290,hp:spec.hp,phase:'chase',age:0,walk:0,angle:Math.PI,flash:0,count:0,fx:{},contactWait:0,moving:false,attackKind:"bite"};attacks=bites=kills=contacts=0;}
  reset();
  function enable(v){enabled=!!v;reset();}
  function targets(){return enabled&&wolf.hp>0?[wolf]:[];}
  function damage(amount){if(!enabled||wolf.hp<=0||!Number.isFinite(amount)||amount<=0)return;wolf.hp=Math.max(0,wolf.hp-amount);wolf.flash=.15;if(wolf.hp===0){wolf.phase='dead';wolf.age=0;kills++;}}
  function step(dt,hero,hit,dead=false){if(!enabled)return;const w=wolf;w.age+=dt;w.moving=false;w.flash=Math.max(0,w.flash-dt);w.contactWait=Math.max(0,w.contactWait-dt);if(w.hp<=0||dead)return;let attackHit=false;
    const dx=hero.x-w.x,dy=hero.y-w.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
    if(w.phase==='chase'){
      if(d>1e-6)w.angle=a;
      // Four degrees of hysteresis during pursuit only. Telegraph locks the true angle.
      if(w.facing==null||Math.abs(angleDiff(w.angle,(w.facing-2)*Math.PI/4))>Math.PI/8+.07)w.facing=WolfArt.indexFor(w.angle);
      if(d<=spec.reach-5+1e-6){w.phase='windup';w.age=0;w.attackKind=attacks%2===0?'bite':'paw';}else{
      const n=Math.min(spec.speed*dt,Math.max(0,d-(spec.reach-5)));w.x=clamp(w.x+Math.cos(w.angle)*n,80,880);w.y=clamp(w.y+Math.sin(w.angle)*n,115,475);w.walk+=n/14;w.moving=n>1e-6;}
    }else if(w.phase==='windup'&&w.age+1e-9>=spec.windup){
      attacks++;w.phase='recovery';w.age=0;
      if(d<=spec.reach && Math.abs(angleDiff(a,w.angle))<=spec.halfAngle){bites++;attackHit=true;const result=hit(Math.cos(w.angle),Math.sin(w.angle),spec.damage);if(result!=='immune'&&result!=='ignored')w.contactWait=spec.contactCooldown;}
    }else if(w.phase==='recovery'&&w.age+1e-9>=spec.recovery){w.phase='chase';w.age=0;}
    const cx=hero.x-w.x,cy=hero.y-w.y,dist=Math.hypot(cx,cy);
    if(!attackHit&&w.contactWait<=1e-8&&dist<=spec.contactRadius+1e-6){const ux=dist>1e-6?cx/dist:Math.cos(w.angle),uy=dist>1e-6?cy/dist:Math.sin(w.angle);const result=hit(ux,uy,spec.contactDamage);if(result!=='immune'&&result!=='ignored'){contacts++;w.contactWait=spec.contactCooldown;}}
  }
  function draw(c){if(enabled)WolfArt.draw(c,wolf,spec,showHP);}
  const state=()=>({enabled,showHP,...wolf,attacks,bites,kills,contacts,spec});
  return {enable,reset,targets,damage,step,draw,state,setShowHP:v=>{showHP=!!v;},enabled:()=>enabled};
})();
