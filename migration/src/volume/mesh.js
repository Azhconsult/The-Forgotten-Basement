// One unit is one world pixel. The ground projection preserves RC8 hit coordinates.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const pitch=.755, sides=[-1,1], tau=2*Math.PI
const lathe=profile=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16)
export function shapes(){
 const crystal=new T.OctahedronGeometry(1)
 return {
  bead:new T.SphereGeometry(1,14,10),small:new T.SphereGeometry(1,8,6),
  box:new RoundedBoxGeometry(2,2,2,1,.28),rock:new T.DodecahedronGeometry(1),
  tube:new T.CylinderGeometry(.87,1,2,10),point:new T.ConeGeometry(1,2,10),
  cap:lathe([[0,-.55],[.62,-.69],[.94,-.58],[1,-.38],[.94,0],[.73,.54],[.46,.86],[.23,.97],[0,1]]),
  morel:lathe([[0,-.32],[.84,-.32],[1,-.17],[.92,.1],[.62,.45],[.36,.88],[.19,.98],[0,1]]),
  coat:lathe([[0,-1],[1,-1],[.96,-.82],[.72,-.06],[.81,.56],[.74,.8],[.37,1],[0,1]]),
  jar:lathe([[0,-1],[.58,-1],[.95,-.46],[1,.03],[.84,.46],[.48,.65],[.54,.81],[.55,.97],[.38,1],[.34,.66],[0,.5]]),
  band:new T.TorusGeometry(.86,.14,6,16).rotateX(Math.PI/2),crystal
 }
}
const up=new T.Vector3(0,1,0),d=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),e=new T.Euler()
const pos=new T.Vector3(),scale=new T.Vector3()
export function rig(write,x,h,z,yaw=0,size=1,flash=0){
 const root=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(size,size,size)).setPosition(x,h,z/pitch)
 const emit=(key,color,a,b,c,w,l,r)=>write(key,color,m.compose(pos.set(a,b,c),q,scale.set(w,l,r)).premultiply(root),flash)
 const part=(key,color,a,b,c,w,l=w,r=w,rx=0,ry=0,rz=0)=>{
  q.setFromEuler(e.set(rx,ry,rz,'YXZ'));emit(key,color,a,b,c,w,l,r)
 }
 const link=(color,A,B,w,r=w,key='tube')=>{
  d.set(B[0]-A[0],B[1]-A[1],B[2]-A[2])
  const len=d.length()
  q.setFromUnitVectors(up,d.normalize())
  emit(key,color,(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,w,Math.max(.001,len*.54),r)
 }
 return {part,link,root}
}
// Analytic equal-length two-bone IK. Pole vector chooses the joint plane.
export function hinge(a,b,pole,len){
 const axis=new T.Vector3(...b).sub(new T.Vector3(...a))
 const h=Math.sqrt(Math.max(0,len*len-axis.lengthSq()/4))
 axis.normalize()
 const v=new T.Vector3(...pole)
 v.addScaledVector(axis,-v.dot(axis)).normalize().multiplyScalar(h)
 return v.add(new T.Vector3(...a).lerp(new T.Vector3(...b),.5)).toArray()
}
// Keep a planted foot in world space, even through a turn or a stop.
export function foot(state,id,root,x,z,phase,reach,height,ground=0){
 const p=new T.Vector3(x,ground,z).applyMatrix4(root)
 const s=state[id]??={from:p.clone(),at:p.clone(),start:-1}
 const gap=s.at.distanceTo(p)
 if(gap>reach*3){s.at.copy(p);s.start=-1}
 if(s.start<0 && (gap>reach*.4&&phase%1<.46||gap>reach*1.35)){
  s.start=0;s.from.copy(s.at);s.to=p.clone().lerp(s.at,-.66)
 }
 if(s.start>=0){
  s.start=Math.min(1,s.start+state.dt*(7+Math.min(7,gap/reach*3)))
  const u=s.start
  s.at.copy(s.from).lerp(s.to,u*u*(3-2*u))
  s.at.y+=height*Math.sin(Math.PI*u)
  if(u===1)s.start=-1
 }
 return s.at.clone().applyMatrix4(root.clone().invert()).toArray()
}
