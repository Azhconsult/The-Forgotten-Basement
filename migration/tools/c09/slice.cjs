// Run from the repository root. sharp is only used in the art toolchain.
const fs=require('node:fs'),sharp=require('sharp'),dir='migration/art/c09/'
fs.mkdirSync(dir+"parts",{recursive:true});fs.mkdirSync(dir+"atlas",{recursive:true})
const data=[
 // chin anchors, heights, jaw clipping paths (x,y), eye boxes
 [[175,217,127,[101,204,120,199,147,213,181,217,214,209,231,198,248,203],[145,157,209,192]],
 [487,244,139,[411,199,439,209,471,233,509,245,549,245],[487,185,541,219]],
 [768,206,117,[690,198,713,195,741,205,790,206,819,196,853,194]]],
 [[181,228,142,[71,229,111,229,127,211,142,213,166,227,207,228,229,211,240,224,253,217],[161,171,221,202]],
 [480,255,162,[343,212,395,210,413,204,439,224,470,246,513,255,552,256,579,250],[491,192,551,227]],
 [760,244,157,[675,214,706,214,737,223,765,244,784,244,798,220,849,219]]],
 [[173,221,138,[98,213,121,209,138,209,156,221,195,221,215,210,239,210],[141,162,210,196]],
 [484,246,146,[393,208,433,211,460,225,484,238,513,247,557,245],[484,186,546,223]],
 [762,216,129,[682,203,715,204,746,216,790,216,820,204,846,203]]],
 [[184,235,158,[77,213,120,212,144,220,167,226,205,229,223,221,240,232,261,218],[167,174,222,205]],
 [486,252,162,[356,221,430,221,452,216,473,233,510,251,584,254],[488,192,555,227]],
 [758,232,153,[675,227,711,230,723,216,755,220,787,218,811,231,856,222]]],
 [[175,225,139,[82,216,117,214,132,205,154,220,182,225,206,218,225,212,260,209],[143,162,212,199]],
 [477,248,146,[390,204,434,217,459,225,485,243,520,250,575,243],[486,185,542,223]],
 [763,222,135,[680,215,715,214,747,222,783,222,804,215,852,213]]],
 [[178,236,150,[68,225,115,223,126,217,144,234,157,227,178,236,211,231,218,220,234,236,265,215],[154,176,220,210]],
 [475,250,163,[340,217,391,217,427,218,459,232,489,248,521,250,547,248,575,237],[490,186,542,223]],
 [762,230,143,[663,211,713,230,727,217,749,226,785,227,818,221,856,214]]],
 [[174,207,124,[89,183,124,184,147,205,206,207,224,184,262,182],[141,149,209,184]],
 [481,219,122,[386,149,407,163,432,182,460,196,483,216,522,220,555,217,566,196],[492,162,549,197]],
 [769,194,108,[683,184,720,184,748,194,788,194,821,185,852,183]]],
 [[182,223,145,[68,204,116,205,137,213,165,221,199,223,226,217,260,202],[158,164,218,196]],
 [477,244,156,[330,213,395,213,427,209,452,219,485,242,533,245,556,233],[479,183,535,217]],
 [754,219,139,[657,207,688,201,722,214,764,219,800,208,849,201]]],
 [[175,239,132,[60,226,132,225,154,237,196,239,218,226,293,225],[141,181,212,212]],
 [473,258,146,[365,211,404,217,422,229,446,234,479,250,522,258,588,251],[475,200,539,231]],
 [763,234,126,[652,223,722,224,744,234,792,234,817,223,880,223]]],
 [[180,240,154,[71,233,118,233,141,248,151,232,178,239,205,239,220,229,233,245,275,222],[160,184,222,217]],
 [477,261,163,[363,220,408,221,432,247,451,248,469,242,487,255,529,262,566,250,587,228],[487,204,544,237]],
 [760,246,161,[650,235,703,236,722,226,752,235,795,230,809,249,829,235,868,223]]]
]
const eyes=[[330,210,392,281],[331,526,398,600],[332,823,393,900],[332,1110,395,1186],[328,1404,386,1471],
 [326,172,379,234],[334,490,381,550],[330,775,384,835],[342,1076,392,1137],[326,1395,380,1459]]
