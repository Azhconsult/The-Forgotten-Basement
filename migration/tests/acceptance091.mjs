// Local preview only. Copy beside Vite index.html in a disposable preview.
const query=new URLSearchParams(location.search)
if(!query.has('replay')||!query.has('campaign')||!query.has('world'))throw Error('Use ?world&replay&campaign')
function start(){
 if(!window.scene?.hub){requestAnimationFrame(start);return}
 const s=window.scene
 const go=type=>{
  const r=s.expedition
  const room=Object.values(r.map.rooms).find(q=>q.type===type)
  r.enter(room,{x:480,y:320,dir:4})
 }
 const panel=document.createElement('div')
 panel.style='position:fixed;left:0;bottom:0;z-index:999;background:#241a25'
 document.body.append(panel)
 const info=document.createElement("span");info.style.color="white";panel.append(info);setInterval(()=>{const r=s.expedition;if(r){const p=r.game.snapshot().p;info.textContent=[Math.round(p.x),Math.round(p.y),r.trial,r.game.inventory().owned.length,r.room.type,r.drops.keys,r.game.canTravel()].join(" ")}},150)
 for(const [name,fn] of Object.entries({
  ruins(){s.frontier.returnToGarden();s.city.change('woodland',{x:1780,y:540});s.frontier.sync(s.city)},
  jail(){s.enterPrison()},
  trial(){go('trial')},secret(){go('SECRET')},shop(){go('shop');s.expedition.drops.receive('qa',50)},
  loot(){go('treasure');s.expedition.drops.keys=1},boss(){s.expedition.startGuardianDemo()},
  exit(){const r=s.expedition;r.startGuardianDemo();lab.snapshot().actors[0].hp=0;for(let i=0;i<130;i++)r.step();Object.assign(lab.snapshot().p,{x:650,y:270})},
  flock(){const r=s.expedition;r.enter(r.map.rooms[84]);for(let i=0;i<5;i++)lab.summon('bird',200+i*90,160);lab.summon('rat',330,350)}
 })){
  const b=document.createElement('button');b.textContent=name;b.onclick=fn;panel.append(b)
 }
}
start()
