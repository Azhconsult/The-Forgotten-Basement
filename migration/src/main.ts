import {pool} from './bestiary/catalog.js'
import {graphics} from './graphics'
import {CasematesArt} from './casemates/art'
import {installReview,reviewMode} from './casemates/review'
import {gameHeroes,heroURLs} from './c09/game.js'
import {installChooser} from './c09/chooser.js'
import {candidate} from './rogue/player.js'
const rogueReview=new URLSearchParams(location.search).get('rogue')==='1'
import {startArena} from './arena.js'
import {applyStyle,styles,talents} from './loadouts'
import {Campaign,Recovery,type Region} from './campaign'
import {items,type Relic} from './guild'
import {Town} from './town-controller'
import {artURLs,TownArt} from './town-art'
import {Expedition} from './run'
import {HubWorld,RETURN_GATE} from './hub-world'
import {Frontier} from './frontier'
import {HubArt,environment} from './hub-art'
import {encodeSave,parseSave,type HubLoadout} from './profile'
import {openStore,saveHub,saveReward,MemoryStore} from './storage'
import type {Gear,Snapshot} from './core'
import {controls,selected} from './lab'
import Phaser from 'phaser'
import urls from '../.generated/assets.js'
import {create} from '../.generated/combat.js'
import {FixedClock} from './core'
import {Display,type View} from './render'
declare const __VERSION__:string,__SHA__:string
// Rehearse a real seeded campaign room without loading or paying the profile.
import {shellSeeds} from './burning-shell.js'
import {morelSeeds} from './morel-combat.js'
const morelDemo=document.documentElement.hasAttribute('data-morel-demo')
const duel=new URLSearchParams(location.search).get('duel')??(morelDemo?'morel':null)
const morelRank=Number(new URLSearchParams(location.search).get('rank'))
const duelSeed=duel==='shell'?(shellSeeds[morelRank]??8):duel==='keeper'?109:duel==='spore'?106:duel==='morel'?(morelSeeds[morelRank]??3):0
const guardianDemo=!!duelSeed||document.documentElement.hasAttribute("data-guardian-demo")
const prisonDemo=document.documentElement.hasAttribute("data-prison-demo")
const qa=prisonDemo||guardianDemo||new URLSearchParams(location.search).has('replay')
const labStart=qa&&!prisonDemo&&!guardianDemo&&!new URLSearchParams(location.search).has('world')
import {setPrisonAtlas} from './drops'
const textures={
 ...heroURLs,
 duelFx:new URL('../art/095/duel-fx/atlas.png?no-inline',import.meta.url).href,
 shellParts:new URL('../art/095/shell/shell.png?no-inline',import.meta.url).href,
 morelParts:new URL('../art/095/morel/morel-atlas.png?no-inline',import.meta.url).href,
 keeperParts:new URL('../art/093/keeper/keeper.png?no-inline',import.meta.url).href,
 sporeParts:new URL('../art/092/arena/spore.png?no-inline',import.meta.url).href,
 death092:new URL('../art/092/death.png?no-inline',import.meta.url).href,

 world091:new URL('../art/091/world.png',import.meta.url).href,
 rat091:new URL('../art/091/rat.png',import.meta.url).href,
 gardenStrike:new URL('../art/091/gardenStrike.png',import.meta.url).href,
 prisonStrike:new URL('../art/091/prisonStrike.png',import.meta.url).href,
 mobStrike:new URL('../art/091/mobStrike.png',import.meta.url).href,
 crow091:new URL('../art/091/crow.png',import.meta.url).href,
 boar091:new URL('../art/091/boar.png',import.meta.url).href,
 garden091:new URL('../art/091/garden.png',import.meta.url).href,
 prison091:new URL('../art/091/prison.png',import.meta.url).href,

 treasury:new URL('../art/campaign/treasury.png',import.meta.url).href,
 rewards:new URL('../art/campaign/rewards.png',import.meta.url).href,
 monsters:new URL('../art/campaign/monsters.png',import.meta.url).href,
 mycelium:new URL('../art/campaign/props.png',import.meta.url).href,
 relicIcons:new URL('../art/prison-082/items.png',import.meta.url).href,
 fungusBoss:new URL('../art/prison-082/boss.png',import.meta.url).href,

 ...urls,...environment,...artURLs}
