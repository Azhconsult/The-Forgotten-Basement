// Orthographic CPU backend for software-only browsers. Same mesh buffers, poses and
// camera as WebGL. Rasterize directly into a depth buffer instead of emulating GLSL.
import {shapes,pitch} from './mesh.js'
const tilt=Math.sqrt(1-pitch*pitch)
const clamp=x=>Math.min(255,Math.max(0,x))|0
export function createRaster(){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const geo=shapes(),jobs=[],shadows=[]
 let count=0,nShadows=0,width,height,image,depth,pixels,scale,X,Y,triangles
 const max=Math.max(...Object.values(geo).map(g=>g.attributes.position.count))
 const x=new Float32Array(max),y=new Float32Array(max),z=new Float32Array(max),value=new Float32Array(max)
 function write(key,color,m,flash){
  const job=jobs[count]??={m:new Float32Array(16)}
  job.g=geo[key];job.color=color;job.flash=flash;job.m.set(m.elements);count++
 }
 function shade(x,y,r,h=r*.72){
  const a=shadows[nShadows++]??={}
  a.x=x;a.y=y;a.r=r;a.h=h
 }
 function shadow(s){
  const cx=s.x*scale-X,cy=s.y*scale-Y,w=s.r*scale,h=s.h*pitch*scale
  const x1=Math.max(0,Math.floor(cx-w)),x2=Math.min(width,Math.ceil(cx+w))
  const y1=Math.max(0,Math.floor(cy-h)),y2=Math.min(height,Math.ceil(cy+h))
  for(let i=y1;i<y2;i++)for(let j=x1;j<x2;j++){
   const d=((j-cx)/w)**2+((i-cy)/h)**2
   if(d<1)pixels[i*width+j]=0x10051a|((1-d)*171)<<24
  }
 }
 function paint(job,p){
  const {m,color,g,flash}=job
  const v=g.attributes.position.array,n=g.attributes.normal.array,idx=g.index?.array
  const u=1/(m[0]**2+m[1]**2+m[2]**2),l=1/(m[4]**2+m[5]**2+m[6]**2),k=1/(m[8]**2+m[9]**2+m[10]**2)
  const tx=m[12]*scale-X,ty=(pitch*m[14]-tilt*m[13])*scale-Y,tz=pitch*m[13]+tilt*m[14]
  const radius=(1/Math.sqrt(u)+1/Math.sqrt(l)+1/Math.sqrt(k))*scale
  if(tx+radius<0||ty+radius<0||tx-radius>=width||ty-radius>=height)return
  const glow=Math.max(0,1-Math.hypot(m[12]-p.x+38,m[14]-p.y/pitch-18)/135)
  const R=(color>>16)*(1-flash)+flash*255+glow*21
  const G=(color>>8&255)*(1-flash)+flash*229+glow*9
  const B=(color&255)*(1-flash)+flash*175
  for(let i=0,j=0;i<v.length;i+=3,j++){
   const a=v[i],b=v[i+1],c=v[i+2]
   const h=m[1]*a+m[5]*b+m[9]*c,t=m[2]*a+m[6]*b+m[10]*c
   x[j]=tx+scale*(m[0]*a+m[4]*b+m[8]*c)
   y[j]=ty+scale*(pitch*t-tilt*h)
   z[j]=tz+pitch*h+tilt*t
   const A=n[i]*u,D=n[i+1]*l,E=n[i+2]*k
   const nx=m[0]*A+m[4]*D+m[8]*E,ny=m[1]*A+m[5]*D+m[9]*E,nz=m[2]*A+m[6]*D+m[10]*E
   const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-14)
   const light=(-.44*nx+.913*ny-.235*nz)*inv
   value[j]=.5+.43*Math.max(0,light)+.16*Math.max(0,Math.min(1,light*7))+.13*Math.max(0,light**9)
  }
  const end=idx?idx.length:v.length/3
  triangles+=end/3
  for(let i=0;i<end;i+=3){
   const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2
   const ax=x[a],ay=y[a],bx=x[b]-ax,by=y[b]-ay,cx=x[c]-ax,cy=y[c]-ay
   const det=bx*cy-cx*by
   if(det>=-.00001)continue
   const x1=Math.max(0,Math.ceil(Math.min(ax,x[b],x[c]))),x2=Math.min(width-1,Math.floor(Math.max(ax,x[b],x[c])))
   const y1=Math.max(0,Math.ceil(Math.min(ay,y[b],y[c]))),y2=Math.min(height-1,Math.floor(Math.max(ay,y[b],y[c])))
   for(let q=y1;q<=y2;q++)for(let j=x1;j<=x2;j++){
    const L=((j-ax)*cy-(q-ay)*cx)/det,M=((q-ay)*bx-(j-ax)*by)/det,H=1-L-M
    if(L<0||M<0||H<0)continue
    const Z=H*z[a]+L*z[b]+M*z[c],pos=q*width+j
    if(depth[pos]>=Z)continue
    depth[pos]=Z
    const f=H*value[a]+L*value[b]+M*value[c]
    pixels[pos]=0xff000000|(clamp(B*f+10)<<16)|(clamp(G*f+2)<<8)|clamp(R*f+5)
   }
  }
 }
 function draw(w,o,time,p,portrait){
  const res=Math.min(2.5,Math.max(1,w/960))
  const W=Math.round((portrait?192:960)*res),H=Math.round((portrait?192:540)*res)
  if(width!==W||height!==H){
   width=canvas.width=W;height=canvas.height=H
   image=ctx.createImageData(width,height);depth=new Float32Array(width*height);pixels=new Uint32Array(image.data.buffer)
  }
  scale=res*o.scale;X=(o.x+(portrait?384:0))*res;Y=(o.y+(portrait?137:0))*res
  pixels.fill(0);depth.fill(-1e5);triangles=0
  for(let i=0;i<nShadows;i++)shadow(shadows[i])
  for(let i=0;i<count;i++)paint(jobs[i],p)
  for(let j=width;j<depth.length-width;j++){
   const d=depth[j]
   if(d>-1e5)continue
   if(depth[j-1]>d||depth[j+1]>d||depth[j-width]>d||depth[j+width]>d)pixels[j]=0xff1a0e20
  }
  ctx.putImageData(image,0,0)
  canvas.dataset.calls='1';canvas.dataset.triangles=triangles
  return canvas
 }
 return {write,shade,canvas,draw,software:true,clear(){count=nShadows=0},
  dispose(){for(const g of Object.values(geo))g.dispose();jobs.length=shadows.length=0;canvas.width=1}}
}
