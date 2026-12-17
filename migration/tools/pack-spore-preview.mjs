// Standalone inspection build for the Sporebearer only. No campaign, profile or network.
import fs from 'node:fs'
const read=path=>fs.readFileSync(path,'utf8')
const source=p=>read('migration/src/'+p+'.js')
const image=p=>'data:image/png;base64,'+fs.readFileSync('migration/art/'+p+'.png').toString('base64')
const plain=s=>s.replace(/^import .*$/gm,'').replaceAll('export ','')
const moduleText=(code,names)=>'const {'+names+'}=(()=>{\n'+plain(code)+'\nreturn {'+names+'}})();\n'
const ar=read('fantasy/src/archer.js')
const actors=read('fantasy/src/encounters.js')+'\n'+source('mycelium')+'\n'+
 ar.slice(ar.indexOf('function sees'),ar.indexOf('Encounters.define'))+
 ar.slice(ar.indexOf('const ArrowArt=')).replace(/const image=new Image\(\).*\n/,'const image={};\n')+'\n'
const adapter=`
const guardianArt=undefined
const WolfArt={indexFor:a=>Math.round(a*4/Math.PI)+2}
const Terrain={correct(){}},Conditions={step(){}},dungeonSpace=null
const dungeonMaxX=()=>880,dungeonMaxY=()=>475
function segmentDistance(x,y,a,b,c,d){
 const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
 return Math.hypot(x-a-u*t,y-b-v*t)
}
Encounters.define('keeper',{hp:138,radius:36,speed:0},()=>{},{draw(){}})
Encounters.register('duel','arena',[['keeper',480,310]])
function create(images){
 const r=Encounters.world(),p={x:250,y:372},health={dead:false}
 const hit=()=> 'immune'
 return {
  newRun(){},enter(){},guardHit:hit,
  step(){r.step(1/60,p,hit)},
  snapshot(){return {p,health,arrows:r.arrows,actors:r.actors}},
  summon:(...args)=>sprout(r,...args),
  effects(c){
   c.save()
   for(const a of r.arrows)c.drawImage(images.mycelium,0,192,64,64,a.x-14,a.y-44,28,28)
   ArrowArt.draw(c,r)
   c.restore()
  },
  groundEffects(){},actors(){},
  hubHero(c,x,y){
   c.save()
   c.fillStyle='#ffce74';c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill()
   c.restore()
  }
 }
}
`
const arena=plain(source('arena'))
 .replace("new URLSearchParams(location.search).get('boss')==='keeper'?'0':'2'","'2'")
 .replace(/ if\(location.protocol==='file:'\).*\n/,'\n')
 .replace(/<a id="back".*?<\/a>/,'<span class="offline">Автономный просмотр</span>')
 .replace('Стенд врагов</h1>','Шипастый споронос</h1>')
 .replace('Стенд врагов · The Forgotten Basement','Споронос · The Forgotten Basement')
 .replace('На стенде нет наград и записи в профиль.','Цель неуязвима. Файл работает без подключения к сети.')
 .replace('  list.forEach((v,i)=>{','  list.forEach((v,i)=>{\n   if(i!==2)return')
 .replace('<label>Каталог','<label style="display:none">Каталог')
 .replace('<label>Модель','<label style="display:none">Модель')
 .replace('ПРОТИВНИК','ИСПЫТАНИЕ')
 .replace("if(e.target.tagName==='SELECT')return","if(e.target.tagName==='SELECT'&&e.code!=='Space')return")
 .replace(' populate()\n last='," for(const select of main.querySelectorAll('select'))select.addEventListener('change',()=>select.blur())\n populate()\n last=")
if(arena.includes('import.meta')||!arena.includes('if(i!==2)return'))throw Error('arena source changed')
const code=moduleText(read('migration/art/dungeon-003/guardian/boss-rules.mjs'),'ATTACKS,newGuardian,hurtGuardian,tickGuardian,direction')+
 moduleText(source('roster091'),'floors')+moduleText(source('boss-pool'),'selectBoss')+
 moduleText(source('volley'),'volley')+moduleText(source('spore'),'sporeFrame,drawSpore')+
 moduleText(source('guardian').replace('&&images.attack092','&&images.death092'),'Guardian')+moduleText(source('dungeon-large-art'),'paintDungeonLarge')+
 moduleText(source('arena-timeline'),'ArenaTimeline,previousPoseTick,nextPoseTick')+
 moduleText(source('spore-motion'),'SporeMotion,sample,track')+moduleText(source('spore-paint'),'paintSpore,paintBud')+
 moduleText(actors+adapter,'create')+arena
const assets={sporeParts:image('092/arena/spore'),mycelium:image('campaign/props'),biomeFloor:image('dungeon-003/biome/floor'),death092:image('092/death')}
const launch="startArena("+JSON.stringify(assets)+",create,'0.9.2').catch(e=>{document.querySelector('main').textContent='Ошибка запуска. '+e.message})"
const html=`<!doctype html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Споронос · TECH 0.9.2</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;font:16px system-ui,sans-serif}
main{margin:auto}h1{font:32px Georgia,serif;margin:6px 0}
button,select{font:inherit;font-size:14px;color:#f8e9d8;cursor:pointer;border:1px solid #625361;border-radius:6px;background:#322e39}
button:disabled{opacity:.5;cursor:default}
label{gap:6px}.offline{color:#d9af75;font-size:14px} .well,aside{border-radius:12px;overflow:hidden}
@media(max-width:600px){.offline{display:none}.desk aside{display:flex;flex-direction:column}}
</style></head><body><main>Загрузка арены…</main><script>
'use strict';
${code}
${launch}
</script></body></html>`
fs.writeFileSync('migration/reports/arena-spore/Spore-Arena.html',html)
