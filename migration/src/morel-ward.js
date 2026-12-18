// Living calyx. The root tips are fixed while the lobes open and the eye blinks.
const ink='#291718',mint='#a1ffdc'
function oval(c,x,y,w,h,hue){
 c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=hue;c.fill()
}
function rim(c,fill,w=2.3){
 c.closePath();c.lineWidth=w;c.strokeStyle=ink;c.stroke();c.fillStyle=fill;c.fill()
}
export function calyx(c,phase,growth=1){
 const pulse=Math.sin(phase*Math.PI*2),k=growth
 c.save();c.lineCap='round';c.lineJoin='round'
 for(let i=-2;i<=2;i++){
  const x=i*10*k,y=24-3*Math.abs(i%2)
  c.beginPath();c.moveTo(0,18-12*k);c.bezierCurveTo(i*4,18,x*.9,12,x,y)
  for(const [w,col] of [[7,ink],[4,'#bc804b'],[1.4,'#ffe7a4']]){
   c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
 }
 c.translate(0,18*(1-k)+pulse*1.4)
 c.scale(.48+.52*k,.32+.68*k)
 for(const z of [-1,1]){
  c.save();c.scale(z,1)
  for(let i=0;i<2;i++){
   c.save();c.rotate(.55*i+k*(.08*pulse+.26)-.38)
   c.beginPath();c.moveTo(2,9);c.bezierCurveTo(8,-6,9,-14,22,-18)
   c.bezierCurveTo(18,-7,26,4,8,11);rim(c,i?'#24b778':'#096858',3.3)
   c.beginPath();c.moveTo(8,7);c.quadraticCurveTo(16,0,20,-13)
   c.strokeStyle='#87ffb7';c.lineWidth=2;c.stroke()
   c.restore()
  }
  c.restore()
 }
 oval(c,0,4,15,14,ink);oval(c,0,4,13,12,'#d59d57');oval(c,0,2,11,11,'#ffe2a4')
 // A fluted hood, with the same warm gills as the parent.
 const g=c.createLinearGradient(-5,-21,3,1)
 g.addColorStop(0,'#83ffca');g.addColorStop(.42,'#26c791');g.addColorStop(1,'#07604f')
 c.beginPath();c.moveTo(-18,1);c.bezierCurveTo(-22,-7,-13,-23,0,-23)
 c.bezierCurveTo(13,-23,22,-7,18,1);c.quadraticCurveTo(0,-7,-18,1);rim(c,g,3.8)
 oval(c,-6,-14,4.6,4,'#dbffae');oval(c,8,-11,3.3,3.4,'#9bffad')
 oval(c,-13,-7,2.1,2.1,'#98ffba')
 const blink=Math.max(.08,Math.min(1,Math.abs(phase-.54)*12))
 oval(c,0,5,8,8*blink,ink)
 if(blink>.2){
  oval(c,0,5,6.3,6.3*blink,'#2bfdb3');oval(c,0,5,3.2,5.4*blink,'#122733')
  oval(c,-2,5-3*blink,1.9,1.9*blink,'#fff')
 }
 c.restore()
}
// Energy flows from the seed to the protected crack, never to the firing cap.
export function ward(c,h,x,y,t,hp){
 const X=h.x,Y=h.y-16,mx=(x+X)/2,my=Math.min(y,Y)-24
 c.save();c.lineCap='round'
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,X,Y)
 for(const [width,color] of [[5,'#123b36cf'],[2.6,'#43dda8'],[1,mint]]){
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 for(let i=0;i<3;i++){
  const u=(t+i*14)%42/42,v=1-u
  oval(c,x*v+X*u,y*v*v+2*my*u*v+Y*u*u,3,3,'#ecffb9')
 }
 c.translate(X,Y)
 c.beginPath();c.moveTo(0,-16);c.quadraticCurveTo(9,-10,17,-11)
 c.bezierCurveTo(17,1,16,11,0,20);c.bezierCurveTo(-16,11,-17,1,-17,-11)
 c.quadraticCurveTo(-9,-10,0,-16);rim(c,'#0c5d56cf',4)
 c.strokeStyle=mint;c.lineWidth=2.4;c.stroke()
 for(let i=0;i<3;i++){
  c.beginPath();c.moveTo(-8,-7+6*i);c.lineTo(0,-3+6*i);c.lineTo(8,-7+6*i)
  c.lineWidth=3.1;c.strokeStyle=i<hp?'#9bffb1':'#163133';c.stroke()
 }
 c.restore()
}
