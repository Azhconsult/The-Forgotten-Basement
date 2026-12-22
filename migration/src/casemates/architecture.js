// ROOM-GEN-002: deterministic structural modules. No full-room images.
export const templates=Object.freeze([
 {
  "id": "split-gallery",
  "groups": [
   [
    "pier",
    "stone",
    "caps"
   ],
   [
    "crate",
    "bones"
   ],
   [
    "stone",
    "pier"
   ],
   [
    "urn",
    "caps"
   ]
  ]
 },
 {
  "id": "colonnade",
  "groups": [
   [
    "pier",
    "pier",
    "bones"
   ],
   [
    "stone",
    "crate"
   ],
   [
    "pier",
    "pier"
   ],
   [
    "urn",
    "caps"
   ]
  ]
 },
 {
  "id": "zigzag",
  "groups": [
   [
    "slab",
    "stone",
    "jar"
   ],
   [
    "pier",
    "caps"
   ],
   [
    "crate",
    "slab"
   ],
   [
    "stone",
    "urn"
   ]
  ]
 },
 {
  "id": "ambush",
  "groups": [
   [
    "spike",
    "spike",
    "sac"
   ],
   [
    "barrel",
    "bones"
   ],
   [
    "poison",
    "spike"
   ],
   [
    "stone",
    "crate"
   ]
  ]
 },
 {
  "id": "island-vault",
  "groups": [
   [
    "stone",
    "caps"
   ],
   [
    "crate",
    "urn"
   ],
   [
    "pier",
    "bones"
   ],
   [
    "jar",
    "slab"
   ]
  ]
 },
 {
  "id": "chasm-gallery",
  "groups": [
   [
    "pier",
    "caps"
   ],
   [
    "spike",
    "sac"
   ],
   [
    "stone",
    "urn"
   ],
   [
    "crate",
    "bones"
   ]
  ]
 }
])
const props={"caps":["roots",24,"stems"],"crate":["stump",26,"planks"],"bones":["roots",23,"ribs"],"urn":["roots",19,"shards"],"stone":["rock",30,"rubble"],"slab":["rock",31,"chunks"],"jar":["pot",24,"pottery"],"pier":["column",25,""],"barrel":["stump",24,"ash"],"sac":["roots",24,"husk"]}
function RNG(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function center(z){return {x:z.x+480,y:z.y+285}}
function inside(g,p){return g.zones.some(z=>p.x>=z.left&&p.x<=z.right&&p.y>=z.top&&p.y<=z.bottom)}
function inRect(p,q,margin=0){return Math.abs(p.x-q.x)<=q.size/2+margin&&Math.abs(p.y-q.y)<=q.size/2+margin}
function navigation(g,blocks,tiles,pits){
 const step=16,cols=Math.floor(g.width/step)+1,rows=Math.floor(g.height/step)+1;
 const pass=p=>inside(g,p)&&blocks.every(b=>dist(p,b)>b.radius+16)&&tiles.every(t=>dist(p,t)>44)&&pits.every(q=>!inRect(p,q,16));
 const n=cols*rows,mask=new Uint8Array(n),reached=new Uint8Array(n),queue=new Int32Array(n);
 const point=i=>({x:(i%cols)*step,y:Math.floor(i/cols)*step});
 for(let i=0;i<n;i++)if(pass(point(i)))mask[i]=1;
 const nearest=p=>{
  let best=-1,d=Infinity;const x=Math.round(p.x/step),y=Math.round(p.y/step);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const u=x+dx,v=y+dy;if(u<0||u>=cols||v<0||v>=rows)continue;
   const i=v*cols+u,q=point(i),m=dist(p,q);
   if(mask[i]&&m<d&&m<=24&&pass(p)&&pass({x:(p.x+q.x)/2,y:(p.y+q.y)/2})){best=i;d=m}
  }return best
 };
 const goals=g.zones.map(center);
 for(const p of g.ports??[])goals.push({[p.axis]:p.inner,[p.cross]:p.center});
 const first=nearest(goals[0]);if(first<0)return null;
 let head=0,tail=0;queue[tail++]=first;reached[first]=1;
 while(head<tail){
  const i=queue[head++],x=i%cols,y=Math.floor(i/cols),a=point(i);
  for(const j of [x>0?i-1:-1,x<cols-1?i+1:-1,y>0?i-cols:-1,y<rows-1?i+cols:-1]){
   if(j<0||!mask[j]||reached[j])continue;
   const b=point(j);if(!pass({x:(a.x+b.x)/2,y:(a.y+b.y)/2}))continue;
   reached[j]=1;queue[tail++]=j
  }
 }
 if(!goals.every(p=>nearest(p)>=0&&reached[nearest(p)]))return null;
 return {step,cols,rows,reached}
}
export function pitAt(plan,p){return plan?.pits?.find(q=>inRect(p,q))}
export function islandContains(plan,p,margin=0){return !!plan?.island&&inRect(p,plan.island,margin)}
export function canTakeIsland(plan,p,airborne){return !!airborne&&!!plan?.island&&dist(p,plan.island)<30}
export function architectureSpawnSafe(g,p,radius=0){
 const plan=g.plan,nav=plan?.navigation;
 if(!nav)return true;
 if(islandContains(plan,p,radius+20)||plan.pits.some(q=>inRect(p,q,radius+12)))return false;
 const x=Math.round(p.x/nav.step),y=Math.round(p.y/nav.step);
 return x>=0&&x<nav.cols&&y>=0&&y<nav.rows&&!!nav.reached[y*nav.cols+x]
}
export function generateArchitecture(g){
 if(!g.zones?.length||g.cells.length<2||g.type!=='fight'||g.puzzle)return null;
 const random=RNG(g.seed^0x726f6f6d),blocks=[],tiles=[],pits=[],layouts=[];
 const template=templates[Math.floor(random()*templates.length)],centers=g.zones.map(center);
 const reward=g.form==='bend'?centers.find(p=>centers.filter(q=>q.x===p.x||q.y===p.y).length===3):{x:g.width/2,y:g.height/2};
 const legal=(p,r)=>inside(g,p)&&inside(g,{x:p.x-r-5,y:p.y-r-5})&&inside(g,{x:p.x+r+5,y:p.y+r+5})&&centers.every(c=>Math.abs(p.x-c.x)>r+22&&Math.abs(p.y-c.y)>r+22)&&(!reward||dist(p,reward)>r+76)&&blocks.every(b=>dist(p,b)>r+b.radius+9)&&tiles.every(t=>dist(p,t)>r+36)&&pits.every(q=>!inRect(p,q,r+10));
 let island;
 if(template.id==='island-vault'||template.id==='chasm-gallery'){
  const size=24,ring=template.id==='island-vault',offsets=[];
  for(let y=ring?-2:-1;y<=(ring?2:1);y++)for(let x=ring?-2:0;x<=(ring?2:1);x++)if(!ring||Math.abs(x)===2||Math.abs(y)===2)offsets.push([x*size,y*size]);
  const candidates=[];
  for(let y=100;y<=g.height-85;y+=24)for(let x=85;x<=g.width-85;x+=24){
   const q={x,y};
   if(offsets.every(([dx,dy])=>legal({x:x+dx,y:y+dy},20))&&(!ring||legal(q,54)))candidates.push(q)
  }
  if(candidates.length){
   const q=candidates[Math.floor(random()*candidates.length)];
   for(const [dx,dy] of offsets)pits.push({x:q.x+dx,y:q.y+dy,size});
   if(ring)island={...q,size:72,requires:'flight'}
  }
 }
 for(const [zi,z] of g.zones.entries()){
  const c=center(z),flip=random()<.5?1:-1,rotate=Math.floor(random()*4);
  for(let quadrant=0;quadrant<4;quadrant++){
   const sx=(quadrant%2?1:-1)*flip,sy=quadrant<2?-1:1,group=template.groups[(quadrant+rotate)%4];
   for(const [j,kind] of group.entries()){
    if((kind==='spike'||kind==='poison')&&!g.hazard&&template.id!=='ambush'&&random()<.5)continue;
    const spec=props[kind],r=spec?spec[1]:28;
    const a=sx<0?z.left+r+8:c.x+r+26,b=sx<0?c.x-r-26:z.right-r-8;
    const d=sy<0?z.top+r+8:c.y+r+26,e=sy<0?c.y-r-26:z.bottom-r-8;
    if(a>b||d>e)continue;
    for(let n=0;n<12;n++){
     const u=n===0?(j+.5)/group.length:random(),v=n===0?.45:random();
     const p={x:Math.round(a+(b-a)*u),y:Math.round(d+(e-d)*v)};
     if(!legal(p,r)||island&&inRect(p,island,r+16))continue;
     if(!spec){tiles.push({...p,kind});break}
     const [type,radius,remains]=spec,solid=type==='column',heavy=type==='rock'||type==='pot';
     blocks.push({...p,art:kind,kind:type,radius,remains,hp:solid?0:heavy||kind==='sac'?1:kind==='barrel'?2:3,id:g.id+':arch:'+zi+':'+quadrant+':'+j,state:'intact',damageMask:solid?'none':heavy?'bomb':'normal/bomb',dropSeed:Math.floor(random()*4294967296)>>>0});break
    }
   }
  }layouts.push(template.id)
 }
 const nav=navigation(g,blocks,tiles,pits);
 if(!nav||!blocks.length)return null;
 if(island){const x=Math.round(island.x/nav.step),y=Math.round(island.y/nav.step);if(nav.reached[y*nav.cols+x])return null}
 return {blocks,tiles,layouts,pits,island,navigation:nav}
}
