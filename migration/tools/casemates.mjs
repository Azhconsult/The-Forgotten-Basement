// Source pixels are immutable. Coordinates for room fragments use the 960×540 game viewport.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {readdirSync,mkdirSync,writeFileSync} from 'node:fs'
const root='docs/fantasy/concepts/prison-f01/',out='migration/art/casemates/'
const sources={},sprites=[]
for(const name of readdirSync(root))sources[name.split('_')[0]]=await loadImage(root+name)
mkdirSync(out+'sprites',{recursive:true})
function cut(name,id,x,y,w,h,fade=[0,0,0,0],scale=1){
 const s=sources[id],u=s.width/(id.startsWith('C')?960:s.width),v=s.height/(id.startsWith('C')?540:s.height)
 const W=Math.round(w*u),H=Math.round(h*v),raw=createCanvas(W,H),c=raw.getContext('2d')
 c.drawImage(s,Math.round(x*u),Math.round(y*v),W,H,0,0,W,H)
 if(fade.some(Boolean)){
  const px=c.getImageData(0,0,W,H),[l,t,r,b]=fade.map(a=>a*1.75)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)px.data[(j*W+i)*4+3]*=Math.min(1,l?(i+.5)/l:1,t?(j+.5)/t:1,r?(W-i-.5)/r:1,b?(H-j-.5)/b:1)
  c.putImageData(px,0,0)
 }
 writeFileSync(out+'sprites/'+name+'.png',raw.toBuffer('image/png'))
 sprites.push({name,id,source:[x,y,w,h],raw,w:Math.round(W*scale),h:Math.round(H*scale)})
}
function sheet(id,cols,rows,names){
 names.split(' ').forEach((name,i)=>{
  const k=Math.floor(i/(cols.length-1)),j=i%(cols.length-1)
  cut(name,id,cols[j],rows[k],cols[j+1]-cols[j],rows[k+1]-rows[k])
 })
}
sheet('LHS01',[0,350,701,1051,1402],[0,224,435,639,868,1122],
 'caps stems crate planks bones ribs urn shards stool splinters stone rubble jar pottery amber crystals slab chunks pier column')
sheet('E01',[0,est(178), est(319), est(475), est(639),1402],[0,284,579,867,1122],
 'torch flame chain cuffs ring grate cage bed cot books desk seat shelf banner lever citrus violet tan roots moss')
function est(n){return Math.round(n*1402/800)}
// Irregular spacing of the second and third rows of E01.
sheet('T01',[0,262,504,745,987,1247],[0,282,537,770,983,1261],
 'flat warning spikes retreat pit trench elbow barrel fuse burst ash sac swollen husk cloud sap dry poison trace rot bloom plate pressed fire brazier')
for(const [name,x,y,w,h] of [
 ['paving',6,32,315,229],['wall',326,26,469,235],['inside',809,13,245,249],['outside',1071,22,203,251],['parapet',1281,137,322,124],['flank',1605,4,154,275],
 ['arch',10,310,280,275],['shut',295,310,270,275],['skull',569,272,337,313],['gold',911,305,272,280],['shop',1190,305,277,280],['lock',1481,310,285,275],
 ['solid',416,615,459,260],['breach',900,615,460,265]
])cut(name,'AD01',x,y,w,h)
for(const [i,id] of ['C01','C07'].entries()){
 cut('floor'+i,id,184,158,592,272)
 cut('west'+i,id,0,0,220,204,[0,0,28,30])
 cut('east'+i,id,740,0,220,204,[28,0,0,30])
 cut('sw'+i,id,0,350,215,190,[0,44,28,0])
 cut('se'+i,id,745,350,215,190,[28,44,0,0])
 cut('north'+i,id,145,0,270,164,[17,0,19,45])
 cut('south'+i,id,190,420,202,120,[14,59,18,0])
}
cut('side','C08',0,165,116,218,[0,23,48,23])
cut('sideOpen','C01',0,169,121,185,[0,18,40,18])
cut('sideShut','C05',0,153,112,208,[0,25,32,22])
cut('topOpen','C01',372,0,216,160,[25,0,25,40])
cut('topShut','C07',317,0,326,174,[25,0,25,39])
cut('trial','C05',300,0,358,146,[22,0,22,22])
cut('bottom','C01',381,423,198,117,[24,24,24,0])
cut('altar','C05',339,158,292,222,[34,43,34,41])
cut('store','C06',594,104,235,185,[28,39,23,25])
cut('secret','C08',304,0,351,192,[26,0,26,26])
cut('sun','C06',165,13,154,183,[16,0,16,24])
cut('coin','C06',647,10,153,130,[17,0,17,16])
const frames={},packed=sprites.sort((a,b)=>b.h-a.h)
for(let page=0;page<2;page++){
const batch=packed.filter(f=>Number(!f.id.startsWith('C'))===page)
let x=2,y=2,step=0
for(const f of batch){
 if(x+f.w+2>3072){x=2;y+=step+4;step=0}
 frames[f.name]={page,rect:[x,y,f.w,f.h],sheet:f.id,source:f.source}
 x+=f.w+4;step=Math.max(step,f.h)
}
const atlas=createCanvas(3072,y+step+2),c=atlas.getContext('2d')
for(const f of batch)c.drawImage(f.raw,...frames[f.name].rect)
writeFileSync(out+'atlas'+page+'.png',atlas.toBuffer('image/png'))
console.log(batch.length,atlas.width,atlas.height)
}
writeFileSync(out+'manifest.json',JSON.stringify({frames,cycles:{spikes:['flat','warning','spikes','retreat'],barrel:['barrel','fuse','burst','ash'],sac:['sac','swollen','cloud','husk'],plate:['plate','pressed'],fire:['brazier','fire'],poison:['trace','poison']}},null,1)+'\n')

