const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const {sha,sheet,stamp,dirs}=require('./pack.cjs')
async function actor(id,name,action){
 const meta={id,version:'5.9.0',file:name+'.png',directions:dirs,cell:[128,112],pivot:[64,82],frames:[],sources:{},
  rows:{idle:[4],move:[0,1,2,3],windup:[5,6],attack:[7],hurt:[8],death:[8,9,10,11]},
  provenance:'Original frame sheets. Candidate for review.'}
 const atlas=createCanvas(1024,12*112),c=atlas.getContext('2d')
 for(const [k,type] of ['stride',action,'death'].entries()){
  const file='assets/source/'+name+'-'+type+'.png',get=await sheet(file,4,8,true)
  meta.sources[file]=sha(file)
  for(let i=0;i<8;i++)for(let f=0;f<4;f++){
   const j=k*4+f,src=get(i*4+f)
   const size=i%4===2||j>=10?84:i%2?77:74
   const scale=name==='archer'?Math.min(76/src.height, (j>=9?82:88)/src.width,j>=9?.39:1):Math.min(76/src.height,size/Math.max(src.width,src.height))
   meta.frames.push({...stamp(c,src,i,j,src.width*scale,src.height*scale),source:type})
  }
 }
 const file='assets/export/'+meta.file
 fs.writeFileSync(file,atlas.toBuffer('image/png'));meta.sha256=sha(file)
 fs.writeFileSync('data/'+name+'.json',JSON.stringify(meta,null,2))
}
actor('EN01','boar','charge')
actor('EN03','archer','shot')
