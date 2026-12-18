// Same input policy for the real campaign in Node and in Playwright.
export function installDuelDriver(){
 globalThis.duelDriver=(b,{p,arrows},idle=false)=>{
  const s=b.s,boss=!!b.shell
  const m=b.shell||b.morel
  const side=p.x<s.x?-1:1,dx=Math.abs(s.x-p.x),dy=p.y-s.y
  let target=s.y-(boss?28:m.stage==='window'&&m.side===side?59:27)
  // React to flying projectiles, growing mushrooms and hot ground.
  // Never teleport the hero or alter either health pool.
  const barrage=!boss&&b.variant.rank>=4
  let evade=0
  // At the hero's current column, find the nearest gap in the burst.
  const lanes=[]
  for(const a of arrows){
   const u=Math.cos(a.a),v=Math.sin(a.a),d=(p.x-a.x)/u
   if(Math.abs(u)>.45&&d>-24&&d<(barrage?105:118))lanes.push(a.y+v*d)
  }
  // Choose gaps between adjacent mushroom tracks instead of running
  // from one lane into its neighbour on the five-way fan.
  if(barrage)for(const w of m.waves){
   for(const n of w.nodes){
    if(w.age<n.birth-27||w.age>n.birth+26||Math.abs(n.x-p.x)>n.r+9)continue
    lanes.push(n.y)
   }
  }
  if(lanes.length){
   let best=Infinity,dest=target
   for(let y=126;y<449;y+=4){
    const space=Math.min(...lanes.map(h=>Math.abs(y-h)))
    const score=Math.abs(y-p.y)+.3*Math.abs(y-target)+10*Math.max(0,31-space)
    if(score<best){best=score;dest=y}
   }
   target=dest
  }
  if(!boss&&!barrage&&m.waves.some(w=>w.nodes.some(n=>w.age>=n.birth-12&&w.age<n.birth+26&&Math.hypot(n.x-p.x,n.y-p.y)<75))){
   const w=m.waves.find(w=>w.nodes.some(n=>Math.hypot(n.x-p.x,n.y-p.y)<75))
   const nearest=w.nodes.reduce((a,n)=>Math.abs(a.x-p.x)<Math.abs(n.x-p.x)?a:n)
   evade=p.y<155?1:p.y>410?-1:p.y>nearest.y?1:-1
  }
  if(evade)target=p.y+evade*80
  if(boss&&m.kind==='rush'&&(m.stage==='wind'&&m.time>7||m.stage==='active'))target=s.y+(s.y<319?134:-134)
  const hot=boss&&m.spots.find(v=>Math.abs(p.x-v.x)<56&&Math.abs(p.y-v.y)<47)
  if(hot)target=hot.y+(hot.y<180?74:hot.y>395?-74:p.y>=hot.y?74:-74)
  const cross=(s.x<260&&side<0||s.x>700&&side>0)&&Math.abs(dy)>58
  let k=cross?-side:dx<(barrage?254:199)?side:dx>(barrage?330:286)?-side:0
  if(boss&&m.spots.length&&m.spots.some(v=>Math.abs(p.x-v.x)<59)){
   const x=m.spots.at(-1).x
   k=x<480?1:-1
  }
  if(m.kind==='vent'&&['wind','active'].includes(m.stage)&&dx<235&&m.time>7)k=side
  // For a charge, avoid shots perpendicular to the rush as well.
  // Compare routes using the current velocity of each visible projectile.
  let vertical=p.y>target+3?-1:p.y<target-3?1:0
  if(boss){
   const rush=m.kind==='rush'&&(m.stage==='active'||m.stage==='wind'&&m.time>7)
   if(rush)k=0
   let best=Infinity,move
   const aim=Math.cos(m.dir),tilt=Math.sin(m.dir)
   for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
    const scale=1.75/(x&&y?Math.SQRT2:1),vx=x*scale,vy=y*scale
    const px=p.x+vx*22,py=p.y+vy*22
    if(px<78||px>882||py<113||py>477)continue
    let cost=Math.abs(py-target)*.7+Math.abs(vx-1.75*k)*7+Math.abs(vy-1.75*vertical)*4
    for(const a of arrows){
     const u=Math.cos(a.a)*a.speed/60-vx,v=Math.sin(a.a)*a.speed/60-vy
     const ax=a.x-p.x,ay=a.y-p.y,t=Math.max(0,Math.min(33,-(ax*u+ay*v)/(u*u+v*v)))
     const gap=Math.hypot(ax+t*u,ay+t*v)
     cost+=Math.max(0,26-gap)*(40-t*.8)
    }
    for(const w of m.spots)if(w.ttl>12){
     const d=Math.hypot((px-w.x)/48,(py-w.y)/38)
     cost+=Math.max(0,1.35-d)*320
    }
    if(m.kind==='vent'&&['wind','active'].includes(m.stage))cost+=Math.max(0,245-Math.hypot(px-s.x,py-s.y))*2.3
    if(m.stage!=='cool')cost+=Math.max(0,77-Math.hypot(px-s.x,py-s.y))*3
    if(rush){
     const lateral=Math.abs((py-s.y)*aim-(px-s.x)*tilt)
     cost+=Math.max(0,104-lateral)*2
    }
    if(cost<best){best=cost;move=[x,y]}
   }
   if(move)[k,vertical]=move
  }
  const input={ArrowRight:side<0,ArrowLeft:side>0,KeyW:!idle&&vertical<0,KeyS:!idle&&vertical>0,KeyA:!idle&&k<0,KeyD:!idle&&k>0}
  const shift=!idle&&((m.kind==='rush'&&m.stage==='wind'&&m.time===27&&dx<200)||(m.waves?.some(w=>w.age===Math.floor(dx/4)-6)&&Math.abs(dy)<45))
  return {input,shift}
 }
}
