// Fixed 60 Hz simulation supplied by stage; targeting, effects and rendering use stable slots.
const Encounters=(()=>{
 const types=new Map(),formations=new Map()
 const define=(id,spec,ai,art)=>types.set(id,{spec:Object.freeze(spec),ai,art})
 const register=(id,label,layout)=>formations.set(id,{label,layout})
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
 const diff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
 const accept=r=>r!=='immune'&&r!=='ignored'
 function transition(w,phase){w.phase=phase;w.age=0}
 function turn(w,a){
  w.angle=a
  if(w.facing==null||Math.abs(diff(a,(w.facing-2)*Math.PI/4))>Math.PI/8+.07)w.facing=WolfArt.indexFor(a)
 }
 function move(w,dist){if(w.chilled&&w.phase!=='charge')dist*=.8
  const x=w.x,y=w.y
  w.x=clamp(x+Math.cos(w.angle)*dist,80,880)
  w.y=clamp(y+Math.sin(w.angle)*dist,115,475)
  const n=Math.hypot(w.x-x,w.y-y)
  w.walk+=n/14;w.moving=n>1e-6
 }
 function split(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),gap=a.spec.radius+b.spec.radius-d
  if(gap<=1e-6)return
  const ux=d?dx/d:1,uy=d?dy/d:0
  const pinned=w=>w.phase==='windup'||w.phase==='charge'
  const k=pinned(a)&&!pinned(b)?0:pinned(b)&&!pinned(a)?1:.5
  for(const [w,q] of [[a,-k],[b,1-k]]){
   w.x=clamp(w.x+ux*q*gap,80,880);w.y=clamp(w.y+uy*q*gap,115,475)
  }
 }
 function world(){
  let actors=[],events=[],zones=[],time=0,mode='duel',kills=0
  const blocks=[],arrows=[],sparks=[]
  function reset(next=mode){
   blocks.length=arrows.length=sparks.length=0
   if(!formations.has(next))throw Error('Unknown encounter '+next)
   api.layout=-1;mode=next;events=[];zones=[];time=kills=0
   actors=formations.get(mode).layout.map(([type,x,y],id)=>{
    const {spec}=types.get(type)
    return {type,spec,id,x,y,hp:spec.hp,phase:'chase',age:0,walk:0,angle:Math.PI,
     flash:0,count:0,fx:{},contactWait:0,moving:false,attackKind:'bite',attacks:0,bites:0,contacts:0}
   })
  }
  function schedule(owner,seconds,run){events.push({owner,at:time+seconds,run})}
  function damage(w,n){
   if(!w||w.hp<=0||!Number.isFinite(n)||n<=0)return
   w.hp=Math.max(0,w.hp-n);w.flash=.15
   if(w.hp>0)return
   transition(w,'dead');w.moving=false;w.mark=null;kills++
   events=events.filter(e=>e.owner!==w)
   schedule(null,1.8,()=>{w.hidden=true})
  }
  function targets(){
   // Deliberately sparse: deleting slot 0 must never let a piercing shot re-hit slot 1.
   const slots=[]
   for(const w of actors)if(w.hp>0)slots[w.id]=w
   return slots
  }
  function step(dt,hero,hit,dead=false){
   time+=dt
   zones=zones.filter(z=>z.until>time+1e-9)
   const due=events.filter(e=>e.at<=time+1e-9)
   events=events.filter(e=>e.at>time+1e-9)
   for(const e of due)if(!e.owner||e.owner.hp>0)e.run()
   ArrowArt.advance(api,dt,hero,hit,dead)
   const strikes=[],touch=[],live=[]
   for(const w of actors){
    w.age+=dt;w.flash=Math.max(0,w.flash-dt);w.contactWait=Math.max(0,w.contactWait-dt);w.moving=false
    Conditions.step(w,api);if(!w.hp||dead)continue
    live.push(w)
    const dx=hero.x-w.x,dy=hero.y-w.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
    const strike=()=>strikes.push([w,w.angle,w.spec.damage])
    const chargeIntoCover=w.type==='EN01'&&d<=w.spec.reach&&chargeLength({...w,angle:a},blocks)>80
    if(blocks.length&&!chargeIntoCover&&w.phase==='chase'&&!Terrain.clear(blocks,w,hero,w.spec.radius-.01)){
     const waypoint=Terrain.route(w,hero,blocks)
     const vx=waypoint.x-w.x,vy=waypoint.y-w.y
     turn(w,Math.atan2(vy,vx));move(w,Math.min(w.spec.speed*dt,Math.hypot(vx,vy)))
     Terrain.correct(w,blocks,w.spec.radius)
     continue
    }
    types.get(w.type).ai({w,s:w.spec,dt,hero,d,a,strike,world:api})
   }
   for(let pass=0;pass<8;pass++){
    for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++)split(live[i],live[j])
    if(blocks.length)for(const w of live)Terrain.correct(w,blocks,w.spec.radius)
   }
   for(const w of live){
    const dx=hero.x-w.x,dy=hero.y-w.y,d=Math.hypot(dx,dy)
    if(w.spec.contactDamage&&w.contactWait<=1e-8&&d<=w.spec.contactRadius+1e-6&&!strikes.some(([attacker])=>attacker===w))
     touch.push([w,d>1e-6?Math.atan2(dy,dx):w.angle,w.spec.contactDamage,true])
   }
   for(const [w,a,amount,contact] of [...strikes,...touch]){
    if(accept(hit(Math.cos(a),Math.sin(a),amount))){
     w.contactWait=w.spec.contactCooldown;if(contact)w.contacts++
    }
   }
  }
  function draw(c,y,front,debug){
   const sorted=actors.filter(w=>!w.hidden&&((w.hp>0&&w.y>y)===front))
   for(const b of blocks)if((b.y>y)===front)sorted.push({...b,hp:1})
   sorted.sort((a,b)=>(!!a.hp)-(!!b.hp)||a.y-b.y||a.id-b.id)
   for(const w of sorted){if(w.kind){Heath.block(c,w);continue}types.get(w.type).art.draw(c,w,w.spec,debug);if(w.hp){FX.targetMark(c,w);Conditions.draw(c,w,time)}}
  }
  function speedAt(hero){
   let slow=0
   for(const z of zones)if(Math.hypot(z.x-hero.x,z.y-hero.y)<=z.radius)slow=Math.max(slow,z.slow)
   return 1-slow
  }
  const api={arrows,sparks,blocks,speedAt,reset,damage,targets,step,draw,schedule,get actors(){return actors},get time(){return time},
   get mode(){return mode},get kills(){return kills},get zones(){return zones},get pending(){return events.length}}
  reset();return api
 }
 return {define,register,world,types,formations,turn,move,diff,transition}
})()
