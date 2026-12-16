'use strict';
// Asset production proof, no per-actor skeleton or per-frame composite on cached path.
function createPaperDoll(source, spec) {
 const N=spec.cell, W=N*4, H=N*4, canvas=(w=W,h=H)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const cell=(i)=>[(i%4)*N,Math.floor(i/4)*N];
 const palette={original:null,forest:[89,132,88],blue:[80,110,164],wine:[156,76,83]};
 const parts=new Map(), looks=new Map();let serial=0;
 function profile(name){if(!Object.hasOwn(spec.profiles,name))throw Error('unknown fit');return spec.profiles[name]}
 function layerSet(fit,color,hat){
  const key=JSON.stringify([fit,color,!!hat]); if(parts.has(key))return parts.get(key);
  if(!Object.hasOwn(palette,color))throw Error('unknown dye');const {sx,sy}=profile(fit);
  const body=canvas(), dye=canvas(), gear=canvas(), bc=body.getContext('2d'), dc=dye.getContext('2d'), gc=gear.getContext('2d');
  for(let i=0;i<16;i++){
   const [x,y]=cell(i), temp=canvas(N,N), t=temp.getContext('2d');
   t.drawImage(source,x,y,N,N,0,0,N,N);const im=t.getImageData(0,0,N,N), d=im.data;
   const [hx,hy]=spec.headAnchors[i]; const edit=t.createImageData(N,N);
   // Restrict color mask to upper garment and preserve shade; deliberately not an automatic universal segmentation algorithm.
   if(palette[color])for(let yy=Math.round(hy+9);yy<Math.min(N,hy+48);yy++)for(let xx=35;xx<157;xx++){
    const k=(yy*N+xx)*4,r=d[k],g=d[k+1],b=d[k+2];
    if(d[k+3]>16&&r>g*1.17&&r>b*1.16&&g<b*1.22&&r>32&&!(Math.abs(xx-hx)<17&&yy<hy+32)){
      const l=(r*.3+g*.59+b*.11)/78;const target=palette[color];
      for(let j=0;j<3;j++)edit.data[k+j]=Math.min(255,Math.round(target[j]*l));edit.data[k+3]=d[k+3];
    }
   }
   // Split material pixels out of base so alpha compositing does not double edge alpha.
   const cut=t.createImageData(N,N);cut.data.set(d);for(let k=3;k<d.length;k+=4)if(edit.data[k])cut.data[k]=0;
   t.putImageData(cut,0,0);drawFit(bc,temp,x,y,sx,sy); t.putImageData(edit,0,0);drawFit(dc,temp,x,y,sx,sy);
   if(hat){t.clearRect(0,0,N,N);crown(t,hx,hy,i>>1);drawFit(gc,temp,x,y,sx,sy);}
  }
  const out={body,dye,gear,key};parts.set(key,out);return out;
 }
 function drawFit(ctx,img,x,y,sx,sy){ctx.save();ctx.beginPath();ctx.rect(x,y,N,N);ctx.clip();ctx.translate(x+96,y+184);ctx.scale(sx,sy);ctx.drawImage(img,-96,-184);ctx.restore();}
 // One canonical accessory drawn in per-direction view, bound to head for all poses/fit profiles.
 function crown(ctx,x,y,dir){ctx.save();ctx.translate(x,y-4);const side=dir===2||dir===6, back=dir>=3&&dir<=5;ctx.scale(side?.65:1,.85);
 const grad=ctx.createLinearGradient(0,-12,0,9);grad.addColorStop(0,'#f8db88');grad.addColorStop(.5,'#b58636');grad.addColorStop(1,'#735022');ctx.fillStyle=grad;ctx.strokeStyle='#594020';ctx.lineWidth=1.6;ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(-14,-3);ctx.lineTo(-15,-12);ctx.lineTo(-7,-6);ctx.lineTo(0,-16);ctx.lineTo(7,-6);ctx.lineTo(15,-12);ctx.lineTo(14,-3);ctx.quadraticCurveTo(13,6,0,6);ctx.quadraticCurveTo(-13,6,-14,-3);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle='#f9df97';ctx.beginPath();ctx.moveTo(-13,1);ctx.quadraticCurveTo(0,5,13,1);ctx.stroke();if(!back){ctx.fillStyle='#267780';ctx.strokeStyle='#d9b560';ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(3,-1);ctx.lineTo(0,3);ctx.lineTo(-3,-1);ctx.closePath();ctx.fill();ctx.stroke();}ctx.restore();}
 function bake(fit,color,hat){const p=layerSet(fit,color,hat);if(looks.has(p.key))return looks.get(p.key);const image=canvas(),c=image.getContext('2d');for(const l of [p.body,p.dye,p.gear])c.drawImage(l,0,0);const out={image,parts:p,id:++serial};looks.set(p.key,out);return out;}
 // This is a bounded proof cache. Production adds refcounts, per-clip packing, eviction and Phaser TextureManager ownership.
 function clear(){looks.clear();parts.clear()}
 return {bake,layerSet,clear,cell,cacheSize:()=>looks.size,cellSize:N};
}
