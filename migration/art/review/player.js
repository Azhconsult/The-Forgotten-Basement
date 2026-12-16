'use strict'
const $=id=>document.getElementById(id)
const titles=['Сбор добычи','Ковка','Добыча руды','Снятие шкур','Еда и отдых']
const labels=[['Стойка','Наклон','Захват','Подбор','Подъём'],
 ['Подготовка','Замах','Взмах','Удар','Отскок','Возврат'],
 ['Подготовка','Замах','Удар','Возврат'],['Приседание','Наклон','Движение ножом','Подъём'],
 ['Посадка','Отдых','Укус','Жевание','Подъём']]
const views=['Юг','Юго-восток','Восток','Северо-восток','Север','Северо-запад','Запад','Юго-запад']
const names=['Наковальня','Раскалённая заготовка','Искры','Медная жила','Самородок','Осколки','Молот','Кирка','Слиток']
const props=packs[5],ctx=$('scene').getContext('2d')
let a=1,d=2,index=0,elapsed=0,playing=true,objects=true,previous=0
const phase=()=>packs[a].sequence[index]
function button(parent,text,title,onClick){
  const b=document.createElement('button')
  b.textContent=text;b.title=title;b.setAttribute('aria-label',title);b.onclick=onClick
  $(parent).append(b);return b
}
function active(b,t){b.setAttribute('aria-pressed',String(t))}
function draw(c,p,i,j,x,y,scale){
  const [w,h]=p.cell,[ax,ay]=p.foot_anchor||p.pivot
  c.drawImage(p.img,i*w,j*h,w,h,Math.round(x-scale*ax),Math.round(y-scale*ay),Math.round(w*scale),Math.round(h*scale))
}
function icon(p,i,j,size){
  const el=document.createElement('canvas');el.width=el.height=size*2
  el.style.width=size+'px';el.style.height=size+'px'
  draw(el.getContext('2d'),p,i,j,size,size*(p.pivot?1:1.84),p.pivot?size/198:size*.0101*p.preview_scale)
  return el
}
function prop(id,x,y,size){
  const i=props.order.indexOf(id)
  draw(ctx,props,i%3,Math.floor(i/3),x,y,size/props.cell[0])
}
function paint(){
  const p=packs[a],i=phase(),dir=p.directions[d],f=p.contact_offsets?.[dir]
  const zoom=2.18,s=zoom*p.preview_scale,x=470,y=436
  ctx.clearRect(0,0,1000,570)
  ctx.strokeStyle='#e3d19c26';ctx.lineWidth=1.5
  for(const r of [272,282]){
    ctx.beginPath();ctx.ellipse(x,y-14,r,r*.325,0,0,Math.PI*2);ctx.stroke()
  }
  ctx.fillStyle='#06111670';ctx.beginPath();ctx.ellipse(x,y-6,106,21,0,0,2*Math.PI);ctx.fill()
  const tx=x+(f?.x||0)*s,ty=y+(f?.y||0)*s
  if(objects&&f){
    if(a===1){prop('anvil',tx+6,ty+46,125);prop('hot_ingot',tx,ty+1,60)}
    else prop('ore',tx,ty+27,123)
  }
  if(a===0&&objects&&i<=2)prop('copper',x+Math.sin(d*Math.PI/4)*93,y+Math.cos(d*Math.PI/4)*48,57)
  draw(ctx,p,i,d,x,y,s)
  if(objects&&f){
    const since=i===p.event.phase?elapsed:i===p.event.phase+1?elapsed+p.frame_ms[i-1]:Infinity
    if(since<205){
      const t=since/205
      ctx.globalAlpha=1-t*t
      prop(p.event.effect,tx,ty-28-74*t+51*t*t,125+90*t)
      ctx.globalAlpha=1
    }
  }
}
function refresh(){
  const p=packs[a],i=phase()
  $('phase').textContent=labels[a][i]
  $('count').textContent=(i+1)+' / '+p.phases.length+' · '+p.frame_ms[i]+' мс'
  for(const [k,b] of [...$('frames').children].entries())active(b,k===i)
  paint()
}
function turn(n){
  d=n
  $('direction').textContent=views[d]+' · '+packs[a].directions[d]
  for(const b of $('compass').querySelectorAll('button'))active(b,Number(b.dataset.dir)===d)
  $('frames').replaceChildren()
  labels[a].forEach((label,i)=>{
    const b=button('frames','',label,()=>seek(i))
    const num=document.createElement('span');num.textContent=i+1
    const thumb=icon(packs[a],i,d,96);thumb.removeAttribute('style')
    b.append(thumb,num)
  })
  refresh()
}
function select(n){
  a=n;index=0;elapsed=0
  $('code').textContent=packs[a].id+(a===0?'  ·  ЭТАЛОН':'  ·  НА ПРОВЕРКЕ')
  $('title').textContent=titles[a]
  $('station').hidden=a>2
  for(const [k,b] of [...$('actions').children].entries())active(b,k===a)
  turn(d)
}
function play(flag){
  playing=flag
  $('play').textContent=playing?'Ⅱ':'▶'
  $('play').setAttribute('aria-label',playing?'Пауза':'Воспроизвести')
}
function seek(i){
  play(false)
  const p=packs[a];index=p.sequence.indexOf((i+p.phases.length)%p.phases.length)
  elapsed=0;refresh()
}
function tick(now){
  const dt=Math.min(100,now-previous);previous=now
  if(playing&&!document.hidden){
    elapsed+=dt*Number($('rate').value)
    const p=packs[a],old=index
    while(elapsed>=p.frame_ms[phase()]){
      elapsed-=p.frame_ms[phase()];index=(index+1)%p.sequence.length
    }
    if(old!==index)refresh()
    else if(p.event?.effect&&objects&&[p.event.phase,p.event.phase+1].includes(phase()))paint()
  }
  requestAnimationFrame(tick)
}
function init(){
  $('mark').append(icon(props,0,2,47))
  names.forEach((name,i)=>{
    const el=icon(props,i%3,Math.floor(i/3),53);el.title=name;$('props').append(el)
  })
  titles.forEach((name,i)=>{
    const b=button('actions','',name,()=>select(i))
    const txt=document.createElement('span'),sub=document.createElement('small')
    txt.textContent=name;sub.textContent=i===0?'Эталон':packs[i].phases.length*8+' кадров'
    txt.append(sub);b.append(icon(packs[i],i===0?2:i===4?2:1,1,50),txt)
  })
  for(const n of [5,4,3,6,-1,2,7,0,1]){
    if(n===-1){const star=document.createElement('span');star.textContent='✦';$('compass').append(star)}
    else button('compass','↓↘→↗↑↖←↙'[n],views[n],()=>turn(n)).dataset.dir=n
  }
  $('play').onclick=()=>play(!playing)
  $('prev').onclick=()=>seek(phase()-1);$('next').onclick=()=>seek(phase()+1)
  $('station').onclick=()=>{objects=!objects;active($('station'),objects);paint()}
  const keys=new Set()
  window.addEventListener('keydown',e=>{
    if(e.target.tagName==='SELECT'&&['ArrowRight','ArrowLeft','Space'].includes(e.code))return
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)play(!playing)}
    if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();seek(phase()+(e.code==='ArrowRight'?1:-1))}
    if(/^Digit[1-5]$/.test(e.code))select(Number(e.code.slice(-1))-1)
    if(/^Key[WASD]$/.test(e.code)&&!e.repeat){
      keys.add(e.code)
      const x=keys.has('KeyD')-keys.has('KeyA'),y=keys.has('KeyS')-keys.has('KeyW')
      if(x||y)turn((8+Math.round(Math.atan2(x,y)*4/Math.PI))%8)
    }
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>keys.clear())
  play(true);select(1);previous=performance.now();requestAnimationFrame(tick)
}
Promise.all(packs.map(p=>{p.img=new Image();p.img.src=p.src;return p.img.decode()})).then(init)
