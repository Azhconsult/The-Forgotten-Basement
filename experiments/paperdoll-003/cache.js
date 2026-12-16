class LookCache {
 constructor(textures,limit=7*1024*1024){
   this.textures=textures;this.limit=limit;this.pages=new Map();this.bytes=0;this.builds=0;this.evicted=0
 }
 get(fit,dye,src){
   const f=spec.fits[fit]
   if(!Object.hasOwn(spec.fits,fit))throw Error('Missing fit or dye')
   const key=['pd',spec.version,spec.clip,spec.size,fit,'wardrobe3',dye].join('-')
   const prev=this.pages.get(key)
   if(prev){this.pages.delete(key);this.pages.set(key,prev);prev.refs++;return key}
   const cost=448*896*4
   while(this.bytes+cost>this.limit){
     const old=[...this.pages].find(([,v])=>!v.refs)
     if(!old)throw Error('All pages in use')
     this.textures.remove(old[0]);this.pages.delete(old[0]);this.bytes-=old[1].cost;this.evicted++
   }
   const page=compose(fit,dye,src)
   const t=this.textures.addCanvas(key,page)
   if(!t)throw Error('Texture conflict')
   f.frames.forEach(({x,y,w,h},i)=>t.add(i,0,x,y,w,h))
   this.pages.set(key,{refs:1,cost});this.bytes+=cost;this.builds++
   return key
 }
 release(key){const v=this.pages.get(key);if(!v||!v.refs)throw Error('Unbalanced release');v.refs--}
 dispose(){for(const k of this.pages.keys())this.textures.remove(k);this.pages.clear();this.bytes=0}
}
