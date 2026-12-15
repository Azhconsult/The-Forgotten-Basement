// R-008. Damage units here and in Encounters are D0. No chained callbacks.
const Conditions=(()=>{
 function apply(w,a,room){
  if(!w.hp)return
  const elements=a.spec.statusElements??a.spec.elements,t=room.time
  const s=w.magic??={burn:-1,chill:-1,fireReady:0,coldReady:0,rxReady:0,ticks:0,reactions:0}
  let applied=false
  if(elements.includes('fire')&&s.fireReady<=t+1e-8){
   if(s.burn<=t+1e-8)s.next=t+1
   s.burn=t+3;s.fireReady=t+.5;applied=true
  }
  if(elements.includes('cold')&&s.coldReady<=t+1e-8){
   s.chill=t+2;s.coldReady=t+.5;applied=true
  }
  if(applied&&!a.secondary&&s.chill>t&&s.burn>t&&s.rxReady<=t+1e-8){
   s.chill=-1;s.rxReady=t+2;s.reactions++
   room.damage(w,.35)
  }
  sync(w,t)
 }
 function sync(w,t){
  const s=w.magic
  w.chilled=s.chill>t+1e-8
  w.burning=s.burn>t+1e-8
 }
 function step(w,room){
  const s=w.magic
  if(!s||!w.hp)return
  while(w.hp&&s.next<=room.time+1e-8&&s.next<=s.burn+1e-8){
   room.damage(w,.1);s.ticks++;s.next++
  }
  sync(w,room.time)
 }
 function draw(c,w,time){
  if(!w.magic)return
  c.save()
  const x=w.x,y=w.y-4
  if(w.chilled){c.strokeStyle='#7edff5';c.lineWidth=2;c.beginPath();c.ellipse(x,y,21,7,0,0,2*Math.PI);c.stroke()}
  if(w.burning)for(let i=0;i<5;i++){
   const k=(time*2+i*.43)%1
   c.fillStyle=k<.5?'#ff8b38':'#ffce68';c.fillRect(Math.floor(x-13+i*6),Math.floor(y-10-k*17),3,5)
  }
  const age=time-w.magic.rxReady+2
  if(age<.4){c.fillStyle='#ffecb3';c.font='bold 13px system-ui';c.textAlign='center';c.fillText('Раскол',x,y-65-age*45)}
  c.restore()
 }
 return {apply,step,draw}
})()
