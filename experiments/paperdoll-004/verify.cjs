const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp')
const m=require('./cuts.json')
function check(path,sha){
 const bytes=fs.readFileSync(path)
 assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),sha,path)
 return bytes
}
;(async()=>{
 check('source.png',m.source)
 const raw=await sharp(check('cuts.png',m.atlas)).ensureAlpha().raw().toBuffer()
 assert.equal(Object.keys(m.pieces).length,9)
 for(const [name,p] of Object.entries(m.pieces)){
  const png=check('pieces/'+name+'.png',p.sha)
  const ref=await sharp(png).resize(156,156,{fit:'inside'}).ensureAlpha().raw().toBuffer()
  assert.equal(ref.length,p.w*p.h*4)
  for(let y=-1;y<=p.h;y++)for(let x=-1;x<=p.w;x++){
   const k=((p.y+y)*480+p.x+x)*4
   if(x<0||y<0||x===p.w||y===p.h)assert.equal(raw[k+3],0)
   else assert.equal(raw[k+3],ref[(y*p.w+x)*4+3])
  }
 }
 for(const fit of ['human','troll']){
  assert.equal(m.fits[fit].length,32)
  for(const a of m.fits[fit]){
   for(const name of ['guard','ranger','sage'])assert(m.pieces[name+'_'+a.view])
   const half=a.width/2+Math.abs(a.swing)*35
   assert(a.x-half>1&&a.x+half<111&&a.y+35<111)
  }
  const old=require('../paperdoll-002/manifest.json').fits[fit]
  for(const layer of ['cloth','base'])check('../paperdoll-002/'+fit+'/'+layer+'.png',old.sha[layer])
  check('../paperdoll-003/'+fit+'-arms.png',require('../paperdoll-003/gear.json').fits[fit].sha)
 }
 console.log('OK: 9 pieces, matching alpha and clear gutters, 64 mounts, unchanged base/cloth/arms')
})()
