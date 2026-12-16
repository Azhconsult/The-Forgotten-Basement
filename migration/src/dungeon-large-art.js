// DUNGEON-003.06–08: original underground art; one cached ground canvas per shape.
// All props are independently packed, and only the outside perimeter is drawn.
export function paintDungeonLarge(c,prop,floor,space,layout,prison){
 const {width:w,height:h}=space
 const rnd=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const random=rnd((space.seed^0x6d003)>>>0)
 c.fillStyle='#24241b';c.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=256)for(let x=0;x<w;x+=256){
  c.save();c.translate(x,y)
  if((x/256)%2){c.translate(256,0);c.scale(-1,1)}
  if((y/256)%2){c.translate(0,256);c.scale(1,-1)}
  c.drawImage(floor,0,0,256,256);c.restore()
 }
 // Variation is keyed to the room, not to the state of its doors.
 c.fillStyle=['#251d1440','#25302236','#29212038'][space.seed%3];c.fillRect(0,0,w,h)
 const shade=c.createRadialGradient(w/2,h/2,80,w/2,h/2,Math.hypot(w,h)/2)
 shade.addColorStop(0,'#e1cda00b');shade.addColorStop(1,'#080c0fc0');c.fillStyle=shade;c.fillRect(0,0,w,h)
 for(const edge of space.segments){
  const {side,ox,oy,state}=edge,vertical=side===1||side===3,angle=[0,Math.PI/2,Math.PI,-Math.PI/2][side]
  const len=vertical?540:960,center=vertical?285:480
  // Use 80px courses and overlap the sprite silhouettes, no wall through a door gap.
  for(let n=20;n<len;n+=80){
   if(state!=='wall'&&Math.abs(n-center)<60)continue
   const x=ox+(vertical?(side===1?936:24):n),y=oy+(vertical?n:side===0?26:516)
   const lit=(n+layout*80)%320===180
   if(lit){
    const light=c.createRadialGradient(x,y,0,x,y,120);light.addColorStop(0,'#ffb34e49');light.addColorStop(1,'#ff9b2b00');c.fillStyle=light;c.fillRect(x-120,y-120,240,240)
   }
   prop(c,lit?'torch':(n%240===20?'ivy':'wall'),x,y,94,angle)
  }
  if(state!=='wall'){
   const x=ox+(side===1?920:side===3?40:480),y=oy+(side===0?40:side===2?500:285)
   c.save();c.translate(x,y);c.rotate(angle);c.fillStyle='#090c0a';c.fillRect(-28,-26,56,52);c.restore()
   prop(c,state==='shut'?'grate':'open',x,y,88,angle)
  }
  if(prison&&side===0){
   for(const x of [ox+120,ox+706])c.drawImage(prison,0,426,320,205,x,0,142,91)
   c.drawImage(prison,320,425,320,207,ox+265,43,78,50)
  }
  // Non-colliding small decorations stay away from all actual or secret port centres.
  for(let i=0;i<3;i++){
   let n=90+random()*(len-180);if(Math.abs(n-center)<100)n=n<center?center-112:center+112
   const depth=55+random()*30
   const x=ox+(vertical?(side===1?960-depth:depth):n),y=oy+(vertical?n:side===0?depth:540-depth)
   prop(c,['rubble','mushrooms','fern'][Math.floor(random()*3)],x,y,18+random()*22)
  }
 }
 for(const x of [26,w-26])for(const y of [25,h-25])prop(c,'corner',x,y,62)
}
