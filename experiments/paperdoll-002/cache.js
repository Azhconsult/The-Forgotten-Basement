class LookCache {
 constructor(textures,limit=7*1024*1024){
   this.textures=textures;this.limit=limit;this.pages=new Map();this.bytes=0;this.builds=0;this.evicted=0
 }
 get(fit,dye,src){
   const f=spec.fits[fit],colors=spec.item.dyes
   if(!Object.hasOwn(spec.fits,fit)||!(dye==='plain'||Object.hasOwn(colors,dye)))throw Error('Missing fit or dye')
   const key=['pd',spec.version,spec.clip,spec.size,fit,spec.item.id,dye].join('-')
   const prev=this.pages.get(key)
   if(prev){this.pages.delete(key);this.pages.set(key,prev);prev.refs++;return key}
   const cost=448*896*4
   while(this.bytes+cost>this.limit){
     const old=[...this.pages].find(([,v])=>!v.refs)
     if(!old)throw Error('All pages in use')
     this.textures.remove(old[0]);this.pages.delete(old[0]);this.bytes-=old[1].cost;this.evicted++
   }
   const page=document.createElement('canvas');page.width=448;page.height=896
   const c=page.getContext('2d')
   c.drawImage(src[fit].base,0,0)
   if(dye!=='plain'){
     const mask=document.createElement('canvas');mask.width=448;mask.height=896
     const g=mask.getContext('2d');g.drawImage(src[fit].cloth,0,0)
     const data=g.getImageData(0,0,448,896),p=data.data
     for(let k=0;k<p.length;k+=4)if(p[k+3]){
       const light=p[k]/160
       for(let channel=0;channel<3;channel++)p[k+channel]=colors[dye][channel]*light
     }
     g.putImageData(data,0,0)
     // Embroidered V, clipped by the actual cloth silhouette. No paint over hands or hair.
     g.globalCompositeOperation='source-atop'
     f.frames.forEach(({x,y,brooch},i)=>{
       const back=(i>>2)===4
       if(back||brooch){
         const wide=fit==='troll',cx=x+(back?56:brooch[0]),cy=y+(back?(wide?52:58):brooch[1])
         const span=wide?26:15
         g.strokeStyle='#e7b967';g.lineWidth=1.35;g.beginPath();g.moveTo(cx-span,cy-7)
         g.lineTo(cx,cy+3);g.lineTo(cx+span,cy-7);g.stroke()
         g.save();g.translate(cx,cy+2);g.rotate(Math.PI/4);g.fillStyle='#ffdc8d';g.fillRect(-3,-3,6,6)
         g.fillStyle='#524125';g.fillRect(-1.5,-1.5,3,3);g.restore()
       }
     })
     c.drawImage(mask,0,0)
   }
   const t=this.textures.addCanvas(key,page)
   if(!t)throw Error('Texture conflict')
   f.frames.forEach(({x,y,w,h},i)=>t.add(i,0,x,y,w,h))
   this.pages.set(key,{refs:1,cost});this.bytes+=cost;this.builds++
   return key
 }
 release(key){const v=this.pages.get(key);if(!v||!v.refs)throw Error('Unbalanced release');v.refs--}
 dispose(){for(const k of this.pages.keys())this.textures.remove(k);this.pages.clear();this.bytes=0}
}
