import {stone} from './duel-ornaments.js'
// A rooted calyx. The lateral scales unfold around a single luminous seed.
export function calyx(c,phase,growth=1){
 const pulse=Math.sin(phase*Math.PI*2),k=growth
 c.save();c.lineCap='round'
 for(let i=-2;i<=2;i++){
  c.beginPath();c.moveTo(0,20-16*k)
  c.quadraticCurveTo(i*4,14,i*10*k,24-3*Math.abs(i%2))
  for(const [w,col] of [[6,'#281825'],[3,'#c6a567']]){
   c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
 }
 c.translate(0,18*(1-k)+pulse*1.6)
 c.scale(.54+.46*k,.4+.6*k)
 for(const z of [-1,1]){
  c.save();c.scale(z,1);c.rotate(k*(.3+.11*pulse))
  stone(c,[[0,14],[9,-14],[17,-20],[19,-5],[14,6]],'#167b64','#73f79d')
  stone(c,[[1,13],[15,1],[24,-3],[17,11],[8,14]],'#37b687','#acffad')
  c.restore()
 }
 stone(c,[[-10,-1],[0,-19],[10,-1],[0,13]],'#66fad4')
 c.beginPath();c.ellipse(0,-3,3,6+pulse,0,0,7);c.fillStyle='#322131';c.fill()
 c.restore()
}
