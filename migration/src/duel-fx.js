// Fixed simulation clock. The opaque core remains at the collision centre.
export function effect(c,img,row,t,x,y,w,h){
 const frame=Math.floor(t/5)%3
 c.drawImage(img,frame*160+4,row*160+4,152,152,x,y,w,h)
}
export function heatGlow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export const shotColors=['','#41ceff','#ff3656','#ffb22b','#32edaa','#c974ff']
const tones=[null,[46,193,255],[255,39,75],null,[35,224,144],[191,92,255]]
const palettes=new WeakMap()
// Preserve the painted charcoal and hot highlights. Only cache two rows
// of the active champion, without tinting the ground fires or the hero.
export function shotPalette(img,rank){
 const tone=tones[rank]
 if(!tone)return img
 const cached=palettes.get(img)
 if(cached?.rank===rank)return cached.canvas
 const canvas=document.createElement('canvas')
 canvas.width=480;canvas.height=320
 const c=canvas.getContext('2d')
 for(const row of [0,1])c.drawImage(img,0,row*480,480,160,0,row*160,480,160)
 const pixels=c.getImageData(0,0,480,320),a=pixels.data
 for(let i=0;i<a.length;i+=4){
  if(!a[i+3])continue
  const v=(a[i]*.68+a[i+1]*.27+a[i+2]*.05)/255
  if(v<.17)continue
  const light=Math.max(0,Math.min(1,(v-.84)*5.5)),shade=Math.min(1,v*1.35)
  for(let k=0;k<3;k++)a[i+k]=tone[k]*shade+(255-tone[k])*light
 }
 c.putImageData(pixels,0,0)
 palettes.set(img,{rank,canvas})
 return canvas
}
export function duelShot(c,img,age,fire,rank=0){
 c.save();c.imageSmoothingEnabled=true;c.scale(1.12,1.12)
 heatGlow(c,0,0,fire?21:17,rank?shotColors[rank]+'ec':fire?'#ffa72ad9':'#fff34cd4')
 effect(c,shotPalette(img,rank),fire?0:tones[rank]?1:3,age,fire?-24:-17,fire?-8.5:-9,fire?32:24,fire?17:18)
 c.restore()
}
