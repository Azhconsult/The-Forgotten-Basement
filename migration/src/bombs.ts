import {distance,icon} from './drops.ts'
type Point={x:number,y:number}
export const inBlast=(a:Point,b:Point)=>distance(a,b)<=88
export class Bombs{
 active:(Point&{age:number})[]=[]
 place(p:Point,dir:number,valid:(q:Point)=>boolean,spend:()=>boolean){
  if(this.active.length>=8||!valid(p))return false
  const a=dir*Math.PI/4,q={x:p.x-12*Math.sin(a),y:p.y+12*Math.cos(a)}
  if(!spend())return false
  this.active.push({...valid(q)?q:p,age:0})
  return true
 }
 tick(blast:(p:Point)=>void){
  for(let i=this.active.length-1;i>=0;i--){
   const b=this.active[i]
   if(++b.age===69)blast(b)
   if(b.age>=90)this.active.splice(i,1)
  }
 }
 draw(c:CanvasRenderingContext2D){
  for(const b of this.active){
   c.save();c.translate(b.x,b.y)
   const f=b.age-69
   c.beginPath();c.arc(0,0,88,0,Math.PI*2)
   if(f<0){
    c.strokeStyle=b.age%(f<-18?18:6)<3?'#fff5b4':'#ff8849ba';c.lineWidth=2;c.stroke()
    icon(c,'bomb',0,-Math.max(0,12-b.age),4)
    c.fillStyle='#ffba41';c.fillRect(6,-15-Math.max(0,12-b.age),4,4)
   }else{
    c.globalAlpha=1-f/21;c.fillStyle='#ff924483';c.fill()
    for(let i=0;i<15;i++){
     const a=i*2.4,r=Math.min(88,8+f*(4+i%6))
     c.fillStyle=['#ffd277','#ff7633','#ffe8a0'][i%3]
     c.fillRect(Math.cos(a)*r-7,Math.sin(a)*r-7,16-f*.65,16-f*.65)
    }
   }
   c.restore()
  }
 }
}