const skins=[[255,187,120],[204,190,154],[255,186,116],[188,169,66],[190,179,65]]
function edge(x,p){
 for(let i=2;i<p.length;i+=2)if(x<=p[i])return p[i-1]+(p[i+1]-p[i-1])*(x-p[i-2])/(p[i]-p[i-2])
 return p.at(-1)
}
const cuts=[],info={}
async function cut(img,id,d,ref){
 const female=id%2,r=id>>1,side=d===2||d===3,back=d>=3
 let [cx,cy,height,path,eye]=ref||[d===2?256:768,0,0,null,d===2?eyes[r+female*5]:null]
 let x0=side?cx-236:path[0]-18,x1=side?cx+236:path.at(-2)+26
 let y0=side?(female?[0,300,606,902,1204]:[0,345,652,960,1246])[r]:68
 let y1=side?(female?[300,606,902,1204,1536]:[345,652,960,1246,1536])[r]:Math.max(...path.filter((_,k)=>k%2))+1
 let w=x1-x0,h=y1-y0
 let raw=await sharp(img).extract({left:x0,top:y0,width:w,height:h}).ensureAlpha().raw().toBuffer()
 // Flood only from exterior. Retain the dark ink and enclosed highlights.
 let q=[],seen=new Set(),lo=w,hi=0,t=h,b=0
 function flood(i){if(i<0||i>=w*h||seen.has(i))return
   if(!side&&raw[4*i]<110&&raw[4*i+1]<77&&raw[4*i+2]<65)return
   if(side&&raw[i*4+3]>165)return
   raw[4*i+3]=0;seen.add(i);q.push(i)
 }
 for(let x=0;x<w;x++){flood(x);flood((h-1)*w+x)}
 for(let y=0;y<h;y++){flood(y*w);flood(y*w+w-1)}
 while(q.length){let i=q.pop();flood(i-w);flood(i+w);flood(i-1);flood(i+1)}
 for(let i=0;i<w*h;i++){
   let x=i%w,y=i/w|0,k=4*i
   if(!side&&y+y0>edge(Math.min(path.at(-2),Math.max(path[0],x+x0)),path))raw[k+3]=0
   if(raw[k+3]<165){raw.fill(0,k,k+4);continue}
   raw[k+3]=255;lo=Math.min(lo,x);hi=Math.max(hi,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 if(!side){
  let group=[],outside=new Uint8Array(w*h)
  for(let i=0;i<w*h;i++){
   if(outside[i]||!raw[i*4+3])continue
   let run=[i];outside[i]=1
   for(let j=0;j<run.length;j++)for(let n of [run[j]-1,run[j]+1,run[j]-w,run[j]+w])if(!outside[n]&&raw[4*n+3]){outside[n]=1;run.push(n)}
   if(run.length>group.length)group=run
  }
  lo=w;hi=0;t=h;b=0;outside.fill(0)
  for(const n of group){outside[n]=1;let x=n%w,y=n/w|0;lo=Math.min(lo,x);hi=Math.max(hi,x);t=Math.min(t,y);b=Math.max(b,y)}
  for(let i=0;i<w*h;i++)if(!outside[i])raw[i*4+3]=0
 }
 let W=hi-lo+1,H=b-t+1
 let scale=side?data[id][back?2:1][2]/H:1
 let offX=side?(-W*.5-(female?30:14))*scale:lo+x0-cx
 let offY=side?-H*scale:t+y0-cy
 const layers=['skin','hair',...(!back?['face']:[])].map(()=>Buffer.alloc(w*h*4))
 for(let i=0;i<w*h;i++){
   let x=i%w+x0,y=(i/w|0)+y0,k=i*4
   if(!raw[k+3])continue
   let [R,G,B]=raw.subarray(k,k+3)
   let isEye=eye&&x>=eye[0]&&x<eye[2]&&y>=eye[1]&&y<eye[3]&&(G<106||r===1&&B<116)
   let isHair=(id===3?R>150&&R-G>16&&B>84:G<91&&R-G>6&&R>34&&B>23&&B>G*.58)
   if(isEye){
     raw.copy(layers[2],k,k,k+4)
     layers[0].set([...skins[r],255],k)
   }else raw.copy(layers[isHair?1:0],k,k,k+4)
 }
 for(let j=0;j<layers.length;j++){
  const name=id+'_'+d+'_'+['skin','hair','face'][j]
  let piece=await sharp(layers[j],{raw:{width:w,height:h,channels:4}}).extract({left:lo,top:t,width:W,height:H}).png().toBuffer()
  fs.writeFileSync(dir+'parts/'+name+'.png',piece)
  const width=Math.round(W*scale),height=Math.round(H*scale)
  cuts.push({input:await sharp(piece).resize(width,height).png().toBuffer(),left:d*272+4,top:id*190+4+j*1900})
  info[name]=[d*272+4,id*190+4+j*1900,width,height,Math.round(offX),Math.round(offY)]
  if(!j&&eye) info[id+'_'+d+'_eyes']=[(eye[0]-x0-lo)*scale+offX,(eye[1]-y0-t)*scale+offY,(eye[2]-eye[0])*scale,(eye[3]-eye[1])*scale]
 }
}
;(async()=>{
 for(let i=0;i<10;i++)for(let d=0;d<5;d++){
 let side=d===2||d===3
 await cut(fs.readFileSync(dir+'masters/'+(side?(i%2?'f.png':'m.png'):(i+1)+'.webp')),i,d,side?null:data[i][d===4?2:d])
 }
 fs.writeFileSync(dir+'atlas/heads.json',JSON.stringify(info))
 for(let j=0;j<3;j++)await sharp({create:{width:j===2?816:1360,height:1900,channels:4,background:'#00000000'}}).composite(cuts.filter(c=>Math.floor(c.top/1900)===j).map(c=>({...c,top:c.top%1900}))).png({palette:true,colours:256,dither:0}).toFile(dir+'atlas/'+['skin','hair','face'][j]+'.png')
})()
