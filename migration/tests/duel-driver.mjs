// Same input policy for the real campaign in Node and in Playwright.
export function installDuelDriver(){
 globalThis.duelDriver=(b,{p,arrows},idle=false)=>{
  const s=b.s,boss=!!b.shell
  const m=b.shell||b.morel
  const side=p.x<s.x?-1:1,dx=Math.abs(s.x-p.x),dy=p.y-s.y
  let target=s.y-(boss?28:m.stage==='window'&&m.side===side?59:27)
  // React to flying projectiles, growing mushrooms and hot ground.
  // Never teleport the hero or alter either health pool.
  const barrage=!boss&&b.variant.rank===5
  let evade=0
  // At the hero's current column, find the nearest gap in the burst.
  const lanes=[]
  for(const a of arrows){
   const u=Math.cos(a.a),v=Math.sin(a.a),d=(p.x-a.x)/u
   if(Math.abs(u)>.45&&d>-24&&d<118)lanes.push(a.y+v*d)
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
  let k=cross?-side:dx<(barrage?242:199)?side:dx>(barrage?320:286)?-side:0
  if(boss&&m.spots.length&&m.spots.some(v=>Math.abs(p.x-v.x)<59)){
   const x=m.spots.at(-1).x
   k=x<480?1:-1
  }
  if(m.kind==='vent'&&['wind','active'].includes(m.stage)&&dx<235&&m.time>7)k=side
  const input={ArrowRight:side<0,ArrowLeft:side>0,KeyW:!idle&&p.y>target+3,KeyS:!idle&&p.y<target-3,KeyA:!idle&&k<0,KeyD:!idle&&k>0}
  const shift=!idle&&((m.kind==='rush'&&m.stage==='wind'&&m.time===27&&dx<200)||(m.waves?.some(w=>w.age===Math.floor(dx/4)-6)&&Math.abs(dy)<45))
  return {input,shift}
 }
}
