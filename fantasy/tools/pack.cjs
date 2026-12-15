// Pack transparent, evenly spaced authored poses. Nearest grid with area sampling.
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path')
process.chdir(path.join(__dirname,'..'))
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const dirs=['N','NE','E','SE','S','SW','W','NW']
async function sheet(file,columns,rows,clean=false){
 const im=await loadImage(file),ctx=createCanvas(im.width,im.height).getContext('2d')
 ctx.drawImage(im,0,0)
 return index=>{
  const w=Math.floor(im.width/columns),h=Math.floor(im.height/rows)
  const data=ctx.getImageData(index%columns*w,Math.floor(index/columns)*h,w,h).data
  // Reject stray pixels and fragments belonging to adjacent cells.
  if(clean){
   const flags=new Uint8Array(w*h);let best=[]
   for(let p=0;p<flags.length;p++){
    if(flags[p]||data[p*4+3]<120)continue
    const queue=[p];flags[p]=1
    for(const k of queue)for(const q of [k-1,k+1,k-w,k+w]){
     if(q<0||q>=flags.length||flags[q]||Math.abs(q%w-k%w)>1||data[q*4+3]<120)continue
     flags[q]=1;queue.push(q)
    }
    if(queue.length>best.length)best=queue
   }
   for(const p of best)flags[p]=2
   for(let p=0;p<flags.length;p++)if(flags[p]!==2)data[p*4+3]=0
  }
  let left=w,right=0,top=h,bottom=0
  for(let i=0;i<w*h;i++)if(data[i*4+3]>150){
   const x=i%w,y=Math.floor(i/w)
   left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
  }
  return {data,w,left,top,width:right+1-left,height:bottom+1-top}
 }
}
function stamp(c,src,i,j,width,height){
 const {data,w,left,top}=src
 const cols=Math.round(width/2),rows=Math.round(height/2)
 const x0=64-cols,y0=82-2*rows
 if(x0<3||y0<3||rows<5)throw Error([i,j,x0,y0])
 const pixels=[]
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const rgb=[0,0,0];let alpha=0,n=0
  for(let v=Math.floor(y*src.height/rows);v<Math.floor((y+1)*src.height/rows);v++)
   for(let u=Math.floor(x*src.width/cols);u<Math.floor((x+1)*src.width/cols);u++){
    const p=((top+v)*w+left+u)*4,a=data[p+3]/255
    n++;alpha+=a;for(let k=0;k<3;k++)rgb[k]+=a*data[p+k]
   }
  if(alpha<n*.44)continue
  const color=rgb.map(v=>Math.max(0,Math.min(255,Math.round((v/alpha*1.08-10)/8)*8)))
  pixels.push([i*128+x0+x*2,j*112+y0+y*2,'rgb('+color.join(',')+')'])
 }
 c.fillStyle='#1e1716'
 for(const [x,y] of pixels)c.fillRect(x-2,y-2,6,6)
 for(const [x,y,color] of pixels){c.fillStyle=color;c.fillRect(x,y,2,2)}
 return {direction:dirs[i],cell:[i,j],bounds:[x0-2,y0-2,128-x0+2,84]}
}
async function wolf(){
 const atlas=createCanvas(1024,448),ctx=atlas.getContext('2d')
 const manifest={id:'EN02',version:'5.6.4',file:'wolf-extra.png',cell:[128,112],pivot:[64,82],directions:dirs,
  sources:{},frames:[],idle:[[0,.32],[17,.18],[18,.24],[17,.16],[0,.44]],hurt:[[19,.067],[20,.083]],
  provenance:'Two independently drawn sheets based on wolf-stand-source. Candidate for review.'}
 for(const [k,name] of ['wolf-flinch','wolf-breath'].entries()){
  const file='assets/source/'+name+'.png',get=await sheet(file,4,4)
  manifest.sources[file]=sha(file)
  for(let i=0;i<16;i++){
   const j=i%8,r=k+(i>=8?2:0),src=get(i)
   const size=[76,74,80,62,72,62,80,74][j]
   const scale=size/Math.max(src.width,src.height)
   const f=stamp(ctx,src,j,r,src.width*scale,src.height*scale)
   manifest.frames.push({...f,row:r+17})
  }
 }
 const file='assets/export/'+manifest.file
 fs.writeFileSync(file,atlas.toBuffer('image/png'));manifest.sha256=sha(file)
 fs.writeFileSync('data/wolf-extra.json',JSON.stringify(manifest,null,2))
}
if(require.main===module)wolf()
module.exports={sha,sheet,stamp,dirs}
