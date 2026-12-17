// Coordinates are in the original cells. One shared silhouette per view.
// Rebuild the occluded beard behind the near wrist before moving it.
export const views=[
 [[0,0],[192,0],[192,138],[125,138],[126,151],[117,152],[128,169],[115,171],[107,167],[97,177],[87,169],[75,172],[66,169],[74,153],[65,153],[66,144],[72,139],[0,139]],
 [[0,0],[192,0],[192,135],[124,136],[119,146],[110,151],[117,168],[106,169],[100,165],[94,173],[79,170],[76,165],[65,167],[72,150],[62,148],[64,137],[0,137]],
 [[0,0],[192,0],[192,141],[122,140],[127,159],[113,161],[82,162],[76,169],[69,165],[62,165],[66,155],[60,141],[0,141]],
 [[0,0],[192,0],[192,133],[123,134],[128,157],[118,164],[74,160],[65,156],[59,142],[50,132],[0,132]],
 [[0,0],[192,0],[192,140],[119,139],[122,151],[123,167],[108,165],[102,171],[94,167],[85,173],[72,168],[69,162],[59,162],[68,141],[62,133],[0,133]]
]
function inside(x,y,points){
 let inPath=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[i],[c,d]=points[j]
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inPath=!inPath
 }
 return inPath
}
const clear=[0,0,0,0]
export function parts(walk,strike,bud,nest,put){
 for(let row=0;row<5;row++){
  for(let y=0;y<180;y++)for(let x=0;x<192;x++){
   let p=inside(x,y,views[row])?walk(row,x,y):clear
   if((row===2||row===3)&&y>=140){
    const u=x-(row===2?89:94)
    const v=y-140
    const sample=Math.abs(u)>28||y>=173?clear:walk(0,Math.round(96+u*1.04),y+2)
    if(v>=3||Math.abs(u)<24){
     const shade=Math.min(1,Math.max(0,(u+(row===2?12:28))/22))
     const t=Math.min(1,v/6)
     p=sample[3]?[...sample.slice(0,3)].map((c,k)=>{
      const value=c*(1-shade*[.55,.76,.49][k])
      return Math.round(value*t+(p[3]?p[k]:value)*(1-t))
     }).concat(sample[3]):clear
    }
   }
   if((row===2&&y>=138||row===4&&y>=132||row===3&&y>=130||row===0&&y>=137||row===1&&y>=135)&&Math.abs(x-96)>40)p=clear
   put(x+192*row,y,p)
  }
 }
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const p=bud(x,y)
  const hat=inside(x,y,[[0,0],[64,0],[64,34],[49,32],[47,28],[42,27],[29,28],[20,31],[17,38],[0,38]])
  const foot=y>49&&x<26||y>48&&x>36||y>52
  const arm=y>=34&&y<49&&(x<19||x>46)
  function purple(p){
   if(!p[3])return clear
   const ramp=[[28,11,30],[54,19,55],[91,28,92],[128,40,124],[165,58,150],[206,90,178],[245,146,209],[255,198,231]]
   const z=Math.min(6.999,(p[0]*.45+p[1]*.45+p[2]*.1)/39),k=Math.floor(z)
   return ramp[k].map((v,i)=>Math.round(v+(ramp[k+1][i]-v)*(z-k))).concat(p[3])
  }
  const q=hat?purple(p):p
  const sprout=nest(x,y)
  const cap=inside(x,y,[[14,12],[49,12],[49,35],[42,35],[39,31],[26,31],[21,36],[14,36]])
  put((cap?544:608)+x,192+y,cap?purple(sprout):sprout)
  if(hat||y<50||x>=18&&x<44||foot&&x>10)put((hat?0:foot||arm?2:1)*64+x,192+y,q)
  if(!hat&&!foot&&!arm&&y<53){
   const face=x>=20&&x<=45&&y>=30&&y<46
   const light=Math.floor(12*Math.cos((x-30)*.22)+4*Math.cos(x*1.6)+Math.min(y-32,0)*5)
   const back=face&&p[3]?[201+light,140+light,85+light,255]:p
   put(192+x,192+y,back)
   const eye=face&&x>=36&&x<=45&&y<42
   put(256+x,192+y,eye?bud(x-3,y):back)
  }
  if(y<22&&x<40){
   const u=x+54,v=y+167
   if(inside(u,v,[[55,177],[65,170],[79,171],[88,171],[92,175],[92,189],[54,189]]))put(320+x,192+y,walk(0,u,v))
  }
 }
 // Rounded, shaded upper arm, overlapped by shoulder and glove.
 for(let y=0;y<32;y++)for(let x=0;x<64;x++){
  const u=(x-32)/31,v=(y-16)/15
  const edge=Math.hypot(u,v*(1+.12*Math.sin(u*5)))
  if(edge>1)continue
  const light=1-edge*.6-v*.28+.08*Math.sin(u*8+v*1.6)+.025*Math.cos(x*7+y*13)
  const ramp=[[27,11,30],[48,19,48],[67,25,60],[79,31,76],[94,39,86],[113,47,98],[131,57,115],[150,70,133]]
  put(480+x,192+y,[...ramp[edge>.86?0:Math.min(7,Math.max(1,Math.floor(light*6.6)))],255])
 }
 for(let y=0;y<64;y++)for(let x=0;x<96;x++){
  const u=x+1,v=y+104
  if(inside(u,v,[[1,104],[50,104],[66,111],[80,118],[85,135],[79,153],[45,155],[1,155]]))put(384+x,192+y,strike(2,u,v))
 }
}
