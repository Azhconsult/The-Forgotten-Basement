const DeathRig=(()=>{
 const duration=1.16, W=256,H=192;
 const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.imageSmoothingEnabled=false;
 let active=false,elapsed=0,dir=0,sign=1,dy=0,gear=null;
 function reset(){active=false;elapsed=0;dir=0;sign=1;dy=0;gear=null}
 function start(facing,dx,y){if(active)return false;active=true;elapsed=0;dir=facing;dy=y;sign=Math.abs(dx)>.15?Math.sign(dx):([1,2,3].includes(facing)?-1:1);return true}
 function freezeGear(slots){if(active&&!gear)gear=Object.freeze({...slots})}
 function step(dt){if(active)elapsed=Math.min(duration,elapsed+dt)}
 function pose(){const t=elapsed,frame=t<.13?0:t<.29?1:t<.47?2:t<.69?3:t<.96?4:5;return {phase:!active?'none':t<.13?'impact':t<.47?'kneel':t<.96?'fall':t<duration?'settle':'fallen',frame,elapsed,finished:active&&t>=duration-1e-8}}
 function render(ctx,images,slots,x,y,sc){if(!active)return false;freezeGear(slots);const {frame}=pose();q.clearRect(0,0,W,H);
 if(frame===0){q.drawImage(images.neutral,dir*192,0,192,192,0,0,192,192);for(const slot of ['feet','torso','arms','head','face','eyes']){const k=gear[slot];if(k)q.drawImage(images[k+'_neutral'],dir*192,0,192,192,0,0,192,192)}q.globalCompositeOperation='source-atop';q.fillStyle=`rgba(230,77,64,${.25*Math.max(0,1-elapsed/.13)})`;q.fillRect(0,0,W,H);q.globalCompositeOperation='source-over'}
 else {q.drawImage(images.deathPoses,frame*W,0,W,H,0,0,W,H);for(const slot of ['feet','torso','arms','head','face','eyes']){const k=gear[slot];if(k)q.drawImage(images[k+'_death'],frame*W,0,W,H,0,0,W,H)}}
 // Authored silhouettes and contact shadows, no sprite rotation, shear or vertical flattening.
 const widths=[35,39,48,57,73,78],heights=[12,13,16,19,22,23],shift=[0,5,12,16,22,25];
 let px=x,py=y;const mirror=frame===0?1:sign;
 if(x>=80&&x<=880&&y>=115&&y<=475){const left=frame===0?50:[0,38,33,29,22,18][frame],right=frame===0?142:[0,158,174,188,198,200][frame];const lo=(mirror===1?left-96:96-right)*sc,hi=(mirror===1?right-96:96-left)*sc;px=Math.max(47-lo,Math.min(913-hi,x));}
 ctx.save();ctx.fillStyle='rgba(20,16,12,.32)';ctx.beginPath();ctx.ellipse(px+mirror*shift[frame]*sc,py-4*sc,sc*widths[frame],sc*heights[frame],0,0,Math.PI*2);ctx.fill();ctx.translate(Math.round(px),Math.round(py));ctx.scale(mirror,1);ctx.imageSmoothingEnabled=false;ctx.drawImage(c,-96*sc,-174*sc,W*sc,H*sc);ctx.restore();return true}
 function state(){return {...pose(),active,dir,sign,gear:gear?{...gear}:null,duration}}
 return {reset,start,freezeGear,step,render,state};
})();
