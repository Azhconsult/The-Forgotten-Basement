// Extract articulated flight layers from the accepted silhouettes.
// Seams use sheet-relative units (0..270). Both pieces overlap at the shoulder.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
import sheet from '../art/bestiary/game/frames.json' with {type:'json'}
const path='migration/art/bestiary/game/'
const src=await loadImage(path+'atlas.png')
const seams={
 '010':[109,[[96,0],[96,104],[80,124],[78,149],[50,165],[0,165]],[[178,0],[178,103],[196,125],[196,147],[229,165],[270,165]]],
 '011':[119,[[91,0],[95,114],[85,133],[0,142]],[[166,0],[169,110],[185,134],[270,148]]],
 '012':[115,[[85,0],[90,111],[74,133],[73,157],[42,178],[0,181]],[[175,0],[171,111],[185,135],[186,161],[225,178],[270,187]]],
 '013':[119,[[97,0],[103,116],[87,137],[86,155],[44,175],[0,180]],[[188,0],[182,110],[197,128],[199,157],[236,175],[270,180]]],
 '110':[153,[[112,0],[112,129],[122,154],[108,201],[97,270]],[[169,0],[168,60],[193,106],[195,178],[219,270]]],
 '111':[151,[[68,0],[80,96],[128,131],[119,160],[93,226],[90,270]],[[250,0],[237,93],[228,135],[221,196],[199,270]]],
 '112':[165,[[86,0],[90,103],[107,160],[118,180],[105,229],[80,270]],[[222,0],[215,70],[195,133],[184,164],[186,231],[210,270]]]
}
const out=createCanvas(384,640),c=out.getContext('2d'),layers={}
for(const [row,[id,[base,...paths]]] of Object.entries(seams).entries()){
 const key='cen'+id,[u,v,w,h]=sheet.frames[key][0],y=90*row+2
 const sample=(p,t)=>{
  const j=p.findIndex(([x,b])=>b>t)
  if(j<0)return p.at(-1)[0]
  const [a,b]=p[j-1],[x,z]=p[j]
  return a+(x-a)*(t-b)/(z-b)
 }
 layers[key]={y,axles:paths.map(p=>[sample(p,base)*w/270,base*h/270])}
 for(let i=0;i<3;i++){
  const x=120*i+2
  c.drawImage(src,u,v,w,h,x,y,w,h)
  const frame=c.getImageData(x,y,w,h)
  for(let n=0;n<w*h;n++){
   const a=(n%w+.5)*270/w,b=(Math.floor(n/w)+.5)*270/h
   const l=sample(paths[0],b),r=sample(paths[1],b)
   if(!(i===0?a<l+6:i===1?a>r-6:a>=l&&a<=r))frame.data[4*n+3]=0
  }
  c.putImageData(frame,x,y)
 }
}
writeFileSync(path+'wings.png',out.toBuffer('image/png'))
writeFileSync(path+'wings.json',JSON.stringify(layers,null,2)+'\n')
