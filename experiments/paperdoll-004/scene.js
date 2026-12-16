const $=id=>document.getElementById(id)
const fits=['human','troll'],titles=['Человек','Тролль'],angles=['Юг','Юго-восток','Восток','Северо-восток','Север','Северо-запад','Запад','Юго-запад']
let count=0,dir=1,dye='guard',playing=true,elapsed=0,scene,cache,actors=[],held=[],last=0,frames=0
let activeDir=1,cols=1,rows=1,sin=0,cos=0
function mount(keys){
 cols=Math.ceil(Math.sqrt(count*2.6));rows=Math.ceil(count/cols)
 sin=Math.sin(activeDir*Math.PI/4);cos=Math.cos(activeDir*Math.PI/4)
 const pair=count===2
 while(actors.length>count)actors.pop().destroy()
 for(let i=0;i<count;i++){
   const j=i%2
   const a=actors[i]??(actors[i]=scene.add.image(0,0,keys[j]))
   a.setVisible(true).setTexture(keys[i%keys.length],0).setOrigin(.5,104/112)

   a.setScale(pair?(j?3.15:2.68):Math.min(1,370/rows/94))
   a.u=(i%cols+.5)/cols;a.v=(Math.floor(i/cols)+.5)/rows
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
 const dx=[elapsed*.000056*sin%1,elapsed*.000034*sin%1]
 const dy=[elapsed*.000056*cos%1,elapsed*.000034*cos%1]
 for(let i=0;i<count;i++){
   const a=actors[i],j=i%2,frame=poses[j]
   if(a.frame.name!==frame)a.setFrame(frame)
   if(count>2){
  
     a.x=20+960*((a.u+dx[j]+1)%1)
     a.y=40+345*((a.v+dy[j]+1)%1)
   }
 }
}
function create(){
 scene=this;cache=new LookCache(this.textures)
 this.events.once('shutdown',()=>{revision++;pending.length=0;cache.dispose();rawCloth.clear();scene=null})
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
 $('mix').onchange=$('cut').onchange=$('amount').onchange=refresh
 $('pads').onchange=$('cape').onchange=$('solo0').onchange=$('solo1').onchange=refresh
 $('play').onclick=toggle
 $('step').onclick=()=>{if(playing)toggle();elapsed+=100;draw()}
 window.addEventListener('keydown',e=>{
   if(measuring||e.target.tagName==='SELECT'||e.ctrlKey||e.altKey||e.metaKey)return
   if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
   if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();turn(dir+(e.code==='ArrowRight'?1:-1))}
 })
 new Phaser.Game({type:location.hash==='#webgl'?Phaser.AUTO:Phaser.CANVAS,parent:'game',width:1000,height:400,
  transparent:true,banner:false,render:{roundPixels:true},fps:{target:60},scene:{create,update}})
}
Promise.all(Object.values(assets).flatMap(f=>Object.keys(f).map(async k=>{
 const img=new Image();img.src=f[k];await img.decode();f[k]=img
}))).then(start).catch(e=>{$('load').textContent=String(e)})
