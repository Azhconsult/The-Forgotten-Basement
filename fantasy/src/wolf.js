/* EN02 / P01 combat laboratory; visual placeholder, not approved art. */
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
      if(d<=spec.reach-5+1e-6){w.phase='windup';w.age=0;w.attackKind=attacks%2===0?'bite':'paw';}else{
      const n=Math.min(spec.speed*dt,Math.max(0,d-(spec.reach-5)));w.x=clamp(w.x+Math.cos(w.angle)*n,80,880);w.y=clamp(w.y+Math.sin(w.angle)*n,115,475);w.walk+=n/14;w.moving=n>1e-6;}
    }else if(w.phase==='windup'&&w.age+1e-9>=spec.windup){
      attacks++;w.phase='recovery';w.age=0;
      if(d<=spec.reach && Math.abs(angleDiff(a,w.angle))<=spec.halfAngle){bites++;attackHit=true;const result=hit(Math.cos(w.angle),Math.sin(w.angle),spec.damage);if(result!=='immune'&&result!=='ignored')w.contactWait=spec.contactCooldown;}
    }else if(w.phase==='recovery'&&w.age+1e-9>=spec.recovery){w.phase='chase';w.age=0;}
    const cx=hero.x-w.x,cy=hero.y-w.y,dist=Math.hypot(cx,cy);
    if(!attackHit&&w.contactWait<=1e-8&&dist<=spec.contactRadius+1e-6){const ux=dist>1e-6?cx/dist:Math.cos(w.angle),uy=dist>1e-6?cy/dist:Math.sin(w.angle);const result=hit(ux,uy,spec.contactDamage);if(result!=='immune'&&result!=='ignored'){contacts++;w.contactWait=spec.contactCooldown;}}
  }
  function poly(c,pts,color){c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
  // Deliberately separate procedural draft. The approved hero atlases remain unchanged.
  function draw(c){if(!enabled)return;if(WolfArt.draw(c,wolf,spec,showHP))return;const w=wolf,x=Math.round(w.x),y=Math.round(w.y),f=Math.cos(w.angle)<0?-1:1,vertical=Math.abs(Math.sin(w.angle))>.7,front=Math.sin(w.angle)>0;
    c.save();c.translate(x,y);c.fillStyle='rgba(12,10,8,.38)';c.beginPath();c.ellipse(0,0,31,9,0,0,Math.PI*2);c.fill();
    if(w.phase==='windup'){c.save();c.fillStyle='rgba(208,93,61,.19)';c.strokeStyle='#c37b55';c.lineWidth=1.5;c.beginPath();c.moveTo(0,0);c.arc(0,0,spec.reach,w.angle-spec.halfAngle,w.angle+spec.halfAngle);c.closePath();c.fill();c.stroke();c.restore();}
    if(w.phase==='dead'){poly(c,[[-34,-5],[-25,-15],[12,-17],[28,-11],[37,-3],[25,3],[-25,3]],'#292b2c');poly(c,[[-27,-7],[-18,-14],[12,-14],[24,-9],[16,-4],[-18,-3]],'#696b66');c.restore();return;}
    const gait=w.phase==='chase'?Math.sin(w.walk):0, crouch=w.phase==='windup'?3:0;
    c.scale(f,1);c.translate(0,crouch);if(vertical)c.scale(.77,1);
    // Tail, back legs, sculpted torso, foreground legs and muzzle.
    poly(c,[[-22,-24],[-35,-27],[-43,-20],[-36,-16],[-26,-19],[-20,-20]],'#3c4241');
    poly(c,[[-21,-20],[-15,-19],[-18+gait*5,-6],[-23+gait*5,-2],[-29+gait*5,-2],[-26,-7]],'#313735');
    poly(c,[[10,-21],[16,-21],[19-gait*5,-6],[24-gait*5,-2],[17-gait*5,-1],[13,-9]],'#343936');
    poly(c,[[-27,-24],[-21,-34],[-7,-38],[9,-34],[20,-29],[22,-17],[13,-12],[-12,-13],[-24,-18]],'#323938');
    poly(c,[[-24,-25],[-19,-32],[-7,-35],[8,-31],[17,-26],[13,-19],[-11,-18],[-22,-21]],'#666d68');
    poly(c,[[-18,-30],[-8,-34],[5,-31],[10,-28],[-1,-28],[-11,-25]],'#8b8f83');
    poly(c,[[-16,-19],[-10,-19],[-9-gait*6,-9],[-14-gait*6,-3],[-13-gait*6,1],[-21-gait*6,1],[-19,-7]],'#555c57');
    poly(c,[[13,-23],[20,-22],[18+gait*6,-8],[22+gait*6,-3],[21+gait*6,1],[13+gait*6,1],[12,-9]],'#686e65');
    poly(c,[[10,-30],[18,-40],[26,-42],[31,-35],[32,-29],[40,-25],[39,-19],[31,-17],[22,-20],[14,-22]],'#333a39');
    poly(c,[[17,-34],[18,-47],[25,-41],[28,-47],[31,-36],[25,-34]],'#414744');
    poly(c,[[19,-33],[26,-38],[31,-31],[33,-26],[39,-24],[35,-20],[26,-21],[20,-25]],'#858b80');
    poly(c,[[28,-26],[38,-25],[41,-23],[39,-20],[35,-20]],'#b1ac97');
    c.fillStyle='#242824';c.fillRect(38,-24,3,3);c.fillStyle=w.flash>0?'#ffe6c3':'#d7ad62';c.fillRect(28,-31,3,2);
    if(vertical&&front){c.fillStyle='#b9b29d';c.fillRect(23,-24,6,3);}if(w.phase==='recovery'&&w.age<.14){c.fillStyle='#e6d3ac';c.fillRect(34,-19,4,2);}
    c.restore();if(showHP){c.save();c.translate(x,y);c.fillStyle='#201c19';c.fillRect(-21,-56,42,5);c.fillStyle='#ad5b4b';c.fillRect(-20,-55,40*w.hp/spec.hp,3);c.restore();}
  }
  const state=()=>({enabled,showHP,...wolf,attacks,bites,kills,contacts,spec});
  return {enable,reset,targets,damage,step,draw,state,setShowHP:v=>{showHP=!!v;},enabled:()=>enabled};
})();
