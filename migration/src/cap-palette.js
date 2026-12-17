// One lazy variant per atlas/rank, no tint on the shared face or the armour.
const palettes=new WeakMap()
const ramps=['','#57c8ff','#f24364','#ffa429','#31df96','#cf7aff']
export function capPalette(img,rank,shell=false){
 if(!rank||typeof document==='undefined')return img
 if(!palettes.has(img))palettes.set(img,new Map())
 const views=palettes.get(img)
 if(views.has(rank))return views.get(rank)
 const cv=document.createElement('canvas')
 cv.width=img.width;cv.height=img.height
 const c=cv.getContext('2d')
 c.drawImage(img,0,0)
 const frame=c.getImageData(0,0,cv.width,cv.height),a=frame.data
 const rgb=ramps[rank].slice(1).match(/../g).map(x=>parseInt(x,16))
 for(let i=0;i<a.length;i+=4){
  const r=a[i],g=a[i+1],b=a[i+2]
  if(a[i+3]<8||!(shell?r>85&&r>g*1.95&&r>b*1.7:g>65&&g>b*1.5&&g>=r*.96))continue
  const shade=Math.min(1.34,(shell?r:g)/190)
  for(let j=0;j<3;j++)a[i+j]=rgb[j]*shade+Math.max(0,shade-1)*195
 }
 c.putImageData(frame,0,0)
 views.clear();views.set(rank,cv);return cv
}
