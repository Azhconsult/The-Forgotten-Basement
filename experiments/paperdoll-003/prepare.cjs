const fs=require('node:fs'),{PNG}=require('pngjs'),sharp=require('sharp'),assert=require('node:assert/strict')
const hash=b=>require('crypto').createHash('sha256').update(b).digest('hex')
const src=fs.readFileSync('source.png'),im=PNG.sync.read(src)
const m={source:hash(src),pieces:{},fits:{}},atlas=new PNG({width:576,height:576,fill:true})
// Front, quarter, profile. Coordinates refer to the unmodified source.
const names=['steel0','steel1','steel2','leaf0','leaf1','leaf2','sun','fern','moon']
async function build(){
 fs.mkdirSync('pieces',{recursive:true})
 for(const [i,name] of names.entries()){
  const row=Math.floor(i/3),col=i%3,xb=[0,430,818,1254],yb=[0,385,713,1254]
  let l=1254,t=l,r=0,b=0
  for(let y=yb[row];y<yb[row+1];y++)for(let x=xb[col];x<xb[col+1];x++)if(im.data[4*(1254*y+x)+3]>32){
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  assert(l>xb[col]+2&&r<xb[col+1]-3&&t>yb[row]+2&&b<yb[row+1]-3)
  const crop={left:l-2,top:t-2,width:r-l+5,height:b-t+5}
  const out=await sharp(src).extract(crop).png().toBuffer()
  fs.writeFileSync('pieces/'+name+'.png',out)
  const a=PNG.sync.read(await sharp(out).resize(184,184,{fit:'inside'}).png().toBuffer())
  const x=col*192+4,y=row*192+4
  PNG.bitblt(a,atlas,0,0,a.width,a.height,x,y)
  m.pieces[name]={x,y,w:a.width,h:a.height,crop,sha:hash(out)}
 }
 const bytes=PNG.sync.write(atlas);m.atlas=hash(bytes);fs.writeFileSync('gear.png',bytes)
 for(const id of ['human','troll']){
  const large=id==='troll',base=PNG.sync.read(fs.readFileSync('../paperdoll-002/'+id+'/base.png'))
  const mask=new PNG({width:448,height:896,fill:true})
  const near=large?[[24,84],[34,35,34,32],[44,46,43,47],[61,64,68,64],[25,86],[43,45,43,41],[63,62,64,65],[74,75,77,76]]:
    [[39,73],[41,41,44,40],[50,48,55,51],[61,62,66,63],[39,73],[48,48,45,48],[58,59,57,58],[67,66,70,68]]
  const sy=large?[46,47,45,48,47,48,46,47]:[64,64,64,65,64,65,64,64]
  const frames=[]
  for(let n=0;n<32;n++){
   const d=n>>2,i=n%4,s=d<4?1:-1,back=d>=3&&d<=5,side=d===2||d===6
   const anchors=near[d].length===2?near[d]:[near[d][i]]
   const y=sy[d]+[0,-1,1,0][i],sway=[-2,0,2,0][i]
   const width=large?82:55,dx=side?(large?19:15):d===0||d===4?0:large?12:9
   const mount={x:56-s*dx,y:y-(large?6:3),width:Math.round(width*(side?.53:dx?.86:1)),length:large?53:34,trail:(side?-s*14:dx?-s*7:0)+sway}
   const pads=anchors.map(x=>({x,y,flip:x<56&&anchors.length===2||anchors.length===1&&s>0}))
   frames.push({pads,view:side?2:anchors.length===2?0:1,back,mount})
   let selected=0
   for(let v=y+3;v<=(large?83:80);v++)for(let u=0;u<112;u++){
    const k=4*((d*112+v)*448+i*112+u),[r,g,b,a]=base.data.subarray(k,k+4)
    if(a<28||!anchors.some(x=>Math.abs(u-x)<(large?21:15)))continue
    if(large?g>b*1.35&&g>=r*.86&&g>27:r>114&&g>80&&b>66){
     base.data.copy(mask.data,k,k,k+4);selected++
    }
   }
   assert(selected>10,id+' '+n)
  }
  // Filter disconnected flecks picked up from boots or the belt.
  const visited=new Uint8Array(mask.width*mask.height)
  for(let k=0;k<visited.length;k++){
   if(visited[k]||mask.data[4*k+3]===0)continue
   const q=[k];visited[k]=1
   for(let j=0;j<q.length;j++){
    const u=q[j]
    for(const z of [u-1,u+1,u-448,u+448]){
     if(!visited[z]&&mask.data[z*4+3]>0){q.push(z);visited[z]=1}
    }
   }
   if(q.length<12)for(const z of q)mask.data.fill(0,z*4,z*4+4)
  }
  const data=PNG.sync.write(mask);fs.writeFileSync(id+'-arms.png',data)
  m.fits[id]={frames,sha:hash(data)}
 }
 fs.writeFileSync('gear.json',JSON.stringify(m,null,2)+'\n')
}
build()
