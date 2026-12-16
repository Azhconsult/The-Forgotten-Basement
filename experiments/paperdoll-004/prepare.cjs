const fs=require('node:fs'),sharp=require('sharp'),assert=require('node:assert/strict')
const hash=b=>require('crypto').createHash('sha256').update(b).digest('hex')
;(async()=>{
 const src=fs.readFileSync('source.png'),{data,info}=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const m={source:hash(src),pieces:{},fits:{}},parts=[]
 fs.mkdirSync('pieces',{recursive:true})
 for(const [j,id] of ['guard','ranger','sage'].entries())for(const [i,view] of ['front','side','back'].entries()){
  const X=[0,462,830,1295],Y=[0,350,697,1214]
  let l=1295,t=l,r=0,b=0
  for(let y=Y[j];y<Y[j+1];y++)for(let x=X[i];x<X[i+1];x++)if(data[(y*info.width+x)*4+3]>35){
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  assert(l>X[i]+2&&r<X[i+1]-3&&t>Y[j]+2&&b<Y[j+1]-3)
  const crop={left:l-2,top:t-2,width:r-l+5,height:b-t+5},key=id+'_'+view
  const png=await sharp(src).extract(crop).png().toBuffer()
  fs.writeFileSync('pieces/'+key+'.png',png)
  const {data:input,info:sz}=await sharp(png).resize(156,156,{fit:'inside'}).png().toBuffer({resolveWithObject:true})
  const x=i*160+2,y=j*160+2
  parts.push({input,left:x,top:y})
  m.pieces[key]={x,y,w:sz.width,h:sz.height,crop,sha:hash(png)}
 }
 const atlas=await sharp({create:{width:480,height:480,channels:4,background:'#00000000'}}).composite(parts).png().toBuffer()
 fs.writeFileSync('cuts.png',atlas);m.atlas=hash(atlas)
 for(const id of ['human','troll']){
  const big=id==='troll',frames=[]
  for(let d=0;d<8;d++)for(let i=0;i<4;i++){
   const side=d===2||d===6
   frames.push({x:(big?[56,57,51,50,56,60,61,55]:[56,56,53,52,56,59,59,55])[d]+[0,-1,1,0][i],
    y:(big?[64,64,64,62,61,62,64,64]:[70,70,69,69,68,69,69,70])[d]+[0,-1,0,-1][i],
    view:side?'side':d>=3&&d<=5?'back':'front',flip:d===2,
    width:(big?58:36)*(side?.81:1),swing:[-.07,.01,.07,-.01][i]})
  }
  m.fits[id]=frames
 }
 fs.writeFileSync('cuts.json',JSON.stringify(m,null,2)+'\n')
})()
