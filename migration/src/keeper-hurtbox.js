// Projected hurtbox of the upright Keeper. Coordinates are relative to feet.
// Only incoming damage uses this shape; movement/contact radii are unchanged.
export const keeperHurtbox=Object.freeze({offsetY:-65,rx:52,ry:60})
// Legacy flag may carry a per-model immutable projected shape. Boolean true remains identical.
export const morelHurtbox=Object.freeze({offsetY:-65,rx:62,ry:62})
const targetShape=t=>t.keeperHurtbox===true?keeperHurtbox:t.keeperHurtbox||null
export function targetCenterY(t){return t.y+(targetShape(t)?.offsetY??-26)}
export function targetRadius(t,x,y){
 const shape=targetShape(t)
 if(!shape)return 20
 const dx=x-t.x,dy=y-targetCenterY(t),d=Math.hypot(dx,dy)
 return d?d/Math.hypot(dx/shape.rx,dy/shape.ry):shape.rx
}
// Earliest point on a swept segment in the projected ellipse; null is a miss.
export function keeperSegmentEntry(t,ox,oy,x,y,pad=0){
 const shape=targetShape(t)||keeperHurtbox
 const rx=shape.rx+pad,ry=shape.ry+pad
 const px=(ox-t.x)/rx,py=(oy-targetCenterY(t))/ry,dx=(x-ox)/rx,dy=(y-oy)/ry
 const c=px*px+py*py-1
 if(c<=0)return 0
 const a=dx*dx+dy*dy
 if(!a)return null
 const b=2*(px*dx+py*dy),disc=b*b-4*a*c
 if(disc<0)return null
 const u=(-b-Math.sqrt(disc))/(2*a)
 return u>=0&&u<=1?u:null
}
