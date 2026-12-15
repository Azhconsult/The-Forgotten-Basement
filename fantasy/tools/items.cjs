// Rebuild the atlas and a strict catalog subset without rewriting the research data.
const {loadImage,createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('node:assert/strict')
process.chdir(require('path').join(__dirname,'..'))
const cfg=name=>JSON.parse(fs.readFileSync('../docs/fantasy/data/'+name+'.json'))
const {itemIds,baseResourceIds}=cfg('vertical-slice-tests').scope
const lens={id:'IT-901',name:'Око дозорного',category:'artifact_passive',rarity:'uncommon',designEffect:'Показывает здоровье противников',implementationStatus:'candidate',stackRule:'unique_per_run',pools:[]}
for(const f of ['items-draft','items-expansion-draft'])assert(!JSON.stringify(cfg(f)).includes(lens.id))
const entries=[...cfg('items-draft').items.filter(i=>itemIds.includes(i.id)),...cfg('trinkets-consumables-draft').potions.filter(i=>baseResourceIds.includes(i.id)),lens]
assert.equal(entries.length,19)
const cells=entries.map(i=>i.id).filter(k=>!['IT-011','IT-012','IT-013','IT-016'].includes(k)).concat('firefly')
assert.equal(cells.length,16)
async function pack(){
 const im=await loadImage('assets/source/items.png')
 assert.equal(im.width,1261);assert.equal(im.height,1247)
 const c=createCanvas(256,256),g=c.getContext('2d')
 g.imageSmoothingQuality='high'
 const X=[0,315,630,941,1261],Y=[0,324,619,916,1247]
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const w=X[i+1]-X[i],h=Y[j+1]-Y[j],f=61/Math.max(w,h)
  g.drawImage(im,X[i],Y[j],w,h,i*64+32-w*f/2,j*64+32-h*f/2,w*f,h*f)
 }
 fs.writeFileSync('assets/export/relics.png',c.toBuffer('image/png'))
 fs.writeFileSync('data/relics.json',JSON.stringify({entries,cells,gear:{'IT-011':'boots','IT-012':'vest','IT-013':'crown','IT-016':'bracers'}},null,2)+'\n')
}
pack()
const data=cfg('room-loot-quality-expanded')
const pool=data.permanent.filter(x=>itemIds.includes(x.id))
assert.equal(pool.length,16)
const rows=Object.fromEntries(['treasure','boss','shop'].map(k=>[k,data.probabilitiesPercent.permanent[k][0]]))
fs.writeFileSync('data/loot.json',JSON.stringify({pool,rows,prices:data.policy.shopPriceByQuality},null,2)+'\n')
