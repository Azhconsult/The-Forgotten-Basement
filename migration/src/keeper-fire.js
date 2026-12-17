// Centred on the projectile anchor selected by ArrowArt. No additional hitbox.
export function keeperFire(c){
 for(let i=3;i>=0;i--){
  const r=9-i*1.65
  c.fillStyle=['#a43815','#ff7121','#ff922b','#ffb34799'][i]
  c.beginPath();c.arc(-i*4.8,0,r,0,Math.PI*2);c.fill()
 }
 c.fillStyle='#ffad25';c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.fill()
 c.fillStyle='#fff4a8';c.beginPath();c.arc(2,0,4.4,0,Math.PI*2);c.fill()
}
