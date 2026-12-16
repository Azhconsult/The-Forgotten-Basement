const fs=require('node:fs'),sharp=require('sharp'),{PNG}=require('pngjs'),assert=require('node:assert/strict')
const sha=b=>require('crypto').createHash('sha256').update(b).digest('hex')
const spec={version:2,clip:'walk',size:112,origin:[56,104],directions:['S','SE','E','NE','N','NW','W','SW'],item:{id:'wayfarer',slot:'torso',dyes:{pine:[53,163,138],wine:[191,67,72],lake:[77,134,212],amber:[208,136,51]}},fits:{}}
async function split(id){
 const big=id==='troll',src=fs.readFileSync(id+'/source.png'),im=PNG.sync.read(src)
 assert.deepEqual([im.width,im.height],[887,1774])
 const layers={base:new PNG({width:896,height:1792,fill:true}),cloth:new PNG({width:896,height:1792,fill:true})}
 const meta=spec.fits[id]={ms:big?[205,128,196,135]:[123,98,123,98],frames:[],sha:{source:sha(src)}}
 const rowBase=big?[212,434,654,877,1098,1317,1537,1754]:[208,430,650,873,1094,1313,1536,1755]
 // Measured point at the throat seam on front/quarter views. Hidden behind the shoulder in other views.
 const pin=big?[[114,119],[334,120],[554,122],[774,118],[132,334],[351,336],[568,338],[793,337],
 [94,1660],[308,1663],[529,1664],[747,1662]]:[[111,130],[333,130],[553,130],[775,130],[124,351],[345,350],[565,354],[785,351],
 [101,1684],[324,1681],[542,1684],[764,1683]]
 for(let j=0;j<8;j++)for(let i=0;i<4;i++){
   let x0=Math.round((i+.5)*im.width/4),y0=rowBase[j],count=0
   const ref=j<2?pin[j*4+i]:j===7?pin[8+i]:null
   const frame={x:i*112,y:j*112,w:112,h:112,sourceOrigin:[x0,y0],brooch:ref?[(ref[0]-x0)/2+56,(ref[1]-y0)/2+104]:null}
   for(let dy=-206;dy<12;dy++)for(let dx=-108;dx<108;dx++){
     const x=x0+dx,y=y0+dy
     if(y<0||y>=im.height)continue
     const k=(y*im.width+x)*4,[r,g,b,a]=im.data.subarray(k,k+4)
     if(a<13)continue
     const dst=((j*224+208+dy)*896+i*224+112+dx)*4
     // The blue-over-green component isolates the prepared textile, excluding leather, skin and belt.
     const mask=r>g*1.22 && b>g*1.12 && r>b*.93 && b-g>=4 && dy> -169 && dy< -26
     if(mask){
       count++
       const l=Math.min(255,Math.round(r*.86+g*.39))
       layers.cloth.data.set([l,l,l,a],dst)
       layers.base.data.set([Math.round(l*.57),Math.round(l*.45),Math.round(l*.34),a],dst)
     }else layers.base.data.set([r,g,b,a],dst)
   }
   assert(count>350,id+' '+j+' '+i+' '+count)
   meta.frames.push(frame)
 }
 for(const [name,img] of Object.entries(layers)){
   const bytes=await sharp(PNG.sync.write(img)).resize(448,896).png().toBuffer()
   fs.writeFileSync(id+'/'+name+'.png',bytes);meta.sha[name]=sha(bytes)
 }
}
;(async()=>{await split('human');await split('troll');fs.writeFileSync('manifest.json',JSON.stringify(spec,null,2)+'\n')})()
