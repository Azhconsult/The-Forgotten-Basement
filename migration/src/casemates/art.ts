import {viewOptions} from '../view.ts'
import {cliffs} from './cliffs'
import rim from '../../art/casemates/rim/frames.json'
import thresholds from '../../art/casemates/thresholds/frames.json'
import fx from '../../art/casemates/fx/frames.json'
import manifest from '../../art/casemates/manifest.json'
import type {DungeonGeometry} from '../core'
import type {Block} from '../breakables'
import type {FloorTraps} from '../traps'
import {themeFor} from './theme'
import {stream} from '../drops'
type C=CanvasRenderingContext2D
const frames:Record<string,{rect:number[],page:number}>={...manifest.frames,...fx,...thresholds,...rim}
const pages=[new URL('../../art/casemates/atlas0.png?no-inline',import.meta.url).href,
 new URL('../../art/casemates/atlas1.png?no-inline',import.meta.url).href,
 new URL('../../art/casemates/fx/effects.png?no-inline',import.meta.url).href,
 new URL('../../art/casemates/fx/props.png?no-inline',import.meta.url).href,
 new URL('../../art/casemates/thresholds/atlas.png?no-inline',import.meta.url).href,
 new URL('../../art/casemates/thresholds/frames/masonry.png?no-inline',import.meta.url).href,
 new URL('../../art/casemates/rim/atlas.png?no-inline',import.meta.url).href,
 new URL('../../art/bestiary/game/larva.png?no-inline',import.meta.url).href,
 new URL('../../art/bestiary/game/atlas.png?no-inline',import.meta.url).href,
 new URL('../../art/bestiary/game/wings.png?no-inline',import.meta.url).href]
