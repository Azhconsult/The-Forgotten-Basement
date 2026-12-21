// Artwork in local joint coordinates. Rasterized once by build.cjs.
function wardrobe(){
 const a=document.createElement('canvas');a.width=2048;a.height=2048
 const c=a.getContext('2d'),frames={}
 const ink='#291710',leather=['#995f37','#704127','#492718'],cuff=['#b77438','#9b582d','#683519'],gold=['#ffe08a','#ffb42c','#ce7718'],steel=['#f1dbc3','#baa18e','#73594b'],pants=['#674838','#4b322a','#34221e'],sage=['#84825a','#5a6043','#3d402c'],linen=['#ffe1a3','#e9c38b','#bf8955'],red=['#e86938','#c24527','#873021']
 let u=0,v=0,row=0
 function part(key,x,y,w,h,paint){
  if(u+w>2048){v+=row+3;row=u=0}
  if(v+h>2048)throw Error('overflow')
  frames[key]=[u,v,w,h,x,y]
  c.save();c.translate(u-x,v-y);c.lineJoin=c.lineCap='round';paint();c.restore()
  u+=w+3;row=Math.max(row,h)
 }
 function fill(color,y,t){
  if(typeof color==='string')return color
  const g=c.createLinearGradient(-18,y,20,t);color.forEach((s,i)=>g.addColorStop(i/(color.length-1),s));return g
 }
 function p(path,color,y=-26,t=28,stroke=5){
  const q=new Path2D(path);c.fillStyle=fill(color,y,t);c.fill(q)
  if(stroke){c.lineWidth=stroke;c.strokeStyle=ink;c.stroke(q)}
 }
 function detail(d,color='#fff0c070'){p(d,color,0,1,0)}
 function box(x,y,w,h,r,col,s=5){let q=new Path2D();q.roundRect(x,y,w,h,r);c.fillStyle=fill(col,y,y+h);c.fill(q);if(s){c.strokeStyle=ink;c.lineWidth=s;c.stroke(q)}}
 for(const [k,col] of [linen,cuff,steel,linen].entries())for(let d=0;d<5;d++){
  const back=d>2,shift=[0,24,44,-24,0][d],tip=d===2?39:d%2?shift:0
  part('coat'+k+d,-70,-13,140,146,()=>{
   p('M-51 9 Q0 -10 51 9 L42 75 L55 105 '+(k===3?'L40 104 L33 117 L22 109 L11 126 L-1 110 L-15 119 L-26 104 L-45 114':'Q38 112 '+(tip+10)+' 111 L'+tip+' 91 L'+(tip-10)+' 111 Q-42 110 -55 104')+' Z',col,0,108)
   detail('M-49 14 L-21 26 L-34 75 L-48 103 L-41 74Z','#4a25183b')
   if(k===1||k===3)p('M-45 61 L36 4 L47 15 L-43 82Z',leather,19,64,4)
   if(k===2){
    p('M-46 17 Q0 5 46 17 L40 54 Q0 81 -40 54Z',steel,19,66)
    detail('M-38 25 L-9 22 L-31 45 L-36 43Z')
   }
   p('M-47 64 Q0 70 47 64 L47 88 Q0 92 -47 88Z',leather,60,90)
   if(!back&&d<2){c.translate(shift,78);if(d)c.scale(.86,1)
    box(-20,-16,40,32,8,gold,4);box(-10,-7,20,14,3,pants,3);detail('M-14 -12H13L-13 -8Z')}
  })
 }
 for(let d=0;d<5;d++)part('tie'+d,-83,-20,166,86,()=>{
  const x=[0,26,52,-26,0][d]
  p('M-68 5 Q-66 -10 -40 -11 Q0 -4 42 -11 Q68 -11 68 7 L'+x+' 46 Z',red,-10,47,6)
  detail('M-59 5 Q0 22 58 2 L'+x+' 31Z','#76221591')
  detail('M-52 -4 Q-27 4 24 -2 Q-19 10 -52 -4','#ff9c5552')
 })
 part('tail',-124,-27,136,68,()=>{p('M4 4 Q-63 -46 -117 6 Q-95 4 -80 27 Q-48 9 2 22Z',red);detail('M-113 5 Q-60 -7 -28 10 Q-60 8 -80 23Z','#76221580')})
 for(const [name,col] of Object.entries({thigh:pants,arm0:['#ffd69b','#ffb66d','#cf7048'],arm1:['#e4d7ae','#c5b88e','#8d805e'],arm2:['#ffd69b','#ffb66d','#cf7048'],arm3:['#d6c750','#b8a937','#877c22'],arm4:['#e6d65c','#c7b841','#8d8229']})){
  if(name==='arm2'){frames.arm2=frames.arm0;continue}
  part(name,-30,-24,60,111,()=>{p('M-22 5 Q-22 -15 0 -16 Q23 -16 22 6 L20 61 Q20 79 1 79 Q-20 79 -20 61Z',col,-5,74,6)})
 }
 part('hips',-54,-18,108,58,()=>box(-47,-12,94,46,16,pants))
 for(const [k,col] of [sage,cuff,steel].entries())part('sleeve'+k,-38,-34,76,80,()=>{
  p('M-25 23 Q-27 -12 -3 -20 Q24 -26 31 16 Q9 26 -25 23Z',col,-25,27,6)
  if(k){p('M-30 10 Q-27 -29 -1 -26 Q25 -27 33 4 Q6 18 -30 10Z',col,-26,12);detail('M-21 -3 Q-15 -24 6 -19 Q-11 -15 -15 0Z')}
 })
 for(let k=0;k<2;k++){
  const col=k?steel:leather
  for(let d=0;d<3;d++)part('boot'+k+d,-42,-79,101,87,()=>{
   let outline=['M-27 -58 L26 -58 L26 -37 Q48 -33 46 -9 Q42 1 -24 -4 Q-34 -8 -27 -58Z','M-25 -60 H25 L26 -39 Q50 -38 53 -12 Q53 -3 39 -3 H-18 Q-28 -3 -28 -14 Z','M-27 -58 H26 L32 -16 Q35 1 19 -3 H-17 Q-33 -3 -30 -17Z'][d]
   p(outline,col,-56,-4,6)
   detail(d===2?'M-19 -31 L17 -31 L18 -12 L-19 -12Z':'M-7 -16 Q2 -37 23 -31 Q34 -29 38 -17 Q18 -23 -7 -16Z','#ffd39c24')
   p('M-29 -63 Q-28 -72 -21 -70 Q0 -65 23 -70 Q30 -71 32 -49 Q34 -37 -24 -40 Q-34 -40 -29 -63Z',k?steel:cuff,-73,-36)
  })
  for(let open=0;open<2;open++)part('hand'+k+open,-41,-55,94,94,()=>{
   p(open?'M-26 -21 Q-34 5 -19 20 Q0 30 18 21 L39 13 Q50 8 38 1 L22 0 Q38 -13 21 -20Z':'M-25 -23 Q-37 12 -18 21 Q5 32 15 18 Q32 16 26 -15 L21 -26Z',col,-24,24,6)
   p('M12 17 Q4 3 12 0 Q20 -4 23 10 Q21 19 12 17',col,0,19,3)
   p('M-31 -40 Q-31 -47 -20 -46 L21 -46 Q31 -46 31 -21 Q26 -16 -28 -19 Q-34 -20 -31 -40Z',k?steel:cuff,-47,-16,5)
  })
 }
 for(const key of ['sword','axe','hammer','pick'])part(key,-64,-158,128,203,()=>{
  box(-10,-121,20,151,7,leather);box(-14,19,28,17,5,gold)
  if(key==='sword'){
   p('M-21 -41 L-21 -120 L0 -150 L21 -120 L21 -41Z',steel,-141,-30,6)
   detail('M-17 -46 V-118 L0 -144 V-46Z','#fff2d6c7')
   box(-35,-48,70,21,5,gold)
  }else if(key==='axe'){
   p('M-42 -145 Q-55 -103 -41 -76 Q-9 -113 38 -82 Q58 -116 40 -145 Q0 -114 -42 -145Z',steel,-145,-80,6)
   detail('M-40 -136 Q-48 -104 -41 -85 L-34 -93 L-32 -128Z')
  }else if(key==='hammer'){
   box(-48,-142,96,55,9,steel);box(-18,-149,36,68,6,steel);detail('M-38 -134 H-24 L-39 -111Z')
  }else p('M-58 -89 Q-7 -161 58 -89 Q8 -110 -58 -89Z',steel,-138,-95)
 })
 part('shield',-66,-74,132,148,()=>{
  box(-58,-68,116,136,58,steel,6);box(-45,-54,90,108,45,cuff,4)
  for(let i of [-23,0,23])p('M'+i+' -42l-5 84',ink,0,1,3)
  box(-19,-23,38,46,19,steel,4)
  for(let i=0;i<8;i++){let t=i*Math.PI/4;box(51*Math.cos(t)-3,61*Math.sin(t)-3,6,6,3,'#fff0c4',0)}
 })
 part('potion',-37,-83,74,96,()=>{
  p('M-11 -46 L-11 -65 H11 V-46 Q42 -19 20 1 Q0 15 -20 1 Q-42 -19 -11 -46Z',['#fffce7','#88e1d6','#347b71'],-65,8)
  box(-15,-74,30,17,3,cuff,4);detail('M-21 -15 Q-24 -34 -9 -36 L-14 -13Z')
 })
 for(let d=0;d<5;d++)part('helm'+d,-82,-142,164,151,()=>{
  p('M-66 -30 Q-72 -128 -2 -129 Q64 -127 66 -55 L65 -25 L43 -16 L39 -65 L-39 -65 L-44 -15Z',steel,-131,-29,6)
  if(d>=3)p('M-65 -65 H65 V-24 Q0 1 -65 -25Z',steel,-85,-5)
  else {
   const shift=[0,20,47][d]
   p('M-64 -69H'+(shift-40)+'V-14H-61Z',steel,-85,-21)
   if(d)p('M40 -69H65V-24H40Z',steel,-85,-21)
  }
  p('M-71 -79 Q0 -100 71 -79 L70 -53 Q0 -64 -70 -53Z',steel,-88,-53)
  for(let x of [-43,-20,3,26,49])box(x,-78,6,15,3,ink,0)
  detail('M-51 -92 Q-34 -124 1 -121 Q-27 -114 -40 -95Z')
 })
 return {frames,url:a.toDataURL()}
}
