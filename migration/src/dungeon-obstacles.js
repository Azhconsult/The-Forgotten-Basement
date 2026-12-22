// DUNGEON-003.08–09: deterministic props, independent of the map and combat RNG.
const kinds=[['rock',30,1,'bomb'],['roots',24,3,'normal/bomb'],['stump',26,3,'normal/bomb'],['pot',18,1,'bomb'],['column',23,0,'none']]
const rnd=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
export function corridorTargets(g){
 const targets=[{x:g.width/2,y:g.height/2}]
 for(const e of g.segments){
  const {side,ox,oy}=e
  targets.push({x:ox+(side===1?880:side===3?80:480),y:oy+(side===0?115:side===2?475:285)})
 }
 return targets
}
function reserved(g,x,y,r){
 // Keep broad crossing lanes through every cell; includes all potential secret approaches.
 const margin=56+r
 for(let col=0;col<g.cols;col++)if(Math.abs(x-(col*960+480))<margin)return true
 for(let row=0;row<g.rows;row++)if(Math.abs(y-(row*540+285))<margin)return true
 if(Math.hypot(x-g.width/2,y-g.height/2)<100+r)return true
 for(const e of g.segments){
  const {side,ox,oy}=e
  const across=side===0||side===2?Math.abs(x-ox-480):Math.abs(y-oy-285)
  const depth=side===0?y-oy:side===2?oy+540-y:side===1?ox+960-x:x-ox
  if(across<72+r&&depth<160+r&&depth>=-r)return true
 }
 return false
}
export function accessible(g,objects){
 const cols=Math.floor((g.width-160)/16)+1,rows=Math.floor((g.height-180)/16)+1,n=cols*rows
 const pass=new Uint8Array(n),visited=new Uint8Array(n),queue=new Int32Array(n)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const p={x:80+i*16,y:115+j*16};pass[j*cols+i]=objects.every(o=>o.state==='destroyed'||sq(p,o)>(o.radius+16)**2)?1:0
 }
 function nearest(p){let best=-1,dist=Infinity;const i=Math.round((p.x-80)/16),j=Math.round((p.y-115)/16)
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const x=i+dx,y=j+dy;if(x<0||y<0||x>=cols||y>=rows||!pass[y*cols+x])continue
   const d=(80+x*16-p.x)**2+(115+y*16-p.y)**2;if(d<dist){dist=d;best=y*cols+x}
  }return best
 }
 const goals=corridorTargets(g).map(nearest);if(goals.some(i=>i<0))return false
 let head=0,tail=0;queue[tail++]=goals[0];visited[goals[0]]=1
 while(head<tail){const i=queue[head++],x=i%cols,y=Math.floor(i/cols)
  for(const j of [x?i-1:-1,x<cols-1?i+1:-1,y?i-cols:-1,y<rows-1?i+cols:-1])if(j>=0&&pass[j]&&!visited[j]){visited[j]=1;queue[tail++]=j}
 }
 return goals.every(i=>visited[i])
}
export function buildObstacles(g){
 if(g.plan)return g.plan.blocks.map(b=>({...b}))
 if(!['fight','trial'].includes(g.type))return []
 for(let attempt=0;attempt<12;attempt++){
  const random=rnd((g.seed^0x9d003^Math.imul(attempt,0x45d9f3b))>>>0),objects=[]
  for(let row=0;row<g.rows;row++)for(let col=0;col<g.cols;col++){
   const count=2+Math.floor(random()*5);let placed=0
   for(let tries=0;tries<120&&placed<count;tries++){
    const [kind,radius,hp,damageMask]=kinds[Math.floor(random()*kinds.length)]
    const x=col*960+120+Math.floor(random()*720),y=row*540+142+Math.floor(random()*286)
    if(x-radius<80||x+radius>g.width-80||y-radius<115||y+radius>g.height-65||reserved(g,x,y,radius))continue
    const obj={id:`${g.id}:${row}:${col}:${placed}`,kind,x,y,radius,hp,damageMask,state:'intact',dropSeed:Math.floor(random()*4294967296)>>>0}
    if(objects.some(o=>sq(o,obj)<(o.radius+radius+40)**2))continue
    objects.push(obj);placed++
   }
  }
  if(accessible(g,objects))return objects
 }
 return []
}
