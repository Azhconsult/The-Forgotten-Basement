import manifest from '../../art/casemates/manifest.json'
import type {DungeonGeometry} from '../core'
import type {Block} from '../breakables'
import type {FloorTraps} from '../traps'
import {themeFor} from './theme'
import {stream} from '../drops'
type C=CanvasRenderingContext2D
const frames:Record<string,{rect:number[],page:number}>=manifest.frames
const pages=[new URL('../../art/casemates/atlas0.png?no-inline',import.meta.url).href,
 new URL('../../art/casemates/atlas1.png?no-inline',import.meta.url).href]
export class CasematesArt{
 pages:HTMLImageElement[]=[]
 pending?:Promise<void>
 ready=false
 load(register:(im:HTMLImageElement,key:string)=>void){
  return this.pending??=Promise.all(pages.map(async(url,i)=>{
   const img=new Image()
   img.src=url
   await img.decode()
   register(img,'casemates-'+i)
   this.pages[i]=img
  })).then(()=>{this.ready=true})
 }
 stamp(c:C,key:string,x:number,y:number,w:number,h?:number){
  const {rect:[u,v,a,b],page}=frames[key]
  c.drawImage(this.pages[page],u,v,a,b,x,y,w,h??w*b/a)
 }
 label(c:C,key:string,x:number,y:number,w:number){
  const [, ,a,b]=frames[key].rect
  this.stamp(c,key,x-w/2,y-w*b/a/2,w)
 }
 // Painted once per geometry/door-state change on the existing terrain cache.
 paint(c:C,g:DungeonGeometry){
  const theme=themeFor(g)!,i=g.type==='boss'?1:theme.floor,random=stream(g.seed^317)
  const stamp=this.stamp.bind(this,c),label=this.label.bind(this,c)
  c.save()
  c.fillStyle='#160f1c';c.fillRect(0,0,g.width,g.height)
  c.beginPath()
  for(const z of g.zones!)c.rect(z.x+(g.insetX||0),z.y+(g.insetY||0),960-2*(g.insetX||0),540-2*(g.insetY||0))
  c.clip()
  // Mirror the original unoccupied paving across shared tile boundaries.
  const dx=145+random(130),dy=126+random(54)
  for(let col=-1;col<4;col++)for(let row=-1;row<4;row++){
   c.save();c.translate(dx+(col+(col&1))*592,dy+(row+(row&1))*272)
   c.scale(col&1?-1:1,row&1?-1:1)
   stamp('floor'+i,0,0,593,273);c.restore()
  }
  for(const z of g.zones!){
   const shadow=c.createRadialGradient(z.x+480,z.y+277,85,z.x+480,z.y+277,510)
   shadow.addColorStop(0,'#ffb4610c');shadow.addColorStop(1,'#130d20a0')
   c.fillStyle=shadow;c.fillRect(z.x,z.y,960,540)
  }
  const mirror=(x:number,fn:()=>void)=>{c.save();c.translate(x,0);c.scale(-1,1);fn();c.restore()}
  const glow=(x:number,y:number,color:string,r:number)=>{
   const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00')
   c.fillStyle=a;c.fillRect(x-r,y-r,2*r,2*r)
  }
  // Sides are independent of the north/south art. Interior seams get no wall.
  for(const e of g.segments)if(e.side%2){
   const paintSide=()=>{
    for(const y of [-20,146,312,478])stamp('side',0,e.oy+y,116,218)
    if(e.state!=='wall')stamp(e.state==='open'?'sideOpen':'sideShut',0,e.oy+193,120,185)
   }
   c.save();c.beginPath();c.rect(e.ox,e.oy,960,540);c.clip()
   if(e.side===1)mirror(e.ox+960,paintSide)
   else{c.translate(e.ox,0);paintSide()}
   c.restore()
  }
  for(const e of g.segments)if(!(e.side%2)){
   const top=e.side===0
   c.save();c.translate(e.ox,e.oy)
   const wall=()=>{
    if(top){
     stamp('north'+i,0,0,270,164)
     stamp('north'+i,234,0,270,164)
     stamp('north'+i,145,0,270,164)
    }else{
     for(let x=-15;x<480;x+=164)stamp('south'+i,x,420,202,120)
    }
   }
   wall();mirror(960,wall)
   const target=e.target
   if(top){
    if(e.breach)stamp('secret',318,0,324,169)
    else if(e.state==='open'){
     stamp('topOpen',372,0,216,160)
     if(target==='boss'||g.type==='boss')stamp('skull',402,-4,156,132)
     glow(480,95,'#fda64535',85)
    }else if(e.state==='shut'){
     if(g.type==='boss')stamp('topShut',317,0,326,163)
     else if(g.type==='trial')stamp('trial',301,0,358,146)
     else stamp(target==='treasure'?'gold':'shut',407,-5,146,132)
    }else if(g.type==='treasure')stamp('sun',415,-5,130,148)
    else if(g.type==='shop')stamp('coin',413,-2,134,115)
    else{
     stamp('solid',376,-3,208,122)
     if(g.type==='boss')stamp('topShut',317,0,326,163)
     else if(g.type==='trial')stamp('trial',301,0,358,146)
     else label(['cuffs','grate','chain','banner'][random(4)],480,62,54)
    }
    for(const x of i?[286,674]:[338,622])glow(x,83,'#ffa03148',120)
    if(g.type==='shop')stamp('store',232,24,202,153)
   }else if(e.state!=='wall'){
    stamp('bottom',381,423,198,117)
    if(e.state==='shut')stamp('grate',432,442,96,76)
   }
   c.restore()
  }
  for(const z of g.zones!){
   const x=z.x+(g.insetX||0),y=z.y+(g.insetY||0),w=960-2*(g.insetX||0),h=540-2*(g.insetY||0)
   const has=(n:number)=>g.segments.some(e=>e.side===n&&e.cell===g.cells[g.zones!.indexOf(z)])
   if(has(0)&&has(3))stamp('west'+i,x,y,220,204)
   if(has(0)&&has(1))stamp('east'+i,x+w-220,y,220,204)
   if(has(2)&&has(3))stamp('sw'+i,x,y+h-190,215,190)
   if(has(2)&&has(1))stamp('se'+i,x+w-215,y+h-190,215,190)
   if(has(0)&&!g.insetX&&g.type!=='boss'){
    const prop=g.type==='shop'?'books':g.type.includes('SECRET')?'crate':['cage','bed','cot','desk','shelf','roots','moss',theme.bloom][random(8)]
    if(g.type!=='start'&&g.type!=='treasure')label(prop,x+740,y+105,prop==='bed'||prop==='cot'?101:71)
   }
   if(has(2)&&has(1))glow(x+w-120,y+h-101,theme.light+'26',93)
  }
  // Destination markers stay readable even when the approach is lateral.
  for(const e of g.segments){
   const marker:Record<string,string>={boss:'skull',shop:'shop',treasure:'gold',trial:'banner'}
   if(!e.target||!marker[e.target]||(!e.side&&e.target==='boss'))continue
   const x=e.ox+[480,923,480,37][e.side],y=e.oy+[22,191,506,191][e.side]
   if(e.target==='trial')label('banner',x,y,31)
   else{
    const key=marker[e.target],{rect:[u,v,w,h],page}=frames[key]
    const mw=key==='skull'?51:43,mh=key==='shop'?39:32
    c.drawImage(this.pages[page],u+w*.295,v+h*.025,w*.41,h*(key==='shop'?.32:.27),x-mw/2,y-mh/2,mw,mh)
   }
  }
  if(g.type==='treasure'||g.type==='trial'||g.type==='shop'){
   glow(480,260,g.type==='trial'?'#ad52f049':'#ffc34566',231)
   for(const x of g.type==='shop'?[330,480,630]:[480])label('pressed',x,g.type==='shop'?245:276,g.type==='shop'?80:111)
   if(g.type==='trial')for(const x of [106,854])label('banner',x,102,62)
  }
  if(g.type.includes('SECRET'))for(const x of [190,770])label('violet',x,428,71)
  c.restore()
 }
 animate(c:C,g:DungeonGeometry,t:number){
  if(g.gateTicks){
   const f=g.gateTicks/16
   for(const e of g.segments)if(e.state==='open'){
    const x=e.ox+[480,920,480,40][e.side],y=e.oy+[68,285,487,285][e.side]
    c.save();c.globalAlpha=f
    this.label(c,'grate',x,y-(1-f)*42,e.side%2?54:88)
    c.restore()
   }
  }
  const dark=g.type==='boss'||g.depth===2
  for(const e of g.segments)if(e.side===0){
   if(g.type==='trial'||e.breach)continue
   for(const x of dark?[286,674]:[338,622]){
    const f=1+.09*Math.sin(t*9+x)+.04*Math.sin(t*15+x)
    c.save();c.globalAlpha=.48+.16*Math.sin(t*7+x)
    this.stamp(c,'flame',e.ox+x-14,e.oy+51-34*f,28,34*f);c.restore()
   }
  }
 }
 block(c:C,b:Block){
  const w=b.art==='pit'?84:b.art==='urn'?78:b.art==='stool'?75:Math.round(b.radius*3.23)
  const [, ,a,h]=frames[b.art!].rect
  this.stamp(c,b.art!,b.x-w/2,b.y+3-h/a*w*(b.art==='pit'?.5:.78),w)
 }
 debris(c:C,blocks:Block[]){
  for(const b of blocks){
   if(b.state==='damaged')this.label(c,b.remains!,b.x+10,b.y+5,35)
   if(b.age===undefined||!b.remains)continue
   const age=b.age
   this.label(c,b.remains,b.x,b.y,50)
   if(age>=20)continue
   const key=b.art==='barrel'?age<12?'fuse':'burst':b.art==='sac'?age<8?'swollen':'cloud':b.remains
   const size=key==='burst'?167:key==='cloud'?120:60
   c.save();c.globalAlpha=Math.min(1,(20-age)/6);this.label(c,key,b.x,b.y-18-Math.sin(age*.157)*15,size);c.restore()
  }
 }
 hazards(c:C,t:FloorTraps){
  const n=t.disabled?0:t.clock
  for(const q of t.tiles){
   const k=q.kind==='plate'?t.disabled?'pressed':'plate':
    q.kind==='fire'?n>=128?'fire':'brazier':q.kind==='poison'?n>=128?'poison':'trace':
    q.kind==='rot'?n>=128?'bloom':'rot':n<74?'flat':n<128?'warning':n<148?'spikes':'retreat'
   this.label(c,k,q.x,q.y-(k==='fire'?12:0),69)
   if(n>=74&&n<128&&q.kind!=='plate'){
    c.save();c.globalAlpha=.55+.35*Math.cos(n*.27)
    this.label(c,'flame',q.x,q.y-33,16);c.restore()
   }
  }
 }
}
