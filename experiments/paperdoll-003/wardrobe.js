const rawCloth=new Map()
const sets={
 guard:{cape:'sun',pad:'steel',color:[183,45,46],length:1,width:1},
 ranger:{cape:'fern',pad:'leaf',color:[95,142,58],length:.74,width:.91},
 sage:{cape:'moon',pad:'steel',color:[72,89,187],length:1.04,width:.91}
}
function compose(fit,look,src){
 const page=document.createElement('canvas');page.width=448;page.height=896
 const c=page.getContext('2d',{willReadFrequently:true}),body=src[fit],large=fit==='troll'
 if(look==='plain'){c.drawImage(body.base,0,0);return page}
 const [id,shoulder,cloak]=look.split(':')
 const kit=sets[id]
 if(!kit||!['0','1'].includes(shoulder)||!['0','1'].includes(cloak))throw Error('Unknown gear')
 const textile=document.createElement('canvas');textile.width=448;textile.height=896
 const g=textile.getContext('2d',{willReadFrequently:true})
 if(!rawCloth.has(fit)){g.drawImage(body.cloth,0,0);rawCloth.set(fit,g.getImageData(0,0,448,896).data)}
 const data=new ImageData(new Uint8ClampedArray(rawCloth.get(fit)),448,896),p=data.data
 for(let k=0;k<p.length;k+=4)if(p[k+3]){
   const l=p[k]/155
   for(let j=0;j<3;j++)p[k+j]=kit.color[j]*l
 }
 g.putImageData(data,0,0)
 function stamp(key,x,y,w,h){
  const r=gear.pieces[key]
  c.drawImage(src.shared.atlas,r.x,r.y,r.w,r.h,x,y,w,h)
 }
 spec.fits[fit].frames.forEach(({x,y,brooch},n)=>{
  const {pads,view,back,mount:m}=gear.fits[fit].frames[n]
  c.save();c.translate(x,y);c.beginPath();c.rect(1,1,110,110);c.clip()
  function layer(image){c.drawImage(image,x,y,112,112,0,0,112,112)}
  function cape(){
   if(cloak==='0')return
   const h=m.length*kit.length,w=m.width*kit.width
   c.save();c.translate(m.x,m.y);c.transform(1,0,m.trail/h,1,0,0)
   stamp(kit.cape,-w/2,0,w,h);c.restore()
  }
  if(!back)cape()
  layer(body.base);layer(textile)
  if(back)cape()
  // Separate tabard below belt, with different cuts. Forearm pixels are restored last.
  if(brooch){
    const [u,v]=brooch
    c.save();c.translate(u,v+2)
    if(cloak==='1'){
     const w=large?10:6,h=(large?19:14)*kit.length
     c.beginPath();c.moveTo(-w,large?12:9);c.lineTo(w,large?12:9)
     c.lineTo(w*.8,h+7);c.lineTo(0,h+11);c.lineTo(-w*.8,h+7);c.closePath()
     c.fillStyle='rgb('+kit.color.join(',')+')';c.fill()
     c.strokeStyle='#c39855';c.lineWidth=1;c.stroke()
    }
    c.rotate(Math.PI/4);c.fillStyle='#774525';c.fillRect(-3,-3,6,6)
    c.fillStyle='#ffdc8d';c.fillRect(-2,-2,4,4);c.restore()
  }
  layer(body.arms)
  if(shoulder==='1')for(const pin of pads){
    const w=(large?32:19)*(id==='sage'?.73:1),h=w*(kit.pad==='leaf'?.69:.79)
    c.save();c.translate(pin.x,pin.y);if(pin.flip)c.scale(-1,1)
    stamp(kit.pad+view,-w/2,-h*.48,w,h);c.restore()
  }
  c.restore()
 })
 return page
}
