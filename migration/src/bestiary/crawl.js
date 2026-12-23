import parts from '../../art/bestiary/game/larva.json' with {type:'json'}
// Dimensions in world pixels. A stride measures actual travel after collisions.
// Separate anchors for the skull and each sliding band, front to back.
export const rigs={
 cen090:{stride:22,front:14,gap:11,head:29,ring:29,sizes:[1,1,1.08,.84,.83]},
 cen091:{stride:25,front:16,gap:10,head:27,ring:25,sizes:[1,.94,1,.97,.88,.79,.78]},
 cen092:{stride:24,front:15,gap:11,head:29,ring:28,sizes:[1,1.04,1,.93,.8,.82]},
 cen093:{stride:13,front:8,gap:7,head:17,ring:16,sizes:[1,1,.86,.81]},
 cen094:{stride:19,front:14,gap:10,head:28,ring:28,sizes:[1,1.04,1.08,.87,.8]}
}
const inkWidths={cen090:[51,47,43],cen091:[51,34,43],cen092:[51,39,43],cen093:[65,47,43]}
const tau=2*Math.PI
const sat=x=>Math.max(0,Math.min(x,1))
const smooth=x=>sat(x)**2*(3-2*sat(x))
export function advanceCrawl(w,m,d){
 const rig=rigs[w.type]
 if(!rig)return
 const k=w.spec.skill
 const airborne=w.phase==='active'&&(k==='dig'||k==='leap')
 const g=m.crawl??={length:0,amp:0,path:[],joints:rig.sizes.map(()=>({})),heading:m.turn}
 if(k==='dig'&&airborne){
  const earth=g.earth??=[]
  if(!earth.length||Math.hypot(w.x-earth[0].x,w.y-earth[0].y)>8){
   earth.unshift({x:w.x,y:w.y})
   if(earth.length>6)earth.pop()
  }
 }else if(g.earth)g.earth.length=0
 if(d>22||airborne||g.airborne)g.path.length=0
 g.airborne=airborne
 const walking=w.phase==='chase'&&d>0&&d<=5
 if(walking)g.length+=d
 g.amp+=((walking?Math.min(1,d*1.65):0)-g.amp)*.28
 // Record a bounded centreline. Project the foremost anchors along the
 // current tangent. The back follows the recorded bend, not the new heading.
 const path=g.path
 if(!path.length||Math.hypot(w.x-path[0].x,w.y-path[0].y)>.6){
  const node=path.length>=88?path.pop():{}
  node.x=w.x;node.y=w.y
  path.unshift(node)
 }
 const facing=w.phase==='chase'?m.turn:w.angle
 g.heading+=Math.max(-.19,Math.min(.19,Math.atan2(Math.sin(facing-g.heading),Math.cos(facing-g.heading))))
 const hx=Math.cos(g.heading),hy=Math.sin(g.heading)
 const wind=w.phase==='windup',active=w.phase==='active',recover=w.phase==='recovery'
 const u=wind?smooth(w.age/w.wind):0,v=active?sat(w.age/w.spec.active):0
 const land=recover?1-smooth(w.age/.21):0
 const arch=k==='leap'&&active?4*v*(1-v):0
 const load=wind?u:active?1-smooth(v*5):0
 const snap=active&&k==='chain'?Math.sin(Math.PI*v):0
 const rear=k==='spikes'?(wind?u:active?1-smooth((v-.67)*3):0):0
 const submerge=k==='dig'?load:0
 const n=rig.sizes.length
 const frontLift=22
 for(let i=0;i<n;i++){
  const joint=g.joints[i],t=i/(n-1)
  // The head plants as the contraction reaches the belly. A near-zero
  // forward velocity during the grip prevents sliding at either end.
  joint.drive??=0
  joint.drive+=(g.amp-joint.drive)*(1-.72*t)
  const phase=g.length/rig.stride*tau-3.85*t
  const wave=joint.drive*rig.stride/tau*(1.12*Math.sin(phase)+.065*Math.sin(2*phase))
  const squeeze=(.5+.5*Math.sin(phase))*joint.drive
  const centre=rig.front-i*rig.gap
  const along=centre*(1-.28*load+.22*snap+.09*land-.13*arch)+wave
  let x=w.x,y=w.y,back=-along
  if(back>0){
   for(const node of path){
    const dx=node.x-x,dy=node.y-y,span=Math.hypot(dx,dy)
    if(span>back){x+=dx*back/span;y+=dy*back/span;back=0;break}
    x=node.x;y=node.y;back-=span
   }
  }
  joint.x=x-back*hx
  joint.y=w.y+(y-back*hy-w.y)*.76
  joint.lift=arch*(54+10*(1-t))+(1-t)**2*rear*frontLift+snap*(1-t)*5+
   Math.sin(Math.PI*t)*((rig.gap*.67)*squeeze+5*load)+
   (1-g.amp)*Math.sin(m.clock*3.8-t*3)*.65+1.6*squeeze
  joint.width=(i===0?rig.head:rig.ring)*rig.sizes[i]*(1+.075*squeeze+.07*load)
  joint.height=joint.width*(1+.09*squeeze-.16*load-.15*land)
  joint.bury=submerge*38*(1-t*.42)
  if(i){
   const prev=g.joints[i-1]
   const dx=joint.x-prev.x,dy=joint.y-joint.lift-prev.y+prev.lift
   const gap=Math.hypot(dx,dy),max=.39*(prev.width+joint.width)
   if(gap>max){
    joint.x=prev.x+dx*max/gap
    joint.lift=joint.y-prev.y+prev.lift-dy*max/gap
   }
  }
 }
}
export function drawCrawl(c,w,img,shadows=true){
 const g=w.motion.crawl,art=parts[w.spec.art??w.type],joints=g.joints
 const side=-w.motion.side
 const stamp=(index,x,y,width,height,flip,cut=Infinity)=>{
  const [u,v,a,b]=art[index]
  // Phaser queues sprites separately from vector paths. Crop the source
  // rectangle itself at the soil line while diving.
  const rows=Math.min(b,Math.round((.5+(cut-y)/height)*b))
  if(rows<1)return
  c.save();c.translate(x,y)
  if(flip<0)c.scale(-1,1)
  c.drawImage(img,u,v,a,rows,-width/2,-height/2,width,height*rows/b)
  c.restore()
 }
 c.save()
 if(w.flash>.01)c.filter='brightness(1.7)'
 if(w.rising>0)c.globalAlpha=Math.max(.15,1-w.rising/.4)
 const burrow=w.spec.skill==='dig'&&w.phase==='windup'
 c.fillStyle='#1f101c40'
 if(shadows)for(const q of joints){
  c.beginPath()
  const z=1-.004*Math.max(0,q.lift)
  c.ellipse(q.x,q.y,q.width*.47*z,4*z,0,0,tau)
  c.fill()
 }
 // Draw from tail to head. On a northbound run, the spine occludes the face.
 const north=Math.sin(g.heading)<-.58
 for(let k=0;k<joints.length;k++){
  const i=north?k:joints.length-1-k,q=joints[i],tail=i===joints.length-1
  const index=i===0&&!north?0:tail?2:1
  const rect=inkWidths[w.spec.art??w.type][index]
  const factor=92/rect
  const y=q.y+4-q.height*.55-q.lift+q.bury
  stamp(index,q.x,y,q.width*factor,q.height*factor,side,burrow?q.y+4:Infinity)
  if(art[3]&&i>0&&!tail){
   const f=q.width*(1.8-i*.15)
   stamp(3,q.x,y-q.height*.58,f,f,side)
  }
 }
 c.restore()
}
