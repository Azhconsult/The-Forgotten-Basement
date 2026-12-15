// Coordinates are ground anchors. Disks and swept segments use one obstacle registry.
const Terrain=(()=>{
 const clear=(bs,a,b,r)=>sees(bs,a.x,a.y,b.x,b.y,r)
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
 function correct(w,blocks,r){
  for(const b of blocks){
   const dx=w.x-b.x,dy=w.y-b.y,d=Math.hypot(dx,dy),gap=r+b.radius+.001
   if(d<gap){w.x=b.x+gap*(d?dx/d:1);w.y=b.y+gap*(d?dy/d:0)}
  }
  w.x=clamp(w.x,80,880);w.y=clamp(w.y,115,475)
 }
 // Finite visibility graph around circular props. Dijkstra uses stable insertion order.
 function route(w,hero,blocks){
  const r=w.spec.radius,margin=r-.01
  if(clear(blocks,w,hero,margin))return hero
  const goal={x:hero.x,y:hero.y};correct(goal,blocks,r+2)
  const nodes=[w,goal]
  for(const b of blocks)for(let j=0;j<12;j++){
   const x=b.x+(r+b.radius+6)*Math.cos(j*Math.PI/6),y=b.y+(r+b.radius+6)*Math.sin(j*Math.PI/6)
   if(x>=80&&x<=880&&y>=115&&y<=475)nodes.push({x,y})
  }
  const costs=nodes.map(()=>Infinity),via=[],done=new Set();costs[0]=0
  while(true){
   let i=-1
   for(let j=0;j<nodes.length;j++)if(!done.has(j)&&Number.isFinite(costs[j])&&(i<0||costs[j]<costs[i]))i=j
   if(i<0)return goal
   if(i===1){while(via[i])i=via[i];return nodes[i]}
   done.add(i)
   const a=nodes[i]
   for(let j=1;j<nodes.length;j++){
    if(done.has(j))continue
    const b=nodes[j],cost=costs[i]+Math.hypot(a.x-b.x,a.y-b.y)
    if(cost<costs[j]&&clear(blocks,a,b,margin)){costs[j]=cost;via[j]=i}
   }
  }
 }
 function blocks(){return WolfLab.enabled()?WolfLab.room.blocks:[]}
 function visible(x,y,u,v){return sees(blocks(),x,y+26,u,v+26,2)}
 function clip(a){
  const bs=blocks();if(!bs.length)return
  const cap=chargeLength({x:a.x,y:a.y+26,angle:a.angle,spec:{range:a.reach,radius:2}},bs)
  a.reach=Math.min(cap,a.reach)
 }
 return {correct,route,clear,blocks,visible,clip}
})()
