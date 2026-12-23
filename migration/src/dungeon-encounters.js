import {group} from './bestiary/catalog.js'
// DUNGEON-003.10–14: room composition and safe deterministic spawn positions.
const legacyKinds=[{id:'cap',cost:1,radius:23,weight:38},{id:'EN04',cost:1,radius:21,weight:32},{id:'puff',cost:2,radius:25,weight:17},{id:'EN03',cost:2,radius:19,weight:13}]
const species={
 cap:[1,23],puff:[2,25],EN04:[1,21],EN02:[1,23],EN01:[2,25],rat:[1,15],bird:[2,17],gnat:[1,11],jailer:[2,23],nest:[2,25],runner:[1,15]
}
const pools={
 prison:['cap puff EN04 gnat','cap puff rat nest gnat','rat jailer nest runner gnat','jailer bird rat gnat nest','nest jailer puff runner gnat'],
 garden:['EN02 EN01 EN04 gnat rat bird','EN02 EN04 bird gnat nest','rat bird gnat nest EN04','runner puff bird gnat nest','jailer bird cap gnat nest']
}
export function rosterFor(region,depth){
 return pools[region][depth-1].split(' ').map((id,i)=>({id,cost:species[id][0],radius:species[id][1],weight:Math.max(12,30-4*i)}))
}
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function threatBudget(g,d){return clamp(3+Math.floor(d/2)+g.cells.length-1,3,8)}
function weighted(list,r){let t=r*list.reduce((s,k)=>s+k.weight,0);for(const k of list)if((t-=k.weight)<0)return k;return list.at(-1)}
export function encounterFor(g,d,blocks=[],budgetOverride,cen=''){
 const preview=cen&&g.region==='prison'&&g.depth<=2
 const kinds=g.region?rosterFor(g.region,g.depth):legacyKinds
 const random=rng((g.seed^0x10d003)>>>0),size=g.cells.length,min=size===1?2:size===2?3:4,max=size===1?5:size===2?7:9
 const base=budgetOverride??threatBudget(g,d)+(g.depth?Math.floor(g.depth/2):0),v=random(),budget=budgetOverride??clamp(base+(v<.2?-1:v>.8?1:0),min,8)
 const allowance=preview&&cen==='pack-swarm'?Math.max(4,budget):budget
 let left=preview?0:budget;const roster=preview?group(g.depth,budget,random,cen):[],counts={}
 while(left>0&&roster.length<max){
  const reserve=Math.max(0,min-roster.length-1)
  const allowed=kinds.filter(k=>k.cost<=left-reserve&&!(k.cost===2&&(counts[k.id]??0)>=2))
  if(!allowed.length)break
  const kind=weighted(allowed,random());roster.push(kind);counts[kind.id]=(counts[kind.id]??0)+1;left-=kind.cost
 }
 if(g.region&&roster.some(k=>k.id==='bird')){
  const flock=roster.find(k=>k.id==='bird')
  while(roster.filter(k=>k.id==='bird').length<Math.min(6,3+g.depth)&&roster.length<10)roster.push(flock)
 }
 const ports=g.ports.map(p=>({[p.axis]:p.plane,[p.cross]:p.center})),spawn=[]
 const arch=g.plan?.architecture
 const allowedCell=(p,k)=>!arch||arch.nav.reached(p)&&
  arch.pits.every(q=>p.x<q.x-k.radius||p.x>q.x+q.w+k.radius||p.y<q.y-k.radius||p.y>q.y+q.h+k.radius)&&
  g.plan.tiles.every(q=>distance(p,q)>k.radius+30)
 const safe=(p,k)=>allowedCell(p,k)&&(!g.zones||g.zones.some(z=>p.x>=z.left+14&&p.x<=z.right-14&&p.y>=z.top+14&&p.y<=z.bottom-14))&&p.x>=100&&p.x<=g.width-100&&p.y>=135&&p.y<=g.height-85&&ports.every(q=>distance(p,q)>=180)&&blocks.every(b=>distance(p,b)>=b.radius+k.radius+18)&&spawn.every(q=>distance(p,q)>=(k.skill==='flock'?38:75))
 const place=(p,k)=>spawn.push({...p,type:k.id,cost:k.cost,radius:k.radius})
 if(roster[0]?.skill==='flock'){
  // Test the whole flock before committing the leader. A doorway, narrow
  // ledge or patch of spikes can fit one fly without fitting its companions.
  const k=roster[0]
  let best=[]
  for(let n=0;n<60&&best.length<roster.length;n++){
   const lead={x:100+Math.floor(random()*(g.width-200)),y:135+Math.floor(random()*(g.height-220))}
   if(!safe(lead,k))continue
   place(lead,k)
   const phase=Math.atan2(g.height/2-lead.y,g.width/2-lead.x)
   for(let i=0;i<36&&spawn.length<roster.length;i++){
    const a=phase+Math.PI+(i%2?1:-1)*Math.ceil((i%12)/2)*Math.PI/6
    const radius=46+Math.floor(i/12)*40
    const q={x:Math.round(lead.x+radius*Math.cos(a)),y:Math.round(lead.y+radius*Math.sin(a))}
    if(safe(q,k))place(q,k)
   }
   if(spawn.length>best.length)best=spawn.slice()
   spawn.length=0
  }
  spawn.push(...best)
 }
 for(const k of roster.slice(spawn.length)){
  let p
  for(let n=0;!p&&n<200;n++){
   const q={x:100+Math.floor(random()*(g.width-200)),y:135+Math.floor(random()*(g.height-220))}
   if(safe(q,k)){p=q;break}
  }
  if(!p)outer:for(let y=135;y<=g.height-85;y+=32)for(let x=100;x<=g.width-100;x+=32){if(safe({x,y},k)){p={x,y};break outer}}
  if(p)place(p,k)
 }
 return {budget:preview&&cen!=='mixed'?Math.max(allowance,spawn.reduce((n,q)=>n+q.cost,0)):budget,roster:spawn,formation:spawn.map(p=>[p.type,p.x,p.y])}
}