const el=(id:string)=>document.getElementById(id)!
const heading=document.querySelector('h1')!
el('build').textContent='TECH  '+(__VERSION__)+' / '+__SHA__.slice(0,9)
el('build').title=__SHA__
const footer=document.querySelector('footer')!
const hints=document.createElement('span')
footer.replaceChildren(hints,el('build'))
function showControls(area:string){
 const text=area==='city'||area==='lodge'
  ? 'WASD · движение　E · действие　B · сумка　C · герой　P · профессии　L · журнал'+(area==='city'?'　Q · бомба':'')
  : area==='woodland'?'WASD · движение　Стрелки · атака　Q · рывок　E · действие　P · пауза　R · в город'
  : area==='dungeon'?'WASD · движение　Стрелки · атака　P · пауза　F · фляга　C · характеристики'
  : 'WASD · движение　Стрелки · атака　Q · рывок　E · действие　P · пауза　R · заново'
 if(hints.textContent!==text)hints.textContent=text
}
if(location.protocol==='https:'&&!location.pathname.includes('/previous/')){
 const link=document.createElement('a')
 link.href='./previous/index.html';link.textContent='Предыдущая версия';link.style.color='#f5cb88'
 el('build').after(link)
}
const map:Record<string,string>={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowLeft:'arrowleft',ArrowRight:'arrowright',ArrowUp:'arrowup',ArrowDown:'arrowdown',Space:' '}
class HeathScene extends Phaser.Scene{
 controller!:View
 display!:Display
 clock=new FixedClock()
 expedition?:Expedition
 hub?:HubWorld
 hubArt!:HubArt
 hubNotice=''
 frontier!:Frontier
 private recovery=new Recovery({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)})
 private crossing?:{time:number,go:()=>void,label:string,x:number,y:number,up:boolean}
 private campaign?:Campaign
 private enterPrison=()=>{}
 private roguePreview?:{tick:()=>void}
 private sparring?:{seed:number,name:string}
 private city= new HubWorld()
 private cityView!:View
 private town!:Town
 galleryTime=0
 seek:number|null=null
 playing=true
 private dungeonArt=new CasematesArt()
 preload(){
  if(reviewMode&&!qa)void this.dungeonArt.load(()=>{}).catch(()=>{})
  this.load.on('loaderror',(f:Phaser.Loader.File)=>{throw Error('PNG '+f.key)})
  for(const [key,url] of Object.entries(textures))this.load.image(key,url)

 }
 create(){
  this.cameras.main.setViewport(0,0,960,540).setRoundPixels(false)
  const images=Object.fromEntries(Object.keys(textures).map(k=>[k,this.textures.get(k).getSourceImage() as HTMLImageElement]))

  setPrisonAtlas(images.mycelium,images.treasury)
  const casemates=this.dungeonArt
  this.display=new Display(this,images,casemates)
  let loading:Promise<void>|undefined
  const loadCells=()=>loading??=casemates.load(()=>{}).then(()=>{
   Object.assign(images,{larva:casemates.pages.at(-3),cen:casemates.pages.at(-2),wings:casemates.pages.at(-1)})
   casemates.pages.forEach((img,i)=>{
    const key='casemates-'+i
    if(!this.textures.exists(key))this.textures.addImage(key,img)
    this.display.register(img,key)
   })
  })
  Object.assign(images,{casemates})
  this.hubArt=new HubArt(images)
  const wardrobe=new TownArt(images,this.textures,this.display)
  this.town=new Town(this.city,wardrobe,()=>void interact(),!qa)
  const makeGame=()=>create(images,()=>document.createElement('canvas'),{hitSource:'N',layout:0,speed:105,stride:84,zoom:100,rate:3.9,chargeRate:1}) as unknown as View
  // One reusable simulation per context. All consume the same archived combat code and textures.
  const laboratory=makeGame()
  this.cityView=makeGame()
  this.display.loot=()=>this.expedition?.drops.list(this.expedition.space.id)??[]
  this.display.guardian=()=>this.expedition?.guardian
  this.display.look=()=>this.town.s
  this.town.volume=this.display.volume
  this.town.walkHero=this.cityView.hubHero
  const field=this.frontier=new Frontier(makeGame())
  const models=rogueReview||labStart?undefined:gameHeroes(images,this.town,wardrobe,field.view)
  const hero=rogueReview?candidate(images,this.town,this.city,field.view):models
  this.roguePreview=hero
  let expeditionGame:View|undefined
  let entryHealth:Snapshot['health']|undefined
  let game=this.controller=laboratory
  const pause=(value:boolean)=>{this.clock.paused=value;(el('hub-interact') as HTMLButtonElement).disabled=value;this.town.pause(value);if(value){field.clear();game.clearInput();this.hub?.clear()}el('pause').textContent=value?'Продолжить':'Пауза'}
  if(!labStart)graphics(this,casemates,pause,()=>this.clock.paused)
  const mode=el('mode') as HTMLSelectElement,layout=el('layout') as HTMLSelectElement
  let review=1
  const production=!qa||new URLSearchParams(location.search).has('campaign')
  let region:Region='prison'
  let fromGate=false
  let previewSeed:number|undefined
  let debugRoom=''
  let debugDepth=1
  this.enterPrison=()=>{
   this.city.change('city',RETURN_GATE);this.town.save()
   if(this.recovery.remaining())return
   region='prison';fromGate=true;restart();sync()
  }
  if(!qa){
   const dungeonOption=mode.querySelector<HTMLOptionElement>('[value=dungeon]')
   if(dungeonOption)dungeonOption.hidden=true
   el('dungeon').hidden=true
  }
  const restart=()=>{
   for(const id of ['hub-return','lab-toggle'])(el(id) as HTMLButtonElement).disabled=false
   game.clearInput();this.hub?.clear();this.hub?.dismount();field.clear()
   this.hub=undefined
   this.expedition=undefined
   this.campaign=undefined
   if(!fromGate){previewSeed=undefined;debugRoom=''}
   const fromWorld=fromGate
   if(mode.value!=='dungeon'||fromGate)this.sparring=undefined
   const practice=this.sparring
   const running=fromGate||!!practice||qa&&mode.value==='dungeon',city=!running&&mode.value==='hub'
   fromGate=false
   if(city)this.hub=this.city
   showControls(city?this.city.area:running?'dungeon':'lab')
   this.town.show(city&&this.city.area!=='woodland')
   document.body.classList.toggle('world',!labStart&&(city||running))
   document.body.classList.toggle('tour',city)
   el('lab-toggle').textContent=city||running?'Лаборатория':'В город'
   el('guide').textContent='WASD — через открытый проём · Подбор касанием · E — сундук или выход · X — зачарование · Q — бомба · Shift — рывок · Tab — карта'
   if(running||city)(el('gallery') as HTMLDetailsElement).open=false
   game=this.controller=running?(expeditionGame??=makeGame()):laboratory
   const doll=this.town.s.fit==='troll'?wardrobe.combatTroll:undefined
   field.view.setDoll(hero?hero.forest(doll):doll)
   if(!running&&!city)models?.laboratory(game)
   if(running){
    const original=production&&fromWorld?doll:undefined
    game.setDoll(hero?hero.dungeon(game,models?doll:original,!fromWorld):original)
   }
   el('guide').hidden=!running
   el('hub-guide').hidden=!city
   el('hub-return').hidden=!(running||city)
   el('hub-panel').hidden=!city
   el('profile-tools').hidden=running
   layout.disabled=running||city
   for(const node of document.querySelectorAll<HTMLDetailsElement>('main>details:not(#gallery)'))node.hidden=running||city
   heading.textContent=running?'Забытая тюрьма Оплота':city?'Оплот Странников':'Боевая лаборатория'
   if(running){
    if(region==='prison')void loadCells()
    const seed=previewSeed??(qa?Number((el('seed') as HTMLInputElement).value):crypto.getRandomValues(new Uint32Array(1))[0])
    if(practice){
     const training=new Campaign(game,practice.seed,'prison')
     const r=this.expedition=training.current
     applyStyle(game,this.town.s.style,this.town.s.fit)
     r.talent.style=this.town.s.style
     r.startGuardianDemo()
     heading.textContent=practice.name+' · Тренировка'
     el('guide').textContent='Стрелки — атака · Shift — рывок · V — полёт · R — повторить · Esc — вернуться'
     r.leave=()=>{mode.value='hub';restart();sync()}
    }else if(production&&fromWorld){
     const campaign=this.campaign=new Campaign(game,seed,region)
     applyStyle(game,this.town.s.style,this.town.s.fit)
     const preview=previewSeed!==undefined
     const testing=preview?{pace:1,unlimited:false}:undefined
     if(preview&&debugRoom&&debugDepth===2)campaign.inspectSecondFloor()
     const run=crypto.randomUUID()
     const bind=()=>{
      const active=this.expedition=campaign.current
      active.art=casemates;active.testing=testing
      active.talent.style=this.town.s.style
      heading.textContent=campaign.title+' · '+styles[this.town.s.style][0]
      if(preview){
       heading.textContent='Грибные казематы  ·  '+(campaign.floor===1?'I':'II')+' / II   ·   '+seed
       if(debugRoom){
        active.inspect(debugRoom)
        heading.textContent=(pool.find(s=>s.id===debugRoom)?.name??document.querySelector<HTMLButtonElement>('#packs [data-pack="'+debugRoom.slice(5)+'"]')?.textContent??'Проверка')+'  ·  '+campaign.floor+' / 2   ·   '+seed+'   ·   '+active.space.id
       }
       if(campaign.floor===2)active.lastChamber=true
      }
      active.exitEarly=()=>{
       if(preview){outside();return}
       if(active!==this.expedition||!active.guardian.s.defeated||game.snapshot().health.dead)return
       if(!campaign.purse.settle(n=>this.town.reward(run,'return',n,undefined,undefined,campaign.tally()))){
        active.drops.message='Не удалось сохранить золото';return
       }
       outside()
      }
      active.leave=()=>{
       if(this.crossing||active!==this.expedition)return
       const {x,y}=game.snapshot().p
       if(preview&&campaign.floor===2){
        if(!active.guardian.s.defeated||game.snapshot().health.dead)return
        game.clearInput()
        pause(true)
        cellsPanel.finish(seed,campaign.tally().length,active.clears,campaign.purse.coins,!!debugRoom)
        return
       }
       const up=region==='garden'
       game.clearInput()
       this.crossing={time:0,x,y,up,label:preview?'Грибные казематы  ·  II':campaign.floor===5?(up?'Вересковые рубежи':'Оплот Странников'):(up?'Заброшенный сад':'Забытая тюрьма')+'   ·   '+['I','II','III','IV','V'][campaign.floor],go:()=>{if(campaign.advance())bind();else active.exitEarly()}}
       for(const id of ['hub-return','lab-toggle','pause','restart'])(el(id) as HTMLButtonElement).disabled=true
      }
     }
     bind()
    }else{
    this.expedition=duelSeed?new Campaign(game,duelSeed,'prison').current:new Expedition(game,seed,false,entryHealth)
    entryHealth=undefined
    if(prisonDemo){
     this.expedition.startPrisonReview(review)
     el('guide').textContent='1 Вход · 2 Грибы · 3 Сокровищница · 4 Лавка · 5 Тайник · 6 Страж · R Повтор · P Пауза'
    }
    if(guardianDemo){
     const r=this.expedition
     r.startGuardianDemo()
     el('guide').textContent='WASD — движение · Стрелки — атака · Shift — рывок · R — начать заново · P — пауза'
    }
    this.expedition.leave=()=>{this.city.change('city',RETURN_GATE);mode.value='hub';restart();sync();this.town.save()}
    }
   }
   else if(city){this.hubNotice='';(el('gallery') as HTMLDetailsElement).open=false;el('hub-content').textContent='Исследуйте город. Подойдите к объекту и нажмите E.'}
   else if(mode.value.startsWith('route'))game.trail(Number((el('seed') as HTMLInputElement).value),mode.value==='route-keep')
   else game.start(selected(game))
   game.showHP((el('hp') as HTMLInputElement).checked)
   this.clock.remainder=0;pause(false)}
  const outside=()=>{
   if(region==='garden'){field.returnToGarden();this.city.change('woodland',{x:1780,y:540})}
   else this.city.change('city',RETURN_GATE)
   mode.value='hub';restart();sync();this.town.save()
  }
  const sync=controls(laboratory,restart)
  el('hp').onchange=e=>game.showHP((e.target as HTMLInputElement).checked)
  const profileNotice=el('profile-notice')
  const store=openStore().catch((e:unknown)=>{profileNotice.textContent='Хранилище недоступно: '+String(e);return new MemoryStore()})
  const showError=(e:unknown)=>{profileNotice.textContent='Ошибка: '+String(e)}
  const loadout=():HubLoadout=>({gear:Object.values(game.snapshot().slots).filter((g):g is Gear=>g!==null),attack:game.config()})
  const restore=(h:HubLoadout|null)=>{
   if(this.expedition||!h)return
   game.action('clear');for(const gear of h.gear)game.wear(gear,false)
   game.preset(h.attack);sync()
  }
  el('profile-save').onclick=async()=>{
   if(this.expedition)return
   const h=loadout()
   try{const db=await store;await saveHub(db,h);profileNotice.textContent=db instanceof MemoryStore?'Сборка в памяти; для сохранения используйте экспорт.':'Сборка лаборатории сохранена.'}catch(e){showError(e)}
  }
  el('profile-load').onclick=async()=>{
   if(this.expedition)return
   try{const s=await (await store).read();if(this.expedition)return;restore(s.hub);profileNotice.textContent=s.hub?'Сборка восстановлена.':'Нет сохранённой сборки.'}catch(e){showError(e)}
  }
  el('profile-export').onclick=async()=>{
   if(this.expedition)return
   try{const s=await (await store).read();(el('profile-json') as HTMLTextAreaElement).value=encodeSave(s);profileNotice.textContent='JSON готов для копирования.'}catch(e){showError(e)}
  }
  el('profile-import').onclick=async()=>{
   if(this.expedition)return
   try{const s=parseSave((el('profile-json') as HTMLTextAreaElement).value);const db=await store;if(this.expedition)return;await db.update(()=>s);restore(s.hub);profileNotice.textContent='Профиль импортирован.'}catch(e){showError(e)}
  }
  const shelf=el("shelf")
  for(const item of game.catalog){
   const b=document.createElement("button")
   b.textContent=item.name;b.title=item.designEffect;b.dataset.item=item.id
   b.onclick=()=>{mode.value="targets";layout.value="-1";game.choose(item.id);el("choice").textContent=item.id+" · "+item.designEffect}
   shelf.append(b)
  }
  el("take").onclick=()=>game.claim(false)
  el("enchant").onclick=()=>game.claim(true)
  if(qa)el("dungeon").onclick=()=>{mode.value="dungeon";restart();sync()}
  el("route").onclick=()=>{mode.value="route";restart();sync()}
  el("keep").onclick=()=>{mode.value="route-keep";restart();sync()}
  const cellsPanel=installReview(casemates,loadCells,pause,(seed,room,depth)=>{
   this.crossing=undefined
   previewSeed=seed;debugRoom=room;debugDepth=depth
   fromGate=true;region='prison';mode.value='dungeon';restart();sync()
   document.documentElement.removeAttribute('data-loading')
  },()=>this.expedition)
  if(guardianDemo||prisonDemo){
   mode.value='dungeon'
   const seedInput=el('seed') as HTMLInputElement
   seedInput.value=String(duelSeed||9979)
  }else if(!labStart)mode.value='hub'
  if(reviewMode&&!qa)void cellsPanel.start()
  else{document.documentElement.removeAttribute('data-loading');restart()}
  const picker=models?installChooser(models,this.town,styles,talents,pause,(fight:{seed:number,name:string})=>{
   this.sparring=fight
   mode.value='dungeon';restart();sync()
  }):undefined
  this.events.once('shutdown',()=>{picker?.destroy();models?.clear()})
  const home=()=>{field.reset();this.city.change('city');mode.value='hub';restart();sync()}
  el('lab-toggle').onclick=()=>{
   if(!this.hub&&!this.expedition){home();return}
   field.reset();mode.value='duel';layout.value='0';restart();sync()
  }
  el('hub-return').onclick=()=>{
   if(labStart||this.sparring){mode.value='hub';restart();sync()}else home()
  }
  const interact=async()=>{
   const hub=this.hub;if(!hub||this.clock.paused)return
   if(hub.area==='woodland'){
    field.sync(hub)
    if(field.dead||(!labStart&&hub.nearby()?.kind==='dungeon'&&!field.safe))return
   }
   if(hub.area!=='woodland'&&this.town.use())return
   const q=hub.interact();if(!q)return
   this.town.show(hub.area!=='woodland');this.town.save()
   if(q.kind==='prison')return
   if(q.kind==='dungeon'&&production){
    if(this.recovery.remaining())return
    region='garden';fromGate=true;restart();sync();return
   }
   if(q.kind==='dungeon')entryHealth={...field.view.snapshot().health}
   if(q.kind==='exit'||q.kind==='return'||q.kind==='dungeon')field.reset()
   if(q.kind==='exit'){
    const original=this.town.s.fit==='troll'?wardrobe.combatTroll:undefined
    field.view.setDoll(hero?hero.forest(original):original);field.sync(hub)
   }
   this.hubNotice=q.id
   el('hub-content').textContent=q.name+' · '+q.description
   if(q.kind==='storage')try{const p=await (await store).read();if(this.hub===hub)el('hub-content').textContent=q.name+' · '+([...new Set([...p.profile.collection,...Object.keys(this.town.s.bag).filter(k=>k.startsWith('IT-'))])].map(k=>items[k as Relic]?.name??k).join(', ')||'Коллекция пока пуста.')}catch(e){if(this.hub===hub)el('hub-content').textContent=String(e)}
   if(q.kind==='training'){mode.value='targets';layout.value='-1';restart();sync()}
   if(q.kind==='dungeon'){mode.value='dungeon';restart();sync()}
  }
  el('hub-interact').onclick=()=>{void interact()}
  el('pause').onclick=()=>{if(this.expedition)this.expedition.hud.open=false;pause(!this.clock.paused)}
  const repeat=()=>{
   if(this.sparring){mode.value='dungeon';restart();sync();return}
   if(this.campaign){
    if(previewSeed!==undefined||game.snapshot().health.dead){fromGate=true;restart();sync()}
    return
   }
   if(this.hub?.area==='woodland'){home();return}if(this.expedition&&!qa){if(game.snapshot().health.dead)home();return}restart();sync()}
  el('restart').onclick=repeat
  el('step').onclick=()=>{pause(true);(this.hub?()=>this.tickWorld(this.hub!):this.expedition?.step??game.step)()}
  for(const {key,name} of game.gearDefs){
   const b=document.createElement('button'),icon=document.createElement('img')
   icon.src=images[key+'_icon'].src
   b.append(icon,name);b.dataset.key=key
   b.onclick=()=>game.wear(key,true)
   el('gear').append(b)
  }
  const play=(x:boolean)=>{this.playing=x;el('freeze').textContent=x?'Остановить':'Продолжить'}
  el('freeze').onclick=()=>play(!this.playing)
  el('advance').onclick=()=>{play(false);this.galleryTime+=1/60}
  el('seek').oninput=()=>{play(false);this.seek=Number((el('seek') as HTMLInputElement).value)/1000}
  el('pose').onchange=el('species').onchange=()=>{this.galleryTime=0;play(true)}
  el('gallery').ontoggle=()=>{game.clearInput();this.clock.remainder=0}
  const profileJson=el('profile-json')
  profileJson.addEventListener('focus',()=>game.clearInput())
  for(const name of ['keydown','keyup'])profileJson.addEventListener(name,e=>e.stopPropagation())
  const keyboard=this.input.keyboard!
  keyboard.addCapture(['UP','DOWN','LEFT','RIGHT','SPACE','TAB'])
  // Phaser replays queued events if multiple DOM inputs arrive between frames.
  const seen=new WeakSet<KeyboardEvent>()
  keyboard.on('keydown',(e:KeyboardEvent)=>{
   if(cellsPanel.open)return
   if(!qa&&e.code==='F8'&&!e.repeat&&!this.crossing&&!picker?.menu.open){e.preventDefault();cellsPanel.show(true);return}
   if(this.crossing||picker?.menu.open||e.target instanceof Element&&e.target.closest('#heroes')||seen.has(e))return
   seen.add(e)
   if(e.target instanceof HTMLTextAreaElement||(e.target instanceof HTMLInputElement&&e.target.type==='number'))return
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
   if(e.code==='KeyH'&&this.hub&&this.hub.area!=='woodland'&&!this.clock.paused){picker?.show();return}
   if(this.sparring&&e.code==='Escape'&&!this.expedition?.hud.open){mode.value='hub';restart();sync();return}
   if(prisonDemo&&/^Digit[1-6]$/.test(e.code)){
    review=Number(e.code.slice(-1));mode.value='dungeon';restart();sync();return
   }
   if(this.hub&&this.hub.area!=='woodland'&&this.town.key(e.code))return
   if(this.campaign&&game.snapshot().health.dead){
    if(e.code==='KeyR')repeat()
    if(e.code==='KeyE'){if(previewSeed===undefined)this.recovery.outside();outside()}
    return
   }
   if(this.expedition&&!game.snapshot().health.dead&&(e.code==='KeyC'||this.expedition.hud.open)){
    if(e.code==='KeyC'||e.code==='Escape'){
     const card=this.expedition.hud
     if(!this.clock.paused||card.open){card.open=!card.open;pause(card.open)}
    }
    return
   }
   if(e.code==='Period'&&this.clock.paused&&this.expedition?.testing&&!this.expedition.ended&&!document.querySelector('dialog[open]')){
    e.preventDefault()
    this.expedition.step()
    return
   }
   if(e.code==='KeyP')pause(!this.clock.paused)
   if(e.code==='KeyR'){repeat();return}
   if(this.hub){
    if(this.clock.paused)return
    if(e.code==='KeyQ'&&this.hub.area==='city')this.town.plant()
    if(e.code==='KeyE')void interact()
    else if(this.hub.area==='woodland'){
     if(e.code==='KeyQ'&&!field.dead)field.view.action('smoke')
     if(map[e.code])field.key(map[e.code],true)
    }else if(map[e.code])this.hub.key(map[e.code],true)
    return
   }
   if((el('gallery') as HTMLDetailsElement).open)return
   if(this.expedition){
    if(this.clock.paused||this.expedition.ended)return
    if(e.code==='Tab'){e.preventDefault();this.expedition.largeMap=!this.expedition.largeMap}
    if(e.code==='KeyV'){
     const r=this.expedition,island=r.space.plan?.architecture?.island
     if(this.sparring||guardianDemo||rogueReview)hero?.flight()
     else if(r.testing&&island&&r.room.cleared)models?.flight(island)
    }
    if(e.code==='F8'&&qa)this.expedition.diagnostic=!this.expedition.diagnostic
    if(e.code==='Escape')this.expedition.confirming=false
    if(e.code==='KeyX'){
     const r=this.expedition,p=game.snapshot().p
     if(this.campaign&&r.room.type==='boss'&&r.guardian.s.defeated&&Math.hypot(p.x-650,p.y-270)<60)r.exitEarly()
     else r.claim(true)
    }
    if(e.code==='KeyE')this.expedition.use()
    if(e.code==='KeyQ')this.expedition.plant()
    if(e.code==='ShiftLeft'||e.code==='ShiftRight')game.action('smoke')
   }else if(e.code==='KeyX')game.action('extract')
   if(e.code==='KeyF')game.action('drink')
   if(!this.expedition&&e.code==='KeyQ')game.action('smoke')
   if(!this.expedition&&e.code==='KeyH')game.action('hit')
   if(!this.expedition&&e.code==='KeyK')game.action('kill')
   if(!this.expedition&&e.code==='KeyJ')game.action('shot')
   if(!this.expedition&&e.code==='KeyE'){game.action('use');sync()}
   if(map[e.code])game.key(map[e.code],true)
  })
  keyboard.on('keyup',(e:KeyboardEvent)=>{if(seen.has(e))return;seen.add(e);if(map[e.code]){this.hub?.key(map[e.code],false);field.key(map[e.code],false);game.key(map[e.code],false)}})
  const blur=()=>{this.town.stop();game.clearInput();this.hub?.clear();field.clear();this.clock.remainder=0}
  this.game.events.on('blur',blur)
  this.events.once('shutdown',()=>this.game.events.off('blur',blur))
  if(reviewMode&&new URLSearchParams(location.search).has('inspect'))Object.assign(window,{scene:this})
  if(qa){
   if(labStart)pause(true)
   Object.defineProperty(window,'lab',{get:()=>this.controller,configurable:true})
   Object.assign(window,{scene:this,profileQA:{read:async()=> (await store).read(),grant:async(event:string,id:import('./core').ItemID)=>saveReward(await store,event,id)}})
  }
 }
 private tickWorld(hub:HubWorld){
  if(hub.area==='woodland')this.frontier.step(hub)
  else {this.town.tick();this.roguePreview?.tick()}
 }
 private curtain(delta:number){
  const q=this.crossing!
  const old=q.time
  q.time+=Math.min(60,delta)
  if(q.time<700){
   const t=Math.min(1,q.time/600),p=this.controller.snapshot().p
   Object.assign(p,{x:q.x+(650-q.x)*t,y:q.y+((q.up?224:276)-q.y)*t,dir:4,frame:Math.floor(q.time/85)%6,moving:true,pose:'walk'})
  }
  if(old<720&&q.time>=720)q.go()
  if(q.time>=1670){
   this.crossing=undefined
   for(const id of ['hub-return','lab-toggle','pause','restart'])(el(id) as HTMLButtonElement).disabled=false
  }
 }
 private fade(){
  const q=this.crossing;if(!q)return
  const c=this.display.commands,t=q.time
  c.save();c.globalAlpha=Math.max(0,Math.min(1,(t-300)/400,(1670-t)/420));c.fillStyle='#110f18';c.fillRect(0,0,960,540)
  if(t>600){
   c.fillStyle='#efc881';c.textAlign='center';c.font='bold 30px Georgia';c.fillText(q.label,480,280)
   c.fillRect(369,304,222,2)
  }
  c.restore()
 }
 update(_:number,delta:number){
  el('choose-hero').hidden=rogueReview||labStart||!this.hub||this.hub.area==='woodland'||this.clock.paused||this.town.working
  if(document.documentElement.hasAttribute('data-loading'))return
  if(this.crossing)this.curtain(delta)
  ;(el('cellButton') as HTMLButtonElement).disabled=!!this.crossing
  const game=this.controller
  if(this.hub){
   const hub=this.hub,field=this.frontier,outside=hub.area==='woodland'
   showControls(hub.area)
   if(outside)field.sync(hub)
   const areaName=outside?'Вересковые рубежи':hub.area==='lodge'?'Зал странников':'Оплот Странников'
   if(heading.textContent!==areaName)heading.textContent=areaName
   if(!this.crossing)this.clock.advance(delta,()=>this.tickWorld(hub))
   if(hub.entering()){this.enterPrison();return}
   const near=hub.nearby()
   if(outside)this.display.present(field.view,c=>this.hubArt.wild(c,hub,field))
   else this.display.present(this.cityView,c=>{this.hubArt.draw(c,hub,this.town.hero,this.town.object);this.town.draw(c)})
   this.fade()
   const hint=outside?(field.dead?'Поражение · R — в город':field.safe?(field.sector===2?'Заброшенный сад · E у входа':'По дороге на восток →'):'Победите противника'):hub.zone()?.id==='gate'?'Южные ворота · к лесу ↓':hub.zone()?.name
   const wait=this.recovery.remaining()
   const title=wait?'До входа в подземелья · '+wait+' с':(this.clock.paused?'Ⅱ · ':'')+(outside?hub.zone()?.name+' · ':'')+(hint??'Переход')
   if(el('status').textContent!==title)el('status').textContent=title
   if(!labStart){
    const hidden=!near||near.kind==='prison'||outside&&(field.dead||near.kind==='dungeon'&&!field.safe)
    if(el('hub-panel').hidden!==hidden)el('hub-panel').hidden=hidden
    if(this.hubNotice!==near?.id){
     this.hubNotice=near?.id??''
     el('hub-content').textContent=near?.name??''
    }
   }
   return
  }
  if((el('gallery') as HTMLDetailsElement).open){
   const value=(id:string)=>(el(id) as HTMLSelectElement).value
   if(this.playing)this.galleryTime+=Math.min(.1,delta/1000)*Number(value('scale'))
   this.display.present(game,c=>{
    c.fillStyle='#1b211e';c.fillRect(0,0,960,540);c.translate(0,146)
    const result=game.gallery(c,value('species'),value('pose'),this.galleryTime,this.seek)
    this.galleryTime=result.elapsed;this.seek=null
    el('row').textContent=result.caption
    ;(el('seek') as HTMLInputElement).value=String(Math.floor(1000*result.elapsed/result.cycle))
   })
   return
  }
  if(!this.crossing)this.clock.advance(delta,this.expedition?.step??game.step)
  this.display.present(game,undefined,labStart||!this.expedition,this.expedition?.doorStates(),this.expedition?.space,this.expedition?.traps,this.expedition?.debris)
  this.expedition?.draw(this.display.commands)
  this.fade()
  for(const id of ['hub-return','lab-toggle'])if(this.campaign&&!this.crossing)(el(id) as HTMLButtonElement).disabled=game.snapshot().health.dead
  const rehearsal=(this.sparring||duelSeed)&&this.expedition
  const hint=rehearsal&&game.snapshot().health.dead?'Поражение · R — повтор':
   rehearsal&&this.expedition?.guardian.s.defeated?'Победа · R — повтор · E у портала — выход':
   this.expedition?.caption()??game.caption()
  const text=(this.clock.paused?(this.expedition?.testing?'Ⅱ · Клавиша > / Ю — один кадр · ':'Ⅱ · '):'')+hint
  if(el('status').textContent!==text)el('status').textContent=text
  const bag=game.inventory()
  const info=[bag.profile||(rogueReview?'C08':'C09'),...bag.owned,bag.notice].filter(Boolean).join(' · ')
  if(el('bag').textContent!==info){
   el('bag').textContent=info
   for(const b of el('shelf').querySelectorAll('button'))b.classList.toggle('on',bag.owned.some(x=>x===b.dataset.item))
  }
  const slots=Object.values(game.snapshot().slots)
  for(const b of el('gear').querySelectorAll('button'))b.classList.toggle('on',slots.some(x=>x&&x===b.dataset.key))
 }
}
const arena=new URLSearchParams(location.search).has('arena')||location.hash==='#arena'
if(arena){document.documentElement.removeAttribute('data-loading');startArena(textures,create,__VERSION__)}
else {
 const arenaLink=document.createElement('a')
 arenaLink.href=duel==='morel'||duel==='shell'?'?arena&boss='+duel+'&rank='+morelRank:location.protocol==='file:'?'#arena':duel==='keeper'?'?arena&boss=keeper':'?arena'
 arenaLink.textContent='Стенд врагов'
 arenaLink.style.color='#ffdb92'
 if(location.protocol==='file:'&&duel!=='morel'&&duel!=='shell')arenaLink.onclick=()=>setTimeout(()=>location.reload(),0)
 el('build').after(arenaLink)
 new Phaser.Game({type:Phaser.CANVAS,width:960,height:540,parent:'play',scene:HeathScene,
 render:{antialias:!labStart,pixelArt:labStart,roundPixels:false},fps:{smoothStep:false},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH}})

}
