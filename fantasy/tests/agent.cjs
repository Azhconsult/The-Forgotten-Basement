// Fixed-step C07 simulation. Only eight-direction steering and aiming, no direct hits.
const load=require('./canvas.cjs')
process.chdir(__dirname)
load('preview.html').then(({ev})=>{
 const stats=ev(`() => {
 const results=[]
 for(const mode of ['pack','trail','ambush'])for(let layout=0;layout<3;layout++){
  $('landscape').value=String(layout);chooseRoom(mode);FX.resetConfig()
  let tick=0
  for(;tick<2700&&WolfLab.targets().length&&!HurtRig.state().dead;tick++){
   const r=WolfLab.room,live=r.actors.filter(w=>w.hp)
   const priority=w=>Math.hypot(w.x-p.x,w.y-p.y)+(Terrain.clear(r.blocks,p,w,3)?0:400)
   const w=live.sort((a,b)=>priority(a)-priority(b))[0]
   const dx=w.x-p.x,dy=w.y-p.y+10,d=Math.hypot(dx,dy)
   const target=direction(dx,dy),[vx,vy]=vectors[target],cross=(vy*dx-vx*dy)/Math.hypot(vx,vy)
   pointerAim=target
   let x=0,y=0
   if(!Terrain.clear(r.blocks,p,w,4)){
    const q=Terrain.route({...p,spec:{radius:16}},w,r.blocks);x=q.x-p.x;y=q.y-p.y
   }else if(d>260){x=dx;y=dy}
   else if(Math.abs(cross)>8){x=vy*Math.sign(cross);y=-vx*Math.sign(cross)}
   else if(d<95&&w.type==='EN02'){x=-vx;y=-vy}
   pointerDir=x||y?direction(x,y):null
   update(1/60)
  }
  results.push({mode,layout,ticks:tick,hp:HurtRig.state().hp,kills:WolfLab.room.kills,win:!WolfLab.targets().length&&!HurtRig.state().dead})
 }
 return results
 }`)
 console.log(JSON.stringify(stats))
 require("node:assert/strict")(stats.length===9&&stats.every(r=>r.win&&r.ticks<2700&&r.hp>0))
})
