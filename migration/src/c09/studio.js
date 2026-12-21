const $=id=>document.getElementById(id)
const raceNames=['Человек','Нежить','Эльф','Орк','Гоблин']
const labels=['Стойка','Ходьба','Бег','Удар','Бросок','Добыча','Подбор','Зелье','Полёт','Превращение']
const dirs=['Юг','Юго-восток','Восток','Северо-восток','Север','Северо-запад','Запад','Юго-запад']
const view=$('screen'),ctx=view.getContext('2d')
let look={...defaultLook},action='idle',dir=0,frame=0,mode=0,playing=true,spin=false,kit,images
function button(parent,text,title,click){
 let b=document.createElement('button');b.textContent=text;b.title=title;b.setAttribute('aria-label',title);b.onclick=click;parent.append(b);return b
}
function active(el,flag){el.classList.toggle('on',!!flag);el.setAttribute('aria-pressed',!!flag)}
function refresh(){
 document.querySelectorAll('#crew button').forEach((b,i)=>active(b,i===look.id))
 document.querySelectorAll('#actions button').forEach((b,i)=>active(b,action===Object.keys(clips)[i]))
 document.querySelectorAll('#turn button').forEach(b=>active(b,+b.dataset.dir===dir))
 document.querySelectorAll('#views button').forEach((b,i)=>active(b,i===mode))
 for(let id of ['shield','helmet','scarf'])active($(id),look[id])
 active($('spin'),spin)
 $('caption').textContent=raceNames[look.id>>1]+' · '+(look.id%2?'Ж':'М')+'  /  '+dirs[dir]
 $('hint').textContent=({throw:'Бросок временно заменяет оружие метательным топором.',pick:'На время добычи в руке появляется кирка.',take:'Герой наклоняется за флаконом и поднимает его.',drink:'Флакон на время занимает основную руку.',shift:'В середине цикла меняется раса. Снаряжение сохраняется.',fly:'Высоту полёта видно по расстоянию до тени.',strike:'С пустой рукой для удара выдаётся меч.'})[action]||'Перетащите героя по горизонтали, чтобы повернуть его.'
 $('play').textContent=playing?'Пауза':'Старт';$('seek').max=clips[action][0]-1
 redraw()
}
function shadow(x,y,r){ctx.fillStyle='#45281840';ctx.beginPath();ctx.ellipse(x,y,r,r*.15,0,0,2*Math.PI);ctx.fill()}
function hero(d,x,y,h){
 shadow(x,y,h*.34)
 kit.paint(ctx,look,action,d,frame,x,y,h)
}
function redraw(){
 if(!kit)return
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,800,460)
 ctx.imageSmoothingQuality='high'
 if(!mode){
  let h=({fly:274,throw:185,strike:250,pick:250,run:294,walk:302})[action]||310
  hero(dir,400,action==='throw'?293:386,h)
 }else if(mode===1){
  for(let i=0;i<8;i++){
   let x=114+i%4*190,y=204+Math.floor(i/4)*157
   if(i===dir){ctx.fillStyle='#ffefb687';ctx.beginPath();ctx.roundRect(x-79,y-133,158,153,15);ctx.fill()}
   hero(i,x,action==='throw'?y-34:y-8,action==='throw'?66:action==='fly'?96:106)
   ctx.fillStyle='#68462b';ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.fillText(dirs[i],x,y+13)
  }
 }else{
  ctx.save();ctx.translate(400,323);ctx.scale(1.42,1.42)
  for(const [x,view,img,gap] of [[-166,sporeView,images.spore,13],[166,keeperView,images.keeper,22]]){
   const legs={pace:0,blend:0,feet:[-1,1].map(side=>({side,x:x+side*gap,y:0,z:0}))}
   const motion={row:2,angle:Math.PI/2,legs,pose:Array(11).fill(0)}
   view(ctx,img,{s:{x,y:0,hp:1,state:'idle'},variant:{},age:frame,keeper:motion},motion)
  }
  ctx.restore()
  hero(dir,400,323,64*1.42)
  ctx.font='600 15px system-ui';ctx.fillStyle='#654127';ctx.textAlign='center'
  ctx.fillText('Шипастый споронос',164,361);ctx.fillText('Страж грибницы',636,361)
 }
 $('counter').textContent=String(frame+1).padStart(2,'0')+' / '+clips[action][0]
 $('seek').value=frame
}
function pauseAt(f){
 let n=clips[action][0];frame=(f+n)%n;playing=false;spin=false;refresh()
}
function rotate(n){dir=(8+n)%8;spin=false;refresh()}
async function init(){
 images=await load(urls);kit=actorKit(images,heads,parts)
 raceNames.forEach((name,i)=>{
  let card=document.createElement('div');card.className='family';card.innerHTML='<span>'+name+'</span><div></div>';$('crew').append(card)
  for(let sex=0;sex<2;sex++){
   let id=i*2+sex,b=button(card.lastChild,'',name+' · '+(sex?'Ж':'М'),()=>{look.id=id;refresh()})
   let a=document.createElement('canvas');a.width=190;a.height=132;b.append(a)
   const g=a.getContext('2d'),h=rigs[id][0]
   kit.paint(g,{...defaultLook,id},'idle',0,0,95,113+h*.66,224)
  }
 })
 Object.keys(clips).forEach((key,i)=>button($('actions'),labels[i],labels[i],()=>{action=key;frame=0;playing=true;refresh()}))
 for(let d of [5,4,3,6,-1,2,7,0,1]){
  if(d<0){$('turn').append(document.createElement('span'));continue}
  button($('turn'),'↓↘→↗↑↖←↙'[d],dirs[d],()=>rotate(d)).dataset.dir=d
 }
 Array.from($('views').children).forEach((b,i)=>b.onclick=()=>{mode=i;refresh()})
 for(let k of ['coat','metal','dye','expression','weapon'])$(k).onchange=e=>{look[k]=k==='weapon'?e.target.value:e.target.selectedIndex;refresh()}
 for(let k of ['shield','scarf','helmet'])$(k).onclick=()=>{look[k]=!look[k];refresh()}
 $('reset').onclick=()=>{look={...defaultLook,id:look.id};document.querySelectorAll('aside select').forEach(s=>s.selectedIndex=0);refresh()}
 $('spin').onclick=()=>{spin=!spin;refresh()}
 $('play').onclick=()=>{playing=!playing;if(!playing)spin=false;refresh()}
 $('prev').onclick=()=>pauseAt(frame-1);$('next').onclick=()=>pauseAt(frame+1)
 $('seek').oninput=e=>pauseAt(+e.target.value)
 let x0=0,d0=0
 view.onpointerdown=e=>{
  x0=e.clientX;d0=dir;view.setPointerCapture(e.pointerId)
  if(mode===1){const y=e.offsetY/view.clientHeight*460
   rotate(Math.min(3,Math.floor(e.offsetX/view.clientWidth*4))+(y>233?4:0))}
 }
 view.onpointermove=e=>{if(mode!==1&&e.buttons===1)rotate(d0+Math.round(10*(e.clientX-x0)/view.clientWidth))}
 const keys=new Set()
 window.onkeydown=e=>{
  if(e.target.tagName==='SELECT')return
  const k=e.code
  if(k==='Space'){e.preventDefault();if(!e.repeat)$('play').click()}
  if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();pauseAt(frame+(k==='ArrowLeft'?-1:1))}
  if(/^Key[WASD]$/.test(k)){
   keys.add(k);const x=keys.has('KeyD')-keys.has('KeyA'),y=keys.has('KeyS')-keys.has('KeyW')
   if(x||y)rotate(Math.round(Math.atan2(x,y)*4/Math.PI))
  }
 }
 window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>keys.clear()
 $('save').onclick=()=>{
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=896
  kit.paint(canvas.getContext('2d'),look,action,dir,frame,512,536,340)
  const a=document.createElement('a');a.download=['c09',look.id,action,dir,frame].join('-')+'.png';a.href=canvas.toDataURL();a.click()
 }
 refresh();document.body.dataset.ready='true'
 let last=performance.now(),phase=0,turn=0
 function tick(now){
  const dt=Math.min(100,now-last);last=now
  if(playing){
   phase+=dt*.001*clips[action][1]*Number($('speed').value)
   if(phase>=1){frame=(frame+Math.floor(phase))%clips[action][0];phase%=1;redraw()}
  }
  if(spin&&(turn+=dt)>680){turn=0;dir=(dir+1)%8;refresh()}
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
init().catch(err=>{$('caption').textContent=err.message;console.error(err)})
