const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const {sha,sheet,stamp,dirs}=require('./pack.cjs')
async function run(){
 const meta={id:'EN04',version:'5.8.0',file:'spider.png',directions:dirs,cell:[128,112],pivot:[64,82],frames:[],sources:{},
  rows:{idle:[0,5],move:[1,2,3,4],windup:[5,6],attack:[7],hurt:[8],death:[9,10,11,12]},
  provenance:'Original EN04 art. Separate base, stride, casting and collapse sheets. Candidate for review.'}
 const atlas=createCanvas(1024,13*112),c=atlas.getContext('2d')
 const eastFile='assets/source/spider-east.png',east=await sheet(eastFile,2,2);meta.sources[eastFile]=sha(eastFile)
 for(const [k,name] of ['master','stride','cast','death'].entries()){
  const file='assets/source/spider-'+name+'.png',get=await sheet(file,4,k?8:2)
  meta.sources[file]=sha(file)
  for(let i=0;i<8;i++)for(let f=0;f<(k?4:1);f++){
   const j=k?1+(k-1)*4+f:0
   const override=i===2&&k===2;const src=override?east(f):get(k?i*4+f:i)
   const size=(j===12?50:j===11?54:j===8?55:60)
   const scale=size/Math.max(src.width,src.height)
   meta.frames.push({...stamp(c,src,i,j,src.width*scale,src.height*scale),source:override?'east':name})
  }
 }
 const file='assets/export/'+meta.file
 fs.writeFileSync(file,atlas.toBuffer('image/png'));meta.sha256=sha(file)
 fs.writeFileSync('data/spider.json',JSON.stringify(meta,null,2))
}
run()
