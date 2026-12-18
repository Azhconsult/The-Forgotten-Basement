// Fixed simulation clock. Offset the sprite so the solid core, not the
// translucent tail, sits on the projectile's collision centre.
export function effect(c,img,row,t,x,y,w,h){
 const frame=Math.floor(t/5)%3
 c.drawImage(img,frame*160+4,row*160+4,152,152,x,y,w,h)
}
export function heatGlow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,'#ff760000')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
const corona=['','#76e5ff','#ff506a','#ffb33a','#4effaa','#ce88ff']
export function duelShot(c,img,age,fire,rank=0){
 c.save();c.imageSmoothingEnabled=true;c.scale(1.12,1.12)
 if(rank)heatGlow(c,-4,0,fire?23:19,corona[rank])
 heatGlow(c,0,0,fire?19:15,fire?'#ffa72ad9':'#fff34cd4')
 effect(c,img,fire?0:3,age,fire?-24:-17,fire?-8.5:-9,fire?32:24,fire?17:18)
 c.restore()
}
