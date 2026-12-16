const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {PNG}=require('pngjs'),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const specs=require('./actions.cjs')
let total=0
for(const [id,s] of Object.entries(specs)){
  const read=f=>fs.readFileSync(path.join(__dirname,'..',id,f))
  const m=JSON.parse(read('manifest.json')),a=JSON.parse(read('atlas.json'))
  const atlas=PNG.sync.read(read('atlas.png')),[w,h]=m.cell
  assert.equal(hash(read('source.png')),m.source_sha256)
  assert.equal(hash(read('atlas.png')),m.atlas_sha256)
  const n=s.names?9:8*s.phases.length
  assert.equal(Object.keys(a.frames).length,n)
  assert.equal(new Set(Object.values(m.frames)).size,n)
  if(!s.names){
    assert.deepEqual(m.directions,['S','SE','E','NE','N','NW','W','SW'])
    assert.equal(new Set(m.sequence).size,s.phases.length)
    for(const i of m.sequence)assert(m.frame_ms[i]>0)
    if(s.touch){
      assert.equal(m.sequence.filter(i=>i===m.event.phase).length,1)
      for(const d of m.directions) {
        const {x,y}=m.contact_offsets[d]
        assert(Math.abs(x)<w/2&&y+m.foot_anchor[1]<h)
      }
    }
  }
  for(const [key,entry] of Object.entries(a.frames)){
    const bytes=read('frames/'+key+'.png')
    assert.equal(hash(bytes),m.frames[key])
    const f=PNG.sync.read(bytes), {x,y}=entry.frame
    assert.deepEqual([f.width,f.height],[w,h])
    const c=new PNG({width:w,height:h})
    PNG.bitblt(atlas,c,x,y,w,h,0,0)
    assert(f.data.equals(c.data),key)
    for(let i=0;i<w*h;i++)if(i%w===0||i%w===w-1||i<w||i>=w*(h-1))assert.equal(f.data[4*i+3],0,key)
    total++
  }
  console.log(id,n,'OK')
}
assert.equal(total,161)
console.log(total,'frames: hashes, transparent edges and RGBA round-trip OK')
