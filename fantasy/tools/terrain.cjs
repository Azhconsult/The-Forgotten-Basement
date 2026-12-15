const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
const {sha}=require('./pack.cjs')
async function run(){
 const meta={id:'S01',frames:[],sources:{},cell:[128,128],provenance:'Original heather terrain sheets. Independently assembled props, not a flattened room.'}
 const out=createCanvas(768,512),ctx=out.getContext('2d')
 for(const [name,n] of [['grove',16],['ruins',8]]){
  const file='assets/source/'+name+'.png',im=await loadImage(file)
  meta.sources[file]=sha(file)
  for(let i=0;i<n;i++){
   const k=meta.frames.length,row=i>>2,col=i%4
   const splits=n===8?[0,.5,1]:[0,.286,.53,.734,1]
   const xs=n===8?[0,.25,.5,.75,1]:[[0,.28,.50,.743,1],[0,.259,.50,.725,1],[0,.245,.493,.72,1],[0,.277,.469,.723,1]][row]
   const x0=Math.floor(xs[col]*im.width),y0=Math.floor(splits[row]*im.height)
   const w=Math.floor(xs[col+1]*im.width)-x0,h=Math.floor(splits[row+1]*im.height)-y0
   const c=createCanvas(w,h).getContext('2d');c.drawImage(im,-x0,-y0)
   const data=c.getImageData(0,0,w,h),a=data.data,seen=new Uint8Array(w*h)
   let best=[]
   for(let p=0;p<seen.length;p++){
    if(seen[p]||a[p*4+3]<100)continue
    const list=[p];seen[p]=1
    for(const j of list)for(const v of [j-1,j+1,j-w,j+w]){
     if(v<0||v>=seen.length||seen[v]||Math.abs(j%w-v%w)>1||a[v*4+3]<100)continue
     seen[v]=1;list.push(v)
    }
    if(list.length>best.length)best=list
   }
   let l=w,r=0,t=h,b=0
   for(const p of best){seen[p]=2;l=Math.min(l,p%w);r=Math.max(r,p%w);t=Math.min(t,p/w|0);b=Math.max(b,p/w|0)}
   for(let j=0;j<w*h;j++)a[j*4+3]=seen[j]===2?255:0
   c.putImageData(data,0,0)
   const s=[115,117,110,110,66,60,66,65,41,38,34,44,74,45,91,88,84,84,42,84,68,68,65,46][k]/Math.max(r-l,b-t)
   const width=Math.round((r-l)*s),height=Math.round((b-t)*s)
   const x=k%6*128+2,y=(k/6|0)*128+2
   ctx.imageSmoothingQuality='high';ctx.drawImage(c.canvas,l,t,r-l+1,b-t+1,x,y,width,height)
   meta.frames.push({name:['oak','fir','birch','bare','rock','stump','column','roots','heather','fern','pebbles','bramble','fence','altar','portal','arch','wall','ivy','corner','torch','shut','open','bridge','fire'][k],rect:[x,y,width,height]})
  }
 }
 const moss='assets/source/moss.png';meta.sources[moss]=sha(moss)
 const tile=createCanvas(168,168),tc=tile.getContext('2d');tc.imageSmoothingQuality='high'
 tc.drawImage(await loadImage(moss),0,0,168,168)
 for(const [name,image] of [['s01',out],['floor',tile]]){
  const path='assets/export/'+name+'.png';fs.writeFileSync(path,image.toBuffer('image/png'));meta[name]=sha(path)
 }
 fs.writeFileSync('data/region.json',JSON.stringify(meta,null,2))
}
run()
