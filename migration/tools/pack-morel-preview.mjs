// Reproducible one-boss inspection build. Uses the real encounter controller and an immortal inspection target.
import fs from 'node:fs'
function buildPreview(read,image,assets){
 const source=p=>read('migration/src/'+p+'.js')
 const plain=s=>s.replace(/^import .*$/gm,'').replaceAll('export ','')
 const mod=(code,names)=>'const {'+names+'}=(()=>{\n'+plain(code)+'\nreturn {'+names+'}})();\n'
 const ar=read('fantasy/src/archer.js')
 const actors=read('fantasy/src/encounters.js')+'\n'+source('mycelium')+'\n'+ar.slice(ar.indexOf('function sees'),ar.indexOf('Encounters.define'))+ar.slice(ar.indexOf('const ArrowArt=')).replace(/const image=new Image\(\).*\n/,'const image={};\n')+'\n'
 const adapter=`
let guardianArt,images,p,WolfLab
const WolfArt={indexFor:a=>Math.round(a*4/Math.PI)+2}
const Terrain={correct(){}},Conditions={step(){}},dungeonSpace=null
const dungeonMaxX=()=>880,dungeonMaxY=()=>475
function segmentDistance(x,y,a,b,c,d){
 const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
 return Math.hypot(x-a-u*t,y-b-v*t)
}
Encounters.define('keeper',{hp:138,radius:36,speed:0},()=>{},{draw(){}})
Encounters.register('duel','arena',[['keeper',480,310]])
function create(textures){
 images=textures;guardianArt=undefined
 const r=Encounters.world(),hero={x:250,y:372},health={dead:false}
 p=hero;WolfLab={room:r}
 const hit=()=> 'immune'
 return {
  newRun(){},enter(){},guardHit:hit,guardArt(fn){guardianArt=fn},
  step(){r.step(1/60,hero,hit)},
  snapshot(){return {p:hero,health,arrows:r.arrows,actors:r.actors}},
  summon:(...args)=>sprout(r,...args),
  effects(c){
   c.save()
   for(const a of r.arrows){
    if(a.keeperFire){c.save();c.translate(a.x,a.y-30);c.rotate(a.a);keeperFire(c);c.restore()}
    else c.drawImage(images.mycelium,0,192,64,64,a.x-14,a.y-44,28,28)
   }
   ArrowArt.draw(c,r)
   c.restore()
  },
  groundEffects(){},
  actors(c,front){
   for(const w of r.actors.filter(w=>(w.type==='runner'||w.keeperHurtbox)&&!w.hidden&&((w.hp>0&&w.y>hero.y)===front)).sort((a,b)=>a.y-b.y)){
    if(w.keeperHurtbox)guardianArt?.(c,images,'body');else animatedMob.draw(c,w)
   }
  },
  hubHero(c,x,y){
   c.save();c.fillStyle='#ffce74';c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();c.restore()
  }
 }
}
`
 const arena=plain(source('arena'))
 .replace("new URLSearchParams(location.search).get('boss')==='morel'?'1':new URLSearchParams(location.search).get('boss')==='shell'?'3':new URLSearchParams(location.search).get('boss')==='keeper'?'0':'2'","'1'")
 .replace(/ if\(location.protocol==='file:'\).*\n/,'\n')
 .replace(/<a id="back".*?<\/a>/,'<span class="offline">Отдельная тестовая копия</span>')
 .replace('Стенд врагов</h1>','Двуглавый сморчок · кандидат</h1>')
 .replace('На стенде нет наград и записи в профиль.','Цель неуязвима. Это отдельная копия для проверки одного босса.')
 .replace('  list.forEach((v,i)=>{','  list.forEach((v,i)=>{\n   if(i!==1)return')
 .replace('<label>Каталог','<label style="display:none">Каталог')
 .replace('<a id="duel" hidden>Сразиться за героя</a>','<a id="duel" hidden></a>')
 .replace("if(e.target.tagName==='SELECT')return","if(e.target.tagName==='SELECT'&&e.code!=='Space')return")
 .replace(' populate()\n last='," for(const select of main.querySelectorAll('select'))select.addEventListener('change',()=>select.blur())\n populate()\n last=")
 if(arena.includes('import.meta')||!arena.includes('if(i!==1)return'))throw Error('arena source changed')
 .replace("$('duel').hidden=false","$('duel').hidden=true")
 const code=mod(read('migration/art/dungeon-003/guardian/boss-rules.mjs'),'ATTACKS,newGuardian,hurtGuardian,tickGuardian,direction')+
 mod(source('roster091'),'floors')+mod(source('boss-pool'),'selectBoss')+
 mod(source('volley'),'volley')+mod(source('spore'),'sporeFrame,drawSpore')+
 mod(source('spore-motion'),'SporeMotion,Feet,octant,sample,track')+
 mod(source('spore-paint'),'paintSpore,paintBud')+
 mod(source('keeper-motion'),'KeeperMotion,dustLife')+mod(source('keeper-paint'),'paintKeeper,keeperGround')+
 mod(source('keeper-fire'),'keeperFire')+
 mod(source('morel-motion'),'MorelMotion,morelPose,morelKeys')+
 mod(source('cap-palette'),'capPalette')+
 mod(source('morel-paint'),'paintMorel,morelGround,morelSpore')+
 mod(source('morel-combat'),'morelSeeds,bindMorel,lockMorel,morelShots,tickMorel')+
 mod(source('guardian'),'Guardian')+
 mod(source('dungeon-large-art'),'paintDungeonLarge')+
 mod(source('arena-timeline'),'ArenaTimeline,previousPoseTick,nextPoseTick')+
 mod(source('arena-orange-palette'),'orangeBudAtlas,orangeCapPixel')+
 mod(source('keeper-hurtbox'),'keeperHurtbox,morelHurtbox,targetCenterY,targetRadius,keeperSegmentEntry,morelContact')+
 mod(actors+adapter,'create')+arena
 const urls=Object.fromEntries(Object.entries(assets).map(([k,v])=>[k,image(v)]))
 const launch="startArena("+JSON.stringify(urls)+",create,'0.9.4 / morel-rc.1').catch(e=>{document.querySelector('main').textContent='Ошибка запуска. '+e.message})"
 const html=`<!doctype html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Двуглавый сморчок</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;font:16px system-ui,sans-serif}main{margin:auto}h1{font:32px Georgia,serif;margin:6px 0}button,select{font:inherit;font-size:14px;color:#f8e9d8;cursor:pointer;border:1px solid #625361;border-radius:6px;background:#322e39}button:disabled{opacity:.5;cursor:default}label{gap:6px}.offline{color:#d9af75;font-size:14px}.well,aside{border-radius:12px;overflow:hidden}@media(max-width:600px){.offline{display:none}.desk aside{display:flex;flex-direction:column}}</style></head><body><main>Загрузка арены…</main><script>'use strict';\n${code}\n${launch}\n</script></body></html>`
 return {html,code}
}
const assets={"morelParts":"094/morel/morel-atlas","mycelium":"campaign/props","biomeFloor":"dungeon-003/biome/floor"}
const {html}=buildPreview(p=>fs.readFileSync(p,'utf8'),p=>'data:image/png;base64,'+fs.readFileSync('migration/art/'+p+'.png').toString('base64'),assets)
fs.mkdirSync('migration/reports/arena-morel',{recursive:true})
fs.writeFileSync('migration/reports/arena-morel/Morel-Arena.html',html)
// Optional full Phaser test copy. Use the same offline bundle as the campaign.
if(process.argv.includes('--duel')){
 const page=fs.readFileSync('dist/Forgotten.html','utf8')
 const duel=page.replace('<html lang="ru">','<html lang="ru" data-morel-demo>')
 if(duel===page)throw Error('Missing Morel demo root')
 fs.writeFileSync('dist/Morel-Duel.html',duel)
}
