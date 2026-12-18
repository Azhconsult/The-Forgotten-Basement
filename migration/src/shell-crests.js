import {shotColors} from './duel-fx.js'
// The socket is painted inside the carapace. Every horn shares its tilt,
// scale and pitch. The hot seam opens towards the tip under pressure.
export function crest(c,rank,heat){
 if(!rank)return
 const hue=shotColors[rank],ink='#321919'
 function edge(fill,w=3.5){
  c.closePath();c.strokeStyle=ink;c.lineJoin='round';c.lineWidth=w;c.stroke()
  c.fillStyle=fill;c.fill()
 }
 function horn(x,y,turn,size,curl=0){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(size,size)
  const g=c.createLinearGradient(-5,-17,9,3)
  g.addColorStop(0,'#fff2bf');g.addColorStop(.46,hue);g.addColorStop(1,'#752f25')
  c.beginPath();c.moveTo(-9,2)
  c.bezierCurveTo(-3,-8,13,-8,17-curl,-28)
  c.bezierCurveTo(25+curl,-14,18,3,7,8)
  c.quadraticCurveTo(-2,11,-9,2);edge(g,4)
  c.beginPath();c.moveTo(-4,-1);c.quadraticCurveTo(11,-7,16-curl*.7,-20)
  c.quadraticCurveTo(13,-6,1,1);c.fillStyle='#ffedbd';c.fill()
  c.beginPath();c.moveTo(6,-6);c.quadraticCurveTo(11,-2,16,-3)
  c.strokeStyle='#642c2c';c.lineWidth=1.8;c.stroke()
  c.restore()
 }
 c.save()
 if(rank===1){
  horn(6,5,.88,.72);horn(-1,-1,.46,1.12)
 }else if(rank===2){
  horn(-5,-1,-.55,1.13);horn(6,3,.18,.84)
 }else if(rank===3){
  horn(6,5,.86,.66);horn(2,0,.18,1);horn(-7,1,-.57,.79)
 }else if(rank===4){
  horn(3,3,.62,.9,6);horn(-3,0,-.17,1.05,9)
 }else{
  horn(0,0,.08,1.24,15)
 }
 // Imbricated rim, compressed toward the bottom.
 c.beginPath();c.moveTo(-14,-4);c.quadraticCurveTo(-4,-10,5,0)
 c.lineTo(13,10);c.bezierCurveTo(7,12,-8,10,-14,-4);edge('#71382a',3.1)
 c.beginPath();c.moveTo(-11,-4);c.quadraticCurveTo(-4,-8,4,1)
 c.lineTo(9,8);c.quadraticCurveTo(-4,4,-11,-4);c.fillStyle=hue;c.fill()
 c.beginPath();c.moveTo(-7,-3);c.quadraticCurveTo(-2,-3,4,4)
 c.strokeStyle=heat>.74?'#fff5b3':'#ffd491';c.lineWidth=1.4+heat;c.stroke()
 c.restore()
}
