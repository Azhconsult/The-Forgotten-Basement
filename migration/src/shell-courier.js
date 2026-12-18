import {stone} from './duel-ornaments.js'
// Six alternating feet, two overlapping shields and a suspended coal.
// Angle stays continuous when the carrier turns to follow a moving target.
export function courier(c,a,phase){
 const dx=Math.cos(a),dy=Math.sin(a),s=Math.sin(phase*Math.PI*2)
 const oval=(x,y,w,h,fill)=>{
  c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fillStyle=fill;c.fill()
 }
 c.save();c.lineCap='round';c.lineJoin='round'
 for(let i=-1;i<=1;i++)for(const z of [-1,1]){
  const t=z*(i?-1:1)*s,l=i*11+4*t
  const x=dx*l-z*dy*21,y=dy*l*.5+z*dx*11
  c.beginPath();c.moveTo(dx*i*8-dy*z*9,dy*i*4+dx*z*6)
  c.lineTo(x*1.15,y-4);c.lineTo(x,y+11-Math.max(0,7*t))
  for(const [w,hue] of [[6,'#291622'],[3,'#da7532']]){c.lineWidth=w;c.strokeStyle=hue;c.stroke()}
 }
 c.translate(0,-2+1.6*Math.abs(s))
 oval(0,0,18,12,'#23141e');oval(0,0,15,10,'#7c3826')
 for(const z of [-1,1]){
  c.save();c.scale(z,1)
  // Raised overlapping green elytra surround the hot payload.
  c.beginPath();c.moveTo(1,-8);c.bezierCurveTo(10,-16,22,-9,18,4)
  c.quadraticCurveTo(11,10,2,6);c.closePath()
  c.lineWidth=3.3;c.strokeStyle='#281822';c.stroke();c.fillStyle='#129478';c.fill()
  c.beginPath();c.moveTo(4,-7);c.quadraticCurveTo(15,-13,16,-2)
  c.lineWidth=3;c.strokeStyle='#69fcbc';c.stroke()
  oval(10,1,3.8,3.4,'#ffd289')
  c.restore()
 }
 oval(dx*13,dy*7+1,8,7,'#31151b')
 for(const z of [-1,1])oval(dx*16-z*3,dy*8+1,1.8,2.4,'#ffec8c')
 c.translate(-dx*3,-11)
 stone(c,[[-10,-2],[-8,-10],[-3,-7],[s*3,-23],[5,-11],[8,-13],[11,0],[4,6],[-6,5]],'#f34615','#ffb22b')
 oval(0,-3,6,8+s,'#ffb428');oval(0,-2,3.8,5,'#fff6b8')
 c.restore()
}