const phases:Record<string,string>={jar:'clay',bones:'skullPile',crate:'box',barrel:'powder'}
const widths:Record<string,number>={jar:48,bones:46,crate:56,barrel:50,stone:69,amber:69,slab:71,pier:58,urn:48,stool:53,cap:55,sac:55,pit:74}
export class CasematesArt{
 private pool:{key:string,cv:HTMLCanvasElement}[]=[]
 private last?:DungeonGeometry
 private surface?:HTMLCanvasElement
 paints=0
 private density=1
 private overview=viewOptions.overview
 private terrain=new WeakSet<HTMLCanvasElement>()
 isTerrain(cv:HTMLCanvasElement){return this.terrain.has(cv)}
 release?:(cv:HTMLCanvasElement)=>void
 setDensity(n:number){
  if(this.density===n&&viewOptions.overview===this.overview)return
  this.overview=viewOptions.overview
  this.density=n
  this.surface=undefined;this.last=undefined
  for(const entry of this.pool)this.release?.(entry.cv)
  this.pool.length=0
 }
 background(g:DungeonGeometry,warm=false){
  if(g===this.last&&this.surface)return this.surface
  const key=[g.seed,g.depth,g.id,g.form,g.type,...g.segments.map(e=>[e.cell,e.side,e.state,e.target,e.breach].join('/'))].join(':')
  let i=this.pool.findIndex(v=>v.key===key)
  let entry=i<0?undefined:this.pool.splice(i,1)[0]
  if(!entry){
   // Paint at display density once. No per-frame mip chain for the large static layer.
   const fit=this.overview&&g.cells.length>1?Math.min(960/g.width,540/g.height):1
   const density=Math.min(2,Math.max(1,this.density*fit))
   const w=Math.ceil(g.width*density),h=Math.ceil(g.height*density)
   const same=this.pool.filter(v=>v.cv.width===w&&v.cv.height===h)
   const max=g.cells.length===1?6:2
   entry=same.length>=max?same.find(v=>v.cv!==this.surface):undefined
   if(entry)this.pool.splice(this.pool.indexOf(entry),1)
   else{
    const cv=document.createElement('canvas')
    cv.width=w;cv.height=h;this.terrain.add(cv)
    entry={key,cv}
   }
   entry.key=key;this.paints++
   const ctx=entry.cv.getContext('2d')!
   ctx.setTransform(w/g.width,0,0,h/g.height,0,0)
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
   this.paint(ctx,g)
  }
  this.pool.push(entry)
  if(!warm){this.last=g;this.surface=entry.cv}
  // LRU ceiling across all room sizes. Do not evict the visible or incoming layer.
  let pixels=this.pool.reduce((n,q)=>n+q.cv.width*q.cv.height,0)
  while(pixels>16_000_000){
   const j=this.pool.findIndex(v=>v!==entry&&v.cv!==this.surface)
   if(j<0)break
   const [{cv}]=this.pool.splice(j,1)
   pixels-=cv.width*cv.height;this.release?.(cv)
  }
  return entry.cv
 }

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
  const cw=g.width/g.cols,ch=g.height/g.rows,padX=(960-cw)/2,padY=(540-ch)/2
  const ix=g.insetX||0,iy=g.insetY||0
  c.save()
  c.fillStyle='#160f1c';c.fillRect(0,0,g.width,g.height)
  c.beginPath()
  for(const z of g.zones!)c.rect(z.x+padX+ix,z.y+padY+iy,cw-2*ix,ch-2*iy)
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
   c.fillStyle=shadow;c.fillRect(z.x+padX,z.y+padY,cw,ch)
  }
  const mirror=(x:number,fn:()=>void)=>{c.save();c.translate(x,0);c.scale(-1,1);fn();c.restore()}
  const glow=(x:number,y:number,color:string,r:number)=>{
   const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00')
   c.fillStyle=a;c.fillRect(x-r,y-r,2*r,2*r)
  }
  // Sides are independent of the north/south art. Interior seams get no wall.
  for(const e of g.segments)if(e.side%2){
   const paintSide=()=>{
    // One uninterrupted strip. An actual opening takes the place of its centre.
    if(e.state==='wall'){
     stamp('side',0,e.oy+(padY?padY-22:77),116,padY?210:179)
     stamp('side',0,e.oy+222,116,192)
     stamp('side',0,e.oy+383,116,156)
    }
    else{
     stamp('side',0,e.oy+(padY?padY-22:86),116,padY?187:145)
     stamp('side',0,e.oy+341,116,132)
    }
    if(e.breach){
     c.save();c.translate(0,e.oy+285);c.rotate(-Math.PI/2)
     stamp('breach',-106,-9,212,143);c.restore()
     label('rubble',98,e.oy+334,68)
    }else if(e.target==='boss'){
     stamp(e.state==='open'?'bossSide':'bossClosed',-6,e.oy+181,119,204)
    }else if(e.state!=='wall')stamp(e.state==='open'?'sideOpen':'sideShut',0,e.oy+193,120,185)
   }
   c.save();c.beginPath();c.rect(e.ox,e.oy+padY,960,ch);c.clip()
   if(e.side===1)mirror(e.ox+960,paintSide)
   else{c.translate(e.ox,0);paintSide()}
   c.restore()
  }
  for(const e of g.segments)if(!(e.side%2)){
   const top=e.side===0
   c.save();c.beginPath();c.rect(e.ox+padX,e.oy,cw,540);c.clip();c.translate(e.ox,e.oy)
   const wall=()=>{
    if(top){
     const {rect:[u,v,w,h],page}=frames['north'+i]
     const jamb=e.state==='wall'?480:e.target==='boss'||g.type==='boss'?416:403
     // Crop the central masonry from the same lit wall, never paste a second stone panel.
     const edge=ix||padX
     const start=edge?edge-9:145
     if(i&&e.state==='wall')stamp('masonry',start,0,jamb-start,142)
     else c.drawImage(this.pages[page],u,v,w-34,h,start,0,jamb-start,164)
     if(!edge){
      c.save();c.beginPath();c.rect(0,0,165,164);c.clip();stamp('north'+i,-44,0,220,164);c.restore()
     }
    }else{
     for(let x=-15;x<480;x+=164)stamp('south'+i,x,420,202,120)
    }
   }
   wall();mirror(960,wall)
   const target=e.target,boss=target==='boss'||g.type==='boss'
   if(top){
    if(e.breach)stamp('secret',318,0,324,169)
    else if(e.state==='open'){
     if(boss)stamp('skull',392,-7,176,145)
     else stamp('topOpen',372,0,216,160)
     glow(480,95,'#fda64535',85)
    }else if(e.state==='shut'){
     if(boss)stamp('topShut',317,0,326,163)
     else if(g.type==='trial')stamp('trial',301,0,358,146)
     else stamp(target==='treasure'?'gold':'shut',407,-5,146,132)
    }
   }else if(e.breach){
    c.save();c.translate(480,540);c.rotate(Math.PI)
    stamp('breach',-117,-14,234,141);c.restore()
    label('rubble',405,456,63);label('rubble',550,456,59)
   }else if(e.state!=='wall'){
    if(target==='boss')stamp('bossSouth',391,425,178,116)
    else stamp('bottom',381,423,198,117)
    if(e.state==='shut'){
     c.save();c.beginPath();c.rect(440,455,80,40);c.clip()
     stamp('grate',428,439,104,75);c.restore()
    }
   }
   c.restore()
  }
  for(const z of g.zones!){
   const x=z.x+padX+ix,y=z.y+padY+iy,w=cw-2*ix,h=ch-2*iy
   const has=(n:number)=>g.segments.some(e=>e.side===n&&e.cell===g.cells[g.zones!.indexOf(z)])
   if(has(0)&&has(3))stamp('west'+i,x,y,220,204)
   if(has(0)&&has(1))stamp('east'+i,x+w-220,y,220,204)
   if(has(2)&&has(3))stamp('sw'+i,x,y+h-190,215,190)
   if(has(2)&&has(1))stamp('se'+i,x+w-215,y+h-190,215,190)
   if(has(2)&&has(1))glow(x+w-120,y+h-101,theme.light+'26',93)
  }
  if(g.plan?.architecture)cliffs(c,this,g.plan.architecture,g.seed)
  // The minimap carries destination symbols. Keep painted thresholds unobstructed.
  if(g.type==='treasure'||g.type==='trial'||g.type==='shop'){
   glow(480,260,g.type==='trial'?'#ad52f049':'#ffc34566',231)
   for(const x of g.type==='shop'?[330,480,630]:[480])label('pressed',x,g.type==='shop'?245:276,g.type==='shop'?80:111)

  }
  if(g.type.includes('SECRET'))for(const x of [190,770])label('violet',x,428,71)
  c.restore()
 }
 animate(c:C,g:DungeonGeometry,t:number){
  if(g.gateTicks){
   const f=g.gateTicks/16
   for(const e of g.segments)if(e.state==='open'&&!e.breach&&e.target!=='boss'&&e.side!==2){
    const x=e.ox+[480,920,480,40][e.side],y=e.oy+[68,285,487,285][e.side]
    c.save();c.globalAlpha=f
    this.label(c,'grate',x,y-(1-f)*42,e.side%2?54:88)
    c.restore()
   }
  }
  // Keep the subtle flicker centred on the torch baked into each wall section.
  const dark=g.type==='boss'||g.depth===2
  for(const e of g.segments)if(e.side===0&&!e.breach){
   const edge=g.insetX||(960-g.width/g.cols)/2,start=edge?edge-9:145
   const jamb=e.state==='wall'?480:e.target==='boss'||g.type==='boss'?416:403
   const centre=start+(jamb-start)*(dark?(e.state==='wall'?.81:.56):.78)
   for(const x of [centre,960-centre]){
    const a=24+3*Math.sin(t*7+x)
    const glow=c.createRadialGradient(e.ox+x,e.oy+47,1,e.ox+x,e.oy+47,a)
    glow.addColorStop(0,'#ffd26742');glow.addColorStop(1,'#ffb26700')
    c.save();c.fillStyle=glow;c.fillRect(e.ox+x-30,e.oy+17,60,60);c.restore()
   }
  }
 }
 volumeBoss=false
 volume?:Set<string>
 block(c:C,b:Block){
  if(this.volume?.has(b.art!))return
  const art=b.art!,phase=phases[art],damaged=b.state==='damaged'
  const key=phase?phase+(damaged?1:0):art
  const w=widths[art]??Math.round(b.radius*2.35)
  const [, ,a,h]=frames[key].rect
  const height=w*h/a
  const lift=damaged&&art==='barrel'?height-50:height*(art==='pit'?.5:.78)
  this.stamp(c,key,b.x-w/2,b.y+3-lift,w)
 }
 explosion(c:C,x:number,y:number,n:number){
  const i=n<3?0:n<8?1:n<14?2:3
  c.save()
  if(i===3)c.globalAlpha=Math.max(0,(21-n)/7)
  this.label(c,'blast'+i,x,y-10,[82,152,176,178][i])
  c.restore()
 }
 bomb(c:C,x:number,y:number,age:number){
  if(age>=69)return this.explosion(c,x,y,age-69)
  const frame=age<22?0:age<43?1:age<57?2:3
  const key='bombFuse'+frame,[,,w,h]=frames[key].rect
  c.save();c.strokeStyle=age%12<5?'#ffcd7777':'#f7844050';c.lineWidth=1.5
  c.beginPath();c.arc(x,y,88,0,Math.PI*2);c.stroke();c.restore()
  this.stamp(c,key,x-16,y+7-32*h/w-Math.max(0,12-age),32)
 }
 chest(c:C,d:import('../drops').Drop){
  const i=d.opened?3:d.opening?d.opening<9?1:2:d.locked?0:1
  this.stamp(c,'vault'+i,d.x-33,d.y-44,66)
 }
 coin(c:C,x:number,y:number,t:number){
  const frame=Math.floor(t/8)%10,key=frame<6?'mint':frame===7?'goldSpin2':'mintTurn'
  const [,,w,h]=frames[key].rect
  c.save();c.translate(x,y-7-Math.sin(t*.09)*1.6)
  if(frame>=8)c.scale(-1,1)
  this.label(c,key,0,0,29*w/h);c.restore()
 }
 debris(c:C,blocks:Block[]){
  for(const b of blocks){
   if(b.art==='pit'){this.label(c,'chasm',b.x,b.y,82);continue}
   if(b.age===undefined||b.age>=48)continue
   c.save();c.globalAlpha=Math.min(1,(48-b.age)/18)
   this.fragments(c,b,b.age)
   c.restore()
  }
 }
 private fragments(c:C,b:Block,age:number){
   const phase=phases[b.art!]
   if(age===undefined||!b.remains)return
   const barrel=b.art==='barrel'
   if(barrel&&age<12){this.label(c,'powder1',b.x,b.y-22,50);return}
   const n=barrel?age-12:age
   if(phase){
    this.label(c,phase+(n<9?2:3),b.x,b.y-(n<9?19:3),n<9?70:48)
    if(barrel&&n<21)this.explosion(c,b.x,b.y,n)
    return
   }
   this.label(c,b.remains,b.x,b.y,42)
   if(age>=20)return
   c.save();c.globalAlpha=Math.min(1,(20-age)/6)
   if(b.art==='sac')this.label(c,age<8?'swollen':'cloud',b.x,b.y-18,age<8?60:120)
   else if(b.kind==='rock')this.label(c,'masonry2',b.x,b.y-18,82)
   else for(let j=0;j<4;j++){
    const [u,v,w,h]=frames[b.remains].rect
    c.drawImage(this.pages[frames[b.remains].page],u+(j%2)*Math.floor(w/2),v+(j>>1)*Math.floor(h/2),Math.floor(w/2),Math.floor(h/2),
     b.x-10+(j-1.5)*age*1.35,b.y-8-(24+5*j)*Math.sin(Math.PI*age/20),20,17)
   }
   c.restore()
 }
 hazards(c:C,t:FloorTraps){
  const n=t.disabled?0:t.clock
  for(const q of t.tiles){
   const k=q.kind==='plate'?t.disabled||t.pressed.has(q)?'pressed':'plate':
    q.kind==='fire'?n>=128?'fire':'brazier':q.kind==='poison'?n>=128?'poison':'trace':
    q.kind==='rot'?n>=128?'bloom':'rot':n<(t.puzzle?94:74)?'flat':n<128?'warning':n<(t.puzzle?184:148)?'spikes':'retreat'
   if(t.puzzle){
    if(q.kind==='plate'){
     const lit=k==='plate',x=q.x,y=q.y
     const glow=c.createRadialGradient(x,y,8,x,y,55)
     glow.addColorStop(0,lit?'#ffc42bff':'#40eaaccc');glow.addColorStop(1,'#ffc12500')
     c.save();c.fillStyle=glow;c.fillRect(x-55,y-55,110,110)
     this.label(c,k,x,y,61)
     c.globalAlpha=lit?.62+.22*Math.sin(n*.15):.38
     c.strokeStyle=lit?'#ffe272':'#6dffba';c.lineWidth=3
     c.beginPath();c.ellipse(x,y,26,22,0,0,Math.PI*2);c.stroke()
     if(lit)this.label(c,'flame',x,y-6+3*Math.sin(n*.1),22)
     c.restore()
    }else{
     this.stamp(c,k,q.x-29,q.y-(t.active?38:25),58,t.active?61:50)
     if(k==='warning'){
      c.save();c.globalAlpha=.52+.43*Math.cos(n*.48)
      this.label(c,'flame',q.x,q.y-7,15);c.restore()
     }
    }
    continue
   }
   this.label(c,k,q.x,q.y-(k==='fire'?12:0),61)
   if(n>=74&&n<128&&q.kind!=='plate'){
    c.save();c.globalAlpha=.55+.35*Math.cos(n*.27)
    this.label(c,'flame',q.x,q.y-33,16);c.restore()
   }
  }
 }
}
