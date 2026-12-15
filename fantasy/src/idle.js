// C07 V5.5.1 — independent standing poses; original walk and throw atlases untouched.
const IdleRig=(()=>{
 let elapsed=0,enabled=true,baseKey='',frameKey='',mode='breath';
 const base=document.createElement('canvas'),out=document.createElement('canvas');base.width=out.width=192;base.height=out.height=192;
 const bc=base.getContext('2d'),oc=out.getContext('2d');bc.imageSmoothingEnabled=oc.imageSmoothingEnabled=false;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const envelope=(x,d)=>smooth(x/.65)*smooth((d-x)/.65);
 function params(t){const u=t%30,phase=Math.floor((t%2.8)/2.8*6),breath=[0,.25,.75,1,.75,.25][phase]*smooth(t/.35);let sway=0,lift=0,shoulder=0,gesture='breath';
 if(u>=7&&u<9.3){let e=envelope(u-7,2.3);sway=4.5*e;lift=-.5*e;gesture='weight-right'}
 else if(u>=14&&u<16.3){let e=envelope(u-14,2.3);sway=-4.5*e;lift=-.5*e;gesture='weight-left'}
 else if(u>=23&&u<25.3){let e=envelope(u-23,2.3);lift=2*e;shoulder=.035*e;gesture='stretch'}
 return {breath,sway,lift,shoulder,gesture,phase};}
 function update(dt,busy){if(busy){elapsed=0;mode='breath'}else{elapsed+=dt;mode=enabled?params(elapsed).gesture:'static'}}
 function reset(){elapsed=0;mode='breath';frameKey=''}
 function seek(t){elapsed=t;mode=params(t).gesture;frameKey=''}
 function toggle(){enabled=!enabled;frameKey='';mode=enabled?params(elapsed).gesture:'static';return enabled}
 function render(context,images,slots,dir,x,y,sc){
 const k=dir+'|'+JSON.stringify(slots);if(k!==baseKey){baseKey=k;frameKey='';bc.clearRect(0,0,192,192);bc.drawImage(images.neutral,dir*192,0,192,192,0,0,192,192);for(const slot of ['feet','torso','arms','head','face','eyes']){const g=slots[slot];if(g)bc.drawImage(images[g+'_neutral'],dir*192,0,192,192,0,0,192,192)}}
 const f=Math.floor(elapsed*12),fk=k+'|'+(enabled?f:'static');if(fk!==frameKey){frameKey=fk;const a=enabled?params(f/12):{breath:0,sway:0,lift:0,shoulder:0};oc.clearRect(0,0,192,192);
 for(let dy=0;dy<192;dy++){
 // Deform upper body only. Pelvis, trousers, boots and both soles are fixed.
 const w=smooth((145-dy)/75),chest=Math.exp(-(((dy-114)/25)**2))*w;
 const sy=Math.max(0,Math.min(191,Math.round(dy+(1.6*a.breath+a.lift)*w)));
 const dx=Math.round(a.sway*w),scale=1+(a.breath*.018+a.shoulder)*chest,width=Math.round(192*scale);
 oc.drawImage(base,0,sy,192,1,Math.round((192-width)/2)+dx,dy,width,1);
 }}context.drawImage(out,Math.round(x-96*sc),Math.round(y-174*sc),Math.round(192*sc),Math.round(192*sc));}
 return {update,reset,seek,toggle,render,state:()=>({elapsed,enabled,mode,...params(elapsed)}),pixels:()=>Array.from(oc.getImageData(0,0,192,192).data)};
})();
