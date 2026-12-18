// Fixed local axes. Cap and carapace anchors come from the articulated poses.
export const accent=['#ffcb71','#68dcff','#ff5062','#ffb22e','#55efbd','#cf8aff']
export function stone(c,points,color,light='#fff3c0'){
 c.beginPath()
 for(const [x,y] of points)c.lineTo(x,y)
 c.closePath();c.strokeStyle='#321e26';c.lineJoin='round';c.lineWidth=3.6;c.stroke()
 c.fillStyle=color;c.fill()
 const [a,b,d]=points
 c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo((a[0]+d[0])/2,(a[1]+d[1])/2)
 c.fillStyle=light;c.fill()
}
export function mantle(c,rank,x,y,side,t,charge){
 if(!rank)return
 c.save();c.translate(x,y);c.scale(side,1)
 const hue=accent[rank],wave=Math.sin(t*.09)*1.6
 c.rotate(.06*wave+.17*charge)
 if(rank===1){
  for(const z of [1,0])stone(c,[[0,5+z*6],[26-7*z,-11+z*12],[17-7*z,4+z*9],[1,10+z*6]],hue)
 }else if(rank===2){
  stone(c,[[-7,6],[1,-10],[12,-19-charge*5],[9,0],[4,9]],hue)
  stone(c,[[4,8],[16,-4],[14,9],[8,12]],'#ba374b')
 }else if(rank===3){
  for(let i=-1;i<=1;i++){
   c.save();c.rotate(i*.62);c.translate(0,-10-charge*5)
   stone(c,[[-4,1],[0,-9],[4,1],[0,6]],hue);c.restore()
  }
 }else if(rank===4){
  for(const z of [-1,1]){
   c.save();c.rotate(z*.65);stone(c,[[-6,0],[-4,-9],[2,-16],[7,-6],[2,5]],hue,'#b5ffbd');c.restore()
  }
 }else{
  c.rotate(-.25)
  c.beginPath();c.arc(5,wave,12,-1.65,1.7);c.bezierCurveTo(13,7,13,-7,4,-12+wave)
  c.lineWidth=3;c.strokeStyle='#35142f';c.stroke();c.fillStyle=hue;c.fill()
  stone(c,[[-4,wave],[0,wave-7],[4,wave],[0,wave+7]],'#a568ff')
 }
 c.restore()
}
