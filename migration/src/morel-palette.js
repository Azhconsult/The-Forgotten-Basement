// The painted spots range from chartreuse to warm lemon. Feather the mask
// across both pigments and stop at the amber gills. No shared palette changes.
import {parts} from './morel-parts.js'
const cache=new WeakMap()
const colors=[null,[87,200,255],[242,67,100],[255,164,41],[49,223,150],[207,122,255]]
const sat=x=>Math.max(0,Math.min(1,x))
export function morelPalette(img,rank){
 if(!rank||typeof document==='undefined')return img
 const old=cache.get(img)
 if(old?.rank===rank)return old.canvas
 const canvas=document.createElement('canvas')
 canvas.width=img.width;canvas.height=img.height
 const c=canvas.getContext('2d')
 for(const [id,[x,y,w,h]] of Object.entries(parts)){
  if(!/^(cap-|foot-|vent)/.test(id))continue
  c.drawImage(img,x,y,w,h,x,y,w,h)
  const data=c.getImageData(x,y,w,h),a=data.data
  for(let i=0;i<a.length;i+=4){
   const r=a[i],g=a[i+1],b=a[i+2]
   const mask=sat((g-40)/40)*sat((g-r+32)/16)*sat((g-b-16)/32)
   if(!mask)continue
   const shade=g/190
   for(let j=0;j<3;j++){
    const v=colors[rank][j]*shade+Math.max(0,shade-1)*195
    a[i+j]+=mask*(v-a[i+j])
   }
  }
  c.putImageData(data,x,y)
 }
 cache.set(img,{rank,canvas})
 return canvas
}
