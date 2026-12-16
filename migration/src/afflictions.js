// These effects consume primary projectile contacts only. Damage has no recursive FX callbacks.
export function inflict(w,room,elements){
 const m=w.magic,t=room.time
 if(elements.includes('poison')){
  if(!(m.venomUntil>t))m.venomTick=t+.75
  m.venomUntil=t+2.25
 }
 if(elements.includes('shadow')&&w.hp<=(w.maxHP??w.spec.hp)*.3)room.damage(w,.3)
 if(elements.includes('light')&&w.type!=='keeper')room.damage(w,.2)
 if(elements.includes('storm')&&!(m.arcReady>t)){
  let other,range=145
  for(const a of room.actors){
   if(a===w||a.hp<=0)continue
   const gap=Math.hypot(w.x-a.x,w.y-a.y)
   if(gap<range){range=gap;other=a}
  }
  if(other){
   m.arcReady=t+.7;m.arcX=other.x;m.arcY=other.y
   room.damage(other,.4)
  }
 }
}
export function tickVenom(w,room){
 const m=w.magic
 if(m.venomTick<=room.time+1e-8&&m.venomTick<=m.venomUntil+1e-8){
  m.venomTick+=.75
  room.damage(w,.15)
 }
}
export function drawAilment(c,w,t){
 const m=w.magic
 if(m.venomUntil>t){
  c.fillStyle='#bcf357'
  for(let i=0;i<3;i++)c.fillRect(w.x+Math.round(15*Math.sin(2*i+t*3)),w.y-15-(i*11+Math.floor(t*28))%29,4,4)
 }
 if(m.arcReady>t+.54){
  c.strokeStyle='#e7c7ff';c.lineWidth=3;c.beginPath();c.moveTo(w.x,w.y-21)
  c.lineTo((w.x+m.arcX)/2+7,(w.y+m.arcY)/2-28)
  c.lineTo(m.arcX,m.arcY-21);c.stroke()
 }
}
