const rawCloth=new Map()
const sets={
 guard:{cape:'sun',pad:'steel',color:[183,45,46],length:1,width:1},
 ranger:{cape:'fern',pad:'leaf',color:[95,142,58],length:.74,width:.91},
 sage:{cape:'moon',pad:'steel',color:[72,89,187],length:1.04,width:.91}
}
function compose(fit,look,src,direction){
 const page=document.createElement('canvas');page.width=448;page.height=112
 const c=page.getContext('2d',{willReadFrequently:true}),body=src[fit],large=fit==='troll'
 if(look==='plain'){c.drawImage(body.base,0,-direction*112);return page}
 const [id,shoulder,cloak,cut]=look.split(':')
 const kit=sets[id]
 if(!kit||!['0','1'].includes(shoulder)||!['0','1'].includes(cloak))throw Error('Unknown gear')
 const textile=document.createElement('canvas');textile.width=448;textile.height=112
 const g=textile.getContext('2d',{willReadFrequently:true})
 const slice=fit+direction
 if(!rawCloth.has(slice)){
  g.drawImage(body.cloth,0,-112*direction)
  rawCloth.set(slice,g.getImageData(0,0,448,112).data)
 }
 const data=new ImageData(new Uint8ClampedArray(rawCloth.get(slice)),448,112),p=data.data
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
  if((n>>2)!==direction)return
  const {pads,view,back,mount:m}=gear.fits[fit].frames[n]
  c.save();c.translate(x,0);c.beginPath();c.rect(1,1,110,110);c.clip()
  function layer(image){c.drawImage(image,x,y,112,112,0,0,112,112)}
  function cape(){
   if(cloak==='0')return
   const h=m.length*kit.length,w=m.width*kit.width
   c.save();c.translate(m.x,m.y);c.transform(1,0,m.trail/h,1,0,0)
   stamp(kit.cape,-w/2,0,w,h);c.restore()
  }
  if(!back)cape()
  layer(body.base);c.drawImage(textile,x,0,112,112,0,0,112,112)
  if(cut!=='base'){
    const style=cut==='auto'?id:cut,pose=cuts.fits[fit][n],part=cuts.pieces[style+'_'+pose.view]
    const h=(large?1.32:1)*({guard:15,ranger:20,sage:26}[style])
    const w=pose.width*(style==='ranger'?.92:1)
    c.save();c.translate(pose.x,pose.y)
    c.transform(pose.flip?-1:1,0,pose.swing,1,0,0)
    c.drawImage(src.shared.cuts,part.x,part.y,part.w,part.h,-w/2,0,w,h)
    c.restore()
  }
  if(back)cape()
  if(brooch){
    const [u,v]=brooch
    c.save();c.translate(u,v+2)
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
