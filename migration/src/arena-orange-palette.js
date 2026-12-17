// Recolor only the adult and emerging cap masks. Keep alpha, dark outlines
// and near-white highlights; boost midtone chroma toward the keeper's orange.
export function orangeCapPixel(r,g,b){
 const hi=Math.max(r,g,b)/255,lo=Math.min(r,g,b)/255,l=(hi+lo)/2,d=hi-lo
 if(l<.10||l>.94)return [r,g,b]
 const sat=d/(1-Math.abs(2*l-1))
 const edge=Math.min(1,(l-.10)/.10,(.94-l)/.12)
 const vivid=Math.max(sat,.94*edge),h=(24+18*Math.max(0,(l-.46)/.48))/60
 const light=Math.min(.94,l+.045*edge)
 const chroma=(1-Math.abs(2*light-1))*vivid,x=chroma*(1-Math.abs(h%2-1)),m=light-chroma/2
 return [chroma+m,x+m,m].map(v=>Math.round(v*255))
}
export function orangeBudAtlas(source,makeCanvas=()=>document.createElement('canvas')){
 const canvas=makeCanvas();canvas.width=source.width;canvas.height=source.height
 const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(source,0,0)
 for(const x of [0,544]){
  const tile=c.getImageData(x,192,64,64),p=tile.data
  for(let i=0;i<p.length;i+=4)if(p[i+3]){
   const rgb=orangeCapPixel(p[i],p[i+1],p[i+2])
   p[i]=rgb[0];p[i+1]=rgb[1];p[i+2]=rgb[2]
  }
  c.putImageData(tile,x,192)
 }
 return canvas
}
