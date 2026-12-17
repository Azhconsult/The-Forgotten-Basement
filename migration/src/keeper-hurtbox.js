// Projected hurtbox of the upright Keeper. Coordinates are relative to feet.
// Only incoming damage uses this shape; movement/contact radii are unchanged.
export const keeperHurtbox=Object.freeze({offsetY:-65,rx:52,ry:60})
export function morelHurtbox(boss){
 return {offsetY:-58,rx:49,ry:54,zones(){
  const m=boss.morel,{x,y}=boss.s
  const zones=[{x:x+m.body.bx,y:y-58+m.body.by,rx:49,ry:54,k:.65}]
  for(const h of m.heads){
   const weak=m.stage==='window'&&h.side===m.side&&!(m.bud?.hp>0)
   const cx=x+h.x,cy=y+h.y,k=weak?1:.65
   zones.push({x:cx,y:cy-20,rx:34,ry:19,k},{x:cx,y:cy+6,rx:22,ry:23,k})
  }
  return zones
 }}
}
const targetShape=t=>t.keeperHurtbox===true?keeperHurtbox:t.keeperHurtbox||null
export function targetCenterY(t){return t.y+(targetShape(t)?.offsetY??-26)}
export function targetRadius(t,x,y){
 const shape=targetShape(t)
 if(!shape)return t.morelBud?16:20
 const dx=x-t.x,dy=y-targetCenterY(t),d=Math.hypot(dx,dy)
 return d?d/Math.hypot(dx/shape.rx,dy/shape.ry):shape.rx
}
function ellipseEntry(z,ox,oy,x,y,pad){
 const rx=z.rx+pad,ry=z.ry+pad
 const px=(ox-z.x)/rx,py=(oy-z.y)/ry,dx=(x-ox)/rx,dy=(y-oy)/ry
 const c=px*px+py*py-1
 if(c<=0)return 0
 const a=dx*dx+dy*dy
 if(!a)return null
 const b=2*(px*dx+py*dy),disc=b*b-4*a*c
 if(disc<0)return null
 const u=(-b-Math.sqrt(disc))/(2*a)
 return u>=0&&u<=1?u:null
}
// The actor owns HP and hitTargets. Ordering uses first contact, damage uses
// the largest multiplier across only those lobes crossed by this sweep.
export function morelContact(t,ox,oy,x,y,pad=0,inner=0){
 let u=Infinity,k=0
 for(const z of t.keeperHurtbox.zones()){
  const a=ellipseEntry(z,ox,oy,x,y,pad)
  if(a===null)continue
  if(inner>0&&Math.hypot(ox-z.x,oy-z.y)+Math.max(z.rx,z.ry)<inner)continue
  u=Math.min(u,a);k=Math.max(k,z.k)
 }
 return k?{u,k}:null
}
export function keeperSegmentEntry(t,ox,oy,x,y,pad=0){
 if(t.keeperHurtbox?.zones)return morelContact(t,ox,oy,x,y,pad)?.u??null
 return ellipseEntry({...keeperHurtbox,x:t.x,y:targetCenterY(t)},ox,oy,x,y,pad)
}
