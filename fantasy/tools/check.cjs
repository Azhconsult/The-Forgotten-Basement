const {loadImage,createCanvas}=require('@napi-rs/canvas')
const fs=require('fs'),assert=require('node:assert/strict')
const {sha}=require('./pack.cjs')
async function check(file){
 const m=JSON.parse(fs.readFileSync('data/'+file+'.json')),png='assets/export/'+(m.file||m.atlas)
 if(m.sha256)assert.equal(sha(png),m.sha256)
 for(const [src,hash] of Object.entries(m.sources))assert.equal(sha(src.includes('/')?src:'assets/source/wolf-'+src+'-source.png'),hash)
 const im=await loadImage(png),[w,h]=m.cell
 assert.deepEqual(m.pivot,[64,82]);assert.equal(im.width,8*w);assert.equal(im.height,m.frames.length/8*h)
 const c=createCanvas(im.width,im.height).getContext('2d');c.drawImage(im,0,0)
 const cells=new Set()
 for(const f of m.frames){
  const [col,row]=f.cell,key=col+','+row
  assert(!cells.has(key)&&col>=0&&col<8&&row>=0&&row*h<im.height,key);cells.add(key)
  assert.equal(f.direction,m.directions[col])
  const pixels=c.getImageData(col*w,row*h,w,h).data
  let area=0,base=0
  for(let k=0;k<w*h;k++)if(pixels[k*4+3]){
   assert(k%w>0&&k%w<w-1&&k>=w&&k<w*(h-1),key);area++;base=Math.floor(k/w)
  }
  assert(area>350&&Math.abs(base-82)<20,key+' ground '+base)
 }
 console.log(file,cells.size,'poses OK')
}
Promise.all(['wolf-art-manifest','wolf-extra','spider','boar','archer'].map(check))
