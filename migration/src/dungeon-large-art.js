// Multi-cell S01 terrain: a continuous surface and only exterior walls.
// This is the geometry-stage art, not the finished underground biome.
export function paintDungeonLarge(c,prop,grass,space,layout){
 const {width:w,height:h}=space
 c.fillStyle='#181b15';c.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=336)for(let x=0;x<w;x+=336){
  c.save();c.translate(x,y)
  if((x/336)%2){c.translate(336,0);c.scale(-1,1)}
  if((y/336)%2){c.translate(0,336);c.scale(1,-1)}
  c.drawImage(grass,0,0,336,336);c.restore()
 }
 c.fillStyle='#18252368';c.fillRect(0,0,w,h)
 const shade=c.createRadialGradient(w/2,h/2,80,w/2,h/2,Math.hypot(w,h)/2)
 shade.addColorStop(0,'#ffd58c08');shade.addColorStop(1,'#0e1114a0');c.fillStyle=shade;c.fillRect(0,0,w,h)
 for(const edge of space.segments){
  const {side,ox,oy,state}=edge,vertical=side===1||side===3,angle=[0,Math.PI/2,Math.PI,-Math.PI/2][side]
  const len=vertical?540:960,center=vertical?285:480
  // Continuous stone courses along the edge; leave the real door gap empty.
  for(let n=20;n<len;n+=80){
   if(state!=='wall'&&Math.abs(n-center)<60)continue
   const x=ox+(vertical?(side===1?936:24):n),y=oy+(vertical?n:side===0?26:516)
   prop(c,(n+layout*80)%320===180?'torch':(n%240===20?'ivy':'wall'),x,y,90,angle)
  }
  if(state!=='wall'){
   const x=ox+(side===1?920:side===3?40:480),y=oy+(side===0?40:side===2?500:285)
   prop(c,state,x,y,84,angle)
  }
 }
 for(const x of [26,w-26])for(const y of [25,h-25])prop(c,'corner',x,y,58)
}
