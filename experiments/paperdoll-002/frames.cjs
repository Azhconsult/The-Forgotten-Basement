const fs=require('node:fs'),{PNG}=require('pngjs'),assert=require('node:assert/strict'),m=require('./manifest.json')
const sha=b=>require('crypto').createHash('sha256').update(b).digest('hex')
fs.mkdirSync('frames',{recursive:true})
for(const [id,fit] of Object.entries(m.fits)){
 for(const [name,hash] of Object.entries(fit.sha)){
   const bytes=fs.readFileSync(id+'/'+name+'.png');assert.equal(sha(bytes),hash)
   if(name==='source')continue
   const atlas=PNG.sync.read(bytes),seen=new Set()
   for(const [i,{x,y,w,h}] of fit.frames.entries()){
     const f=new PNG({width:w,height:h})
     PNG.bitblt(atlas,f,x,y,w,h,0,0)
     for(let k=0;k<w*h;k++)if(k%w===0||k%w===w-1||k<w||k>=w*(h-1))assert(f.data[k*4+3]<25,id+' '+i)
     const png=PNG.sync.write(f);seen.add(sha(png))
     assert(PNG.sync.read(png).data.equals(f.data))
     fs.writeFileSync('frames/'+[id,name,m.directions[i>>2],i%4].join('_')+'.png',png)
   }
   assert.equal(seen.size,32);console.log(id,name,seen.size)
 }
}
