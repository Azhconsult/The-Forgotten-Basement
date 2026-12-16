const assert=require('node:assert/strict'),fs=require('node:fs'),{PNG}=require('pngjs')
const m=require('./gear.json')
function check(file,sha){
 const bytes=fs.readFileSync(file)
 assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),sha)
 return PNG.sync.read(bytes)
}
check('source.png',m.source)
const atlas=check('gear.png',m.atlas)
assert.equal(Object.keys(m.pieces).length,9)
for(const [id,p] of Object.entries(m.pieces)){
 const orig=check('pieces/'+id+'.png',p.sha)
 assert.equal(orig.width,p.crop.width);assert.equal(orig.height,p.crop.height)
 const {x,y,w,h}=p
 let pixels=0
 for(let j=y-1;j<=y+h;j++)for(let i=x-1;i<=x+w;i++){
  const alpha=atlas.data[4*(j*atlas.width+i)+3]
  if(j===y-1||j===y+h||i===x-1||i===x+w)assert.equal(alpha,0)
  if(alpha>128)pixels++
 }
 assert(pixels>1000)
}
const old=require('../paperdoll-002/manifest.json')
for(const [id,f] of Object.entries(m.fits)){
 assert.equal(f.frames.length,32)
 const arms=check(id+'-arms.png',f.sha)
 const base=check('../paperdoll-002/'+id+'/base.png',old.fits[id].sha.base)
 check('../paperdoll-002/'+id+'/cloth.png',old.fits[id].sha.cloth)
 for(let n=0;n<32;n++){
  let pixels=0
  for(let y=0;y<112;y++)for(let x=0;x<112;x++){
    const k=4*((112*(n>>2)+y)*448+112*(n%4)+x)
    if(arms.data[k+3]){
     assert.equal(arms.data.readUInt32LE(k),base.data.readUInt32LE(k))
     pixels++
    }
  }
  assert(pixels>10,id+' '+n)
  const {mount,pads}=f.frames[n]
  assert(mount.y+mount.length*1.04<111)
  assert(pads.length>0)
 }
}
console.log('OK: 9 items, atlas gutters, 64 arm masks, 64 mounts, unchanged body and cloth SHA')
