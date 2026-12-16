const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const data=['ANIM-001','ANIM-002','ANIM-003','ANIM-004','ANIM-005','workshop'].map(id=>{
  const m=JSON.parse(read('../'+id+'/manifest.json'))
  const png=fs.readFileSync(path.join(__dirname,'..',id,'atlas.png'))
  const hash=require('node:crypto').createHash('sha256').update(png).digest('hex')
  if(hash!==m.atlas_sha256)throw Error(id+' checksum mismatch')
  if(id==='ANIM-001')Object.assign(m,{phases:['ready','bend','reach','take','up'],
    frame_ms:m.sequence.suggested_frame_ms,sequence:[0,1,2,3,1,4,0],preview_scale:1})
  return {...m,src:'data:image/png;base64,'+png.toString('base64')}
})
const html=read('index.html').replace('/*STYLE*/',()=>read('review.css')).replace('/*DATA*/',()=>JSON.stringify(data)).replace('/*PLAYER*/',()=>read('player.js'))
fs.writeFileSync(process.argv[2]||'TFB-Professions-0.1.html',html)
