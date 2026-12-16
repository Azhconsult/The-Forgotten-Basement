const fs = require('node:fs'), path = require('node:path')
const {createHash}=require('node:crypto'), assert=require('node:assert/strict')
const {PNG}=require('pngjs'), specs=require('./actions.cjs')
const hash=b=>createHash('sha256').update(b).digest('hex')
const directions=['S','SE','E','NE','N','NW','W','SW']
const blank=(width,height)=>new PNG({width,height,fill:true})
function bounds(image,x0,y0,x1,y1) {
  let l=x1,t=y1,r=x0,b=y0,count=0
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++) {
    if(image.data[4*(image.width*y+x)+3]<28)continue
    l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);count++
  }
  assert(count>500 && l>x0+2 && r<x1-2 && t>y0+2 && b<y1-2,'bad source gutter')
  return [l-2,t-2,r-l+4,b-t+4]
}
for(const [id,s] of Object.entries(specs)){
  const dir=path.join(__dirname,'..',id), props=!!s.names
  const source=fs.readFileSync(path.join(dir,'source.png')),im=PNG.sync.read(source)
  const [w,h]=props?[344,344]:[208,228], ax=w/2, ay=props?h/2:206
  const rows=s.ys.length-1,cols=s.xs.length-1,atlas=blank(w*cols,h*rows)
  assert.deepEqual([im.width,im.height],[s.xs.at(-1),s.ys.at(-1)])
  const frames={}, checks={}, bindings={}, sequence=s.sequence??Array.from({length:cols},(_,i)=>i)
  const save=(file,data)=>fs.writeFileSync(path.join(dir,file),data)
  const json=(file,data)=>save(file,JSON.stringify(data,null,2)+'\n')
  fs.mkdirSync(path.join(dir,'frames'),{recursive:true})
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const d=directions[j],key=props?s.names[j*cols+i]:s.name+'_'+d+'_'+String(i).padStart(2,'0')
    const [x,y,cw,ch]=bounds(im,s.xs[i],s.ys[j],s.xs[i+1],s.ys[j+1])
    const fx=s.footX?.[j][i]??x+Math.floor(cw/2),fy=s.ground?.[j]??y+Math.floor(ch/2)
    const dx=ax+x-fx,dy=ay+y-fy
    assert(dx>=1&&dy>=1&&dx+cw<w&&dy+ch<h,key+' overflow')
    const frame=blank(w,h)
    PNG.bitblt(im,frame,x,y,cw,ch,dx,dy)
    const bytes=PNG.sync.write(frame)
    save('frames/'+key+'.png',bytes);checks[key]=hash(bytes)
    PNG.bitblt(frame,atlas,0,0,w,h,i*w,j*h)
    frames[key]={frame:{x:i*w,y:j*h,w,h},rotated:false,trimmed:false,
      spriteSourceSize:{x:0,y:0,w,h},sourceSize:{w,h},anchor:{x:ax/w,y:ay/h}}
    if(s.touch&&i===s.event.phase)bindings[d]={x:s.touch[j][0]-fx,y:s.touch[j][1]-fy}
  }
  const bytes=PNG.sync.write(atlas)
  save('atlas.png',bytes)
  json('atlas.json',{frames,meta:{image:'atlas.png',size:{w:atlas.width,h:atlas.height},format:'RGBA8888',scale:'1'}})
  json('manifest.json',{id,status:'AWAITING_USER_REVIEW',cell:[w,h],source_size:[im.width,im.height],
    source_sha256:hash(source),atlas_sha256:hash(bytes),frames:checks,
    ...(props?{order:s.names,pivot:[ax,ay]}:{action:s.name,directions,foot_anchor:[ax,ay],phases:s.phases,
      frame_ms:s.durations,sequence,event:s.event,contact_offsets:bindings,preview_scale:s.scale,held_item:'baked'})})
  console.log(id,Object.keys(checks).length,hash(bytes))
}
