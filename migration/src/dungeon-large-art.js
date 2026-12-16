// DUNGEON-003.06–08: original underground art; one cached ground canvas per shape.
// All props are independently packed, and only the outside perimeter is drawn.
export function paintDungeonLarge(c,prop,floor,space,layout,prison){
 const {width:w,height:h}=space
 const rnd=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const random=rnd((space.seed^0x6d003)>>>0)
 c.fillStyle='#24241b';c.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=256)for(let x=0;x<w;x+=256){
  c.save();c.translate(x,y)
  if((x/256)%2){c.translate(256,0);c.scale(-1,1)}
  if((y/256)%2){c.translate(0,256);c.scale(1,-1)}
  c.drawImage(floor,0,0,256,256);c.restore()
 }
 // Variation is keyed to the room, not to the state of its doors.
 c.fillStyle=['#251d1440','#25302236','#29212038'][space.seed%3];c.fillRect(0,0,w,h)
 const shade=c.createRadialGradient(w/2,h/2,80,w/2,h/2,Math.hypot(w,h)/2)
 shade.addColorStop(0,'#e1cda00b');shade.addColorStop(1,'#080c0fc0');c.fillStyle=shade;c.fillRect(0,0,w,h)
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const rock=(x,y,b,d,tone)=>{
  rect(x+2,y,b-4,d,'#29222b');rect(x,y+2,b,d-4,'#29222b')
  rect(x+2,y+2,b-4,d-4,'#42383c')
  rect(x+2,y+2,b-4,d-8,tone)
  rect(x+4,y+2,b-8,3,'#9b8872')
  rect(x+4,y+5,3,4,'#877868')
 }
 const secret=space.type.includes('SECRET'),gold=space.type==='treasure',shop=space.type==='shop'
 const glow=(x,y,r,col)=>{
  const light=c.createRadialGradient(x,y,0,x,y,r);light.addColorStop(0,col);light.addColorStop(1,'#ff912000')
  rect(x-r,y-r,r*2,r*2,light)
 }
 if(shop||gold||secret){
  const tone=secret?'#2a5251':gold?'#653335':'#44304a'
  rect(0,0,w,h,secret?'#11505959':gold?'#eda83522':'#5f296533')
  const rug=(x,y,b,d)=>{
   rect(x-4,y-4,b+8,d+8,'#25151d88');rect(x,y,b,d,tone)
   rect(x+6,y+6,b-12,d-12,secret?'#85af92':'#c49654');rect(x+9,y+9,b-18,d-18,tone)
   for(let i=14;i<d-8;i+=14)for(const u of [x-8,x+b])rect(u,y+i,8,4,'#c49654')
  }
  if(shop){rug(254,165,452,140);rug(345,322,270,82)}
  if(gold){rug(350,70,260,404);for(const x of [304,656])for(const y of [159,386]){c.save();c.translate(x,y);c.rotate(Math.PI/4);rect(-12,-12,24,24,'#ae8545');rect(-8,-8,16,16,'#69473a');c.restore()}for(const x of [300,660])glow(x,260,150,'#ffc75269')}
  if(secret)for(const x of [155,805])for(const y of [145,415]){glow(x,y,155,'#e6902955');prisonStamp(c,4,x,y,98)}
 }
 for(const edge of space.segments){
  const {side,ox,oy,state}=edge,vertical=side%2===1,len=vertical?540:960,center=vertical?285:480
  const x=ox+(side===1?960:side===2?960:0),y=oy+(side>=2?540:0)
  c.save();c.translate(x,y);c.rotate(side*Math.PI/2)
  const mid=side>=2?len-center:center
  rect(0,0,len,66,'#1b152253');rect(0,0,len,60,'#2b2429')
  for(let row=0;row<3;row++){
   for(let j=row===1?-30:0;j<len;j+=60){
    const l=Math.max(0,j),r=Math.min(len,j+60)
    rock(l,row*20,r-l,20,['#766859','#716357','#685b52','#796957'][Math.floor(random()*4)])
   }
  }
  // Recessed cell windows break up the masonry without moving its silhouette.
  if(!vertical)for(const u of [302,658]){
   rect(u-44,5,88,49,'#433844');rect(u-39,10,78,40,'#191822')
   rect(u-38,29,76,20,secret?'#284041':'#292332')
   for(let j=-30;j<=30;j+=15){
    rect(u+j-4,9,8,42,'#110f1b');rect(u+j-2,9,4,42,'#635b63')
    rect(u+j-2,10,2,30,'#88807d')
   }
   rock(u-47,0,94,12,'#827065');rock(u-47,46,94,14,'#897968')
  }
  if(state!=='wall'){
   c.translate(mid,0)
   if(edge.breach&&state==='open'){
    for(let i=0;i<16;i++){
     const a=26+Math.floor(random()*5)*4,b=26+Math.floor(random()*5)*4
     rect(-a,i*4,a+b,4,'#18131d');rect(-a-6,i*4,6,4,'#51454a');rect(b,i*4,6,4,'#362d35')
    }
    for(const sign of [-1,1])for(let i=0;i<4;i++)rock(sign*(28+i*7)-6,54+Math.floor(random()*16),14,12,'#817467')
   }else{
    rect(-44,0,88,64,'#211b25');rect(-32,0,64,60,'#100f18')
    for(const u of [-54,30])for(let i=0;i<3;i++)rock(u,i*22,24,22,'#94826c')
    if(state==='shut'){
     for(let u=-26;u<=26;u+=13){
      rect(u-5,0,10,60,'#241f29');rect(u-3,0,6,56,'#626171');rect(u-3,0,2,54,'#aca6a3')
     }
     for(const v of [10,43]){
      rect(-32,v,64,12,'#231c28');rect(-31,v+2,62,7,'#645467')
      for(const u of [-26,23])rect(u,v+3,4,4,'#d7ad60')
     }
    }else for(let i=0;i<3;i++)rect(-30,32+i*10,60,8,['#2d2730','#41383b','#554942'][i])
   }
  }
  c.restore()
  const spots=vertical?[114+Math.floor(random()*54),392+Math.floor(random()*46)]:[150+Math.floor(random()*62),730+Math.floor(random()*52)]
  for(const n of spots){
   const u=ox+(vertical?(side===1?899:61):n),v=oy+(vertical?n:side===0?66:478)
   glow(u,v,102,'#ff95265c')
   prisonStamp(c,random()<.24?5:4,u,v,50+Math.floor(random()*18))
   if(!vertical)prisonStamp(c,5,u+48,v+3,42)
  }
 }
 for(const x of [0,w-64])for(const y of [0,h-64]){
  rock(x,y,64,64,'#625556');rock(x+6,y+4,52,48,'#897866')
 }
}
