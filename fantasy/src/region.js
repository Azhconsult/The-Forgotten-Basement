// ART-001 v3 composition, independent ground, edge, door, vegetation and obstacle layers.
const Heath=(()=>{
 const props=new Image(),grass=new Image(),tiles=new Map(REGION.frames.map(f=>[f.name,f.rect]))
 props.src='data:image/png;'+'base64,'+REGION_PNG;grass.src='data:image/png;'+'base64,'+FLOOR_PNG
 const ready=()=>props.complete&&grass.complete&&props.naturalWidth===768&&grass.naturalWidth===168
 const layers=new Map()
 const plans=[
  [['rock',347,226,32],['stump',606,352,29],['column',270,390,24],['rock',719,193,31]],
  [['column',337,335,25],['stump',630,220,31],['rock',674,410,32],['rock',214,157,30]],
  [['rock',337,221,33],['column',635,354,25],['stump',186,328,29],['rock',708,184,30]]
 ]
 function prop(c,id,x,y,size,angle=0){
  const [u,v,w,h]=tiles.get(id),s=size/Math.max(w,h)
  c.save();c.translate(Math.round(x),Math.round(y));if(angle)c.rotate(angle)
  c.drawImage(props,u,v,w,h,Math.round(-w*s/2),Math.round(-h*s/2),Math.round(w*s),Math.round(h*s));c.restore()
 }
 function paint(layout,open){
  const cv=document.createElement('canvas');cv.width=960;cv.height=540
  const c=cv.getContext('2d');c.imageSmoothingEnabled=false
  let seed=3492+layout
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  c.fillStyle='#181b15';c.fillRect(0,0,960,540)
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   c.save();c.translate(i*336,j*336);if(i%2){c.translate(336,0);c.scale(-1,1)}if(j){c.translate(0,336);c.scale(1,-1)}
   c.drawImage(grass,0,0,336,336);c.restore()
  }
  c.fillStyle='#18252352';c.fillRect(0,0,960,540)
  // Two crossing, irregular banks of earth. Small chips soften the grass boundary.
  for(let y=42;y<508;y+=4)for(let x=40;x<921;x+=4){
   const dx=Math.abs(x-477-26*Math.sin(y*.018+layout)),dy=Math.abs(y-272-23*Math.sin(x*.013+layout))
   const dist=Math.min(dx,dy)+random()*20-10+6*Math.cos(x*.17+y*.1)
   if(dist>78)continue
   c.globalAlpha=Math.max(0,Math.min(.83,(79-dist)*.018))
   c.fillStyle=['#856745','#846443','#745738','#916d49','#856344'][Math.floor(random()*5)]
   c.fillRect(x,y,4,4)
  }
  c.globalAlpha=1
  for(let i=0;i<140;i++){
   const x=random()*840+60,y=75+random()*391
   if(Math.abs(x-480)>118&&Math.abs(y-274)>82)prop(c,i%3===0?'pebbles':'fern',x,y,9+random()*15)
  }
  const shade=c.createRadialGradient(488,250,104,475,270,515)
  shade.addColorStop(0,'#ffd58c08');shade.addColorStop(.72,'#18101d30');shade.addColorStop(1,'#0e1114b0')
  c.fillStyle=shade;c.fillRect(0,0,960,540)
  for(let i=0;i<11;i++){
   const x=70+i*82
   for(const y of [26,516])prop(c,i===2||i===8?'torch':i%3?'wall':'ivy',x,y,90)
  }
  for(const x of [24,936])for(let i=0;i<6;i++)prop(c,i%2?'wall':'ivy',x,65+i*82,92,x<480?-Math.PI/2:Math.PI/2)
  for(const x of [26,934])for(const y of [25,515])prop(c,'corner',x,y,58)
  for(const [x,y,a] of [[480,36,0],[480,513,Math.PI],[28,275,-Math.PI/2],[932,275,Math.PI/2]]){
   prop(c,open?'open':'shut',x,y,70,a)
  }
  for(const [id,x,y,s] of [['oak',89,84,169],['fir',855,86,163],['bare',904,390,145],['birch',47,405,132],['fence',198,470,97],['roots',755,459,119],['roots',133,148,86],['arch',810,476,87]]){
   prop(c,id,x,y,s)
  }
  for(let i=0;i<64;i++){
   let x=46+random()*868,y=68+random()*420
   if(i%2)x=x<480?38+random()*48:915-random()*45
   else y=y<270?52+random()*45:483-random()*34
   if(Math.abs(x-480)>55&&Math.abs(y-275)>60)prop(c,['heather','fern','bramble','pebbles'][i%4],x,y,22+random()*41)
  }
  for(const x of [234,726])for(const y of [20,507]){
   const g=c.createRadialGradient(x,y,0,x,y,70);g.addColorStop(0,'#ffb45166');g.addColorStop(1,'#ffa33100')
   c.fillStyle=g;c.fillRect(x-70,y-70,140,140)
  }
  return cv
 }
 function setup(room,index){
  room.layout=index;room.blocks.length=0
  if(index<0)return
  for(const [kind,x,y,radius] of plans[index])room.blocks.push({kind,x,y,radius})
  for(const w of room.actors)Terrain.correct(w,room.blocks,w.spec.radius)
 }
 function ground(c,room){
  if(!ready()){c.drawImage(bg,0,0);return}
  const open=room.kills===room.actors.length,key=room.layout+'-'+open
  if(!layers.has(key))layers.set(key,paint(room.layout,open))
  c.drawImage(layers.get(key),0,0)
  for(const b of room.blocks){
   c.fillStyle='#16170f78';c.beginPath();c.ellipse(b.x,b.y+6,b.radius+9,b.radius*.65,0,0,Math.PI*2);c.fill()
  }
  for(let i=0;i<18;i++){
   const t=room.time+i*9
   c.fillStyle='rgba(255,230,145,'+(.35+.32*Math.sin(t))+')'
   c.fillRect(Math.floor(85+i*46+11*Math.sin(t)),Math.floor(70+(i*79+room.time*7)%400),2,2)
  }
 }
 function block(c,b){
  const fade=[p,...WolfLab.room.actors].some(w=>w.y<b.y&&w.y>b.y-100&&Math.abs(w.x-b.x)<b.radius+20)
  c.save();if(fade)c.globalAlpha=.54
  prop(c,b.kind,b.x,b.y-(b.kind==='rock'?14:23),b.kind==='rock'?94:82)
  c.restore()
 }
 return {ready,ground,block,setup,prop}
})()
