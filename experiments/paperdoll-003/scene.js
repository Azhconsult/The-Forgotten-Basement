const $=id=>document.getElementById(id)
const fits=['human','troll'],titles=['Человек','Тролль'],angles=['Юг','Юго-восток','Восток','Северо-восток','Север','Северо-запад','Запад','Юго-запад']
let count=2,dir=3,dye='guard',playing=true,elapsed=0,scene,cache,actors=[],held=[],last=0,frames=0
function refresh(){
 if(!scene)return
 const chosen=fits.map((f,i)=>$('solo'+i).checked?[dye,+$('pads').checked,+$('cape').checked].join(':'):'plain')
 const keys=fits.map((f,i)=>cache.get(f,chosen[i],assets))
 const pair=count===2
 while(actors.length>count)actors.pop().destroy()
 for(let i=0;i<count;i++){
   const j=i%2
   const a=actors[i]??(actors[i]=scene.add.image(0,0,keys[j]))
   a.setVisible(true).setTexture(keys[j],dir*4).setOrigin(.5,104/112)
   const cols=Math.ceil(Math.sqrt(count*2.6)),rows=Math.ceil(count/cols)
   a.setScale(pair?(j?3.15:2.68):Math.min(1,370/rows/94))
   a.setPosition(pair?250+j*500:1000*((i%cols)+.5)/cols,pair?350:390*(1+Math.floor(i/cols))/rows)
 }
 held.forEach(k=>cache.release(k));held=keys
 $('stage').classList.toggle('crowd',!pair)
 $('mem').textContent=(cache.bytes/1048576).toFixed(2)+' / 7 МиБ'
 $('builds').textContent=cache.builds+' / '+cache.evicted
 $('direction').textContent=angles[dir]
 document.querySelectorAll('[data-dir]').forEach(b=>b.ariaPressed=String(+b.dataset.dir===dir))
 document.querySelectorAll('[data-dye]').forEach(b=>b.ariaPressed=String(b.dataset.dye===dye))
 draw()
}
function phase(j){
 const times=spec.fits[fits[j]].ms
 let t=elapsed%times.reduce((a,b)=>a+b,0)
 for(let i=0;i<4;i++){if(t<times[i])return i;t-=times[i]}
 return 0
}
function draw(){
 const poses=[phase(0),phase(1)]
 for(let i=0;i<count;i++){
   const a=actors[i],j=i%2,frame=dir*4+poses[j]
   if(a.frame.name!==frame)a.setFrame(frame)
   if(count>2){
     const cols=Math.ceil(Math.sqrt(count*2.6)),rows=Math.ceil(count/cols)
     const tx=(i%cols+.5)/cols,ty=(Math.floor(i/cols)+.5)/rows
     const speed=elapsed*(j?0.000034:0.000056),angle=dir*Math.PI/4
     a.x=20+960*((tx+speed*Math.sin(angle)%1+1)%1)
     a.y=40+345*((ty+speed*Math.cos(angle)%1+1)%1)
   }
 }
}
function create(){
 scene=this;cache=new LookCache(this.textures)
 this.events.once('shutdown',()=>cache.dispose())
 $('load').hidden=true
 $('renderer').textContent=this.game.renderer.type===Phaser.WEBGL?'WebGL':'Canvas'
 refresh()
}
function update(now,delta){
 if(playing){elapsed+=delta*Number($('speed').value);draw()}
 if(!last)last=now;frames++
 if(now-last>750){$('fps').textContent=Math.round(1000*frames/(now-last))+' FPS';frames=0;last=now}
}
function toggle(){playing=!playing;$('play').textContent=playing?'Ⅱ  Пауза':'▶  Продолжить'}
function turn(n){dir=(n+8)%8;refresh()}
function start(){
 document.getElementById('renderer').onclick=()=>{location.hash=location.hash==='#webgl'?'canvas':'webgl';location.reload()}
 document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>turn(+b.dataset.dir))
 document.querySelectorAll('[data-dye]').forEach(b=>b.onclick=()=>{dye=b.dataset.dye;refresh()})
 $('amount').onchange=e=>{count=+e.target.value;refresh()}
 $('pads').onchange=$('cape').onchange=$('solo0').onchange=$('solo1').onchange=refresh
 $('play').onclick=toggle
 $('step').onclick=()=>{if(playing)toggle();elapsed+=100;draw()}
 window.addEventListener('keydown',e=>{
   if(e.target.tagName==='SELECT'||e.ctrlKey||e.altKey||e.metaKey)return
   if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
   if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();turn(dir+(e.code==='ArrowRight'?1:-1))}
 })
 new Phaser.Game({type:location.hash==='#webgl'?Phaser.AUTO:Phaser.CANVAS,parent:'game',width:1000,height:400,
  transparent:true,banner:false,render:{roundPixels:true},fps:{target:60},scene:{create,update}})
}
Promise.all(Object.values(assets).flatMap(f=>Object.keys(f).map(async k=>{
 const img=new Image();img.src=f[k];await img.decode();f[k]=img
}))).then(start).catch(e=>{$('load').textContent=String(e)})
