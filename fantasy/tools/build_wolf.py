from pathlib import Path
import sys
p=Path(__file__).parent
base=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else (p/'baseline.html').read_text()
s=base
# Replace only the HUD implementation within the existing health rig.
import re, base64, json
def png(name):return repr(base64.b64encode((p/name).read_bytes()).decode())
modules=(p/'atlas.js').read_text()+'\nconst WOLF_META='+(p/'wolf-extra.json').read_text()+', WOLF_EXTRA='+png('wolf-extra.png')+';\n'

s,n=re.subn(r"const HurtRig=\(\(\)=>\{.*?\n\}\)\(\);",lambda m:(p/'health.js').read_text().rstrip(),s,flags=re.S)
assert n==1

def replace(a,b):
 global s
 assert s.count(a)==1,(a[:80],s.count(a))
 s=s.replace(a,b)
replace('<canvas id="scene"',(p/'arena.html').read_text()+'<canvas id="scene"')
replace('<section class="fxlab"><div class="gearhead" style="margin:0"><h2>Конструктор атаки', '<section class="fxlab"><h2>Галерея анимаций</h2><label>Противник <select id="species"><option value="wolf">Серый волк</option><option value="spider">Вересковый паук</option><option value="boar">Вересковый кабан</option><option value="archer">Мародёр-лучник</option></select></label><label>Анимация <select id="wolfAnimation"><option value="walk">Шаги</option><option value="run">Бег · ускоренный цикл</option><option value="stand">Покой</option><option value="turn">Повороты</option><option value="paw">Основная атака</option><option value="bite">Вторая атака волка</option><option value="hurt">Получение урона</option><option value="death">Смерть</option></select></label><div class="gearhead"><button id="playWolf">Пауза</button><button id="stepWolf">+ 1/60 с</button><select aria-label="Скорость показа" id="wolfRate"><option value="1">1×</option><option value="0.5">0,5×</option><option value="0.25">0,25×</option></select><input id="wolfTime" type="range" min="0" max="999" value="0" aria-label="Позиция в цикле"><output id="wolfFrame"></output></div><canvas id="wolfGallery" width="960" height="248" aria-label="Восемь ракурсов волка и Разбойника"></canvas></section><section class="fxlab"><div class="gearhead" style="margin:0"><h2>Конструктор атаки')
modules+='const SPIDER_META='+(p/'spider.json').read_text()+',SPIDER_PNG='+png('spider.png')+';\n'
modules+='const BOAR_META='+(p/'boar.json').read_text()+',BOAR_PNG='+png('boar.png')+';\n'
modules+='const ARCHER_META='+(p/'archer.json').read_text()+',ARCHER_PNG='+png('archer.png')+',ARROW_PNG='+png('arrow.png')+';\n'
modules+='const REGION='+(p/'region.json').read_text()+',REGION_PNG='+png('s01.png')+',FLOOR_PNG='+png('floor.png')+';\n'
modules+='const LOOT='+(p/'loot.json').read_text()+',RELICS='+(p/'relics.json').read_text()+',RELIC_PNG='+png('relics.png')+';\n'
modules+='const WOLF_ATLAS_B64='+png('wolf-animation-atlas.png')+';\n'
modules+='\n'.join((p/(m+'.js')).read_text() for m in ['wolf-art','encounters','wolf','spider','actors','archer','region','geometry','lab','challenge','relics','statuses','loot'])
replace('// V5.4.4 attack composition sandbox.',modules+'\n// V5.4.4 attack composition sandbox.')
replace("const sp=+$('speed').value,stride=", "const sp=+$('speed').value*(WolfLab.enabled()?WolfLab.room.speedAt(p):1),stride=")
replace("ctx.drawImage(bg,0,0);drawGroundGear();","if(WolfLab.enabled()&&WolfLab.room.layout>=0){Heath.ground(ctx,WolfLab.room);Challenge.gate(ctx)}else{ctx.drawImage(bg,0,0);drawGroundGear()}if(WolfLab.enabled()){SpiderArt.ground(ctx,WolfLab.room);ArrowArt.guide(ctx,WolfLab.room);for(const w of WolfLab.room.actors)drawCharge(ctx,w);}")
replace('function pickGear(){','function pickGear(){if(Challenge.active())return Challenge.use();if(WolfLab.enabled()&&WolfLab.room.layout>=0)return false;')
# Limit the dash at its origin, including the no-spend test for a fully blocked move.
replace('const ex=Math.max(80,Math.min(880,p.x+dx*distance)),ey=Math.max(115,Math.min(475,p.y+dy*distance));',
        'const travel=Terrain.blocks().length?chargeLength({x:p.x,y:p.y,angle:Math.atan2(dy,dx),spec:{radius:16,range:distance}},Terrain.blocks()):distance;const ex=Math.max(80,Math.min(880,p.x+dx*travel)),ey=Math.max(115,Math.min(475,p.y+dy*travel));')
replace('HurtRig.hud(ctx);if(!HurtRig.state().dead)RogueActions.hud(ctx);','ctx.save();if(WolfLab.enabled()&&WolfLab.room.layout>=0)ctx.translate(0,-50);HurtRig.hud(ctx);if(!HurtRig.state().dead)RogueActions.hud(ctx);ctx.restore();')
replace('function revive(){','function revive(){if(Challenge.active()){Challenge.start(Challenge.state().seed,Relics.state().keep);return}')
replace("$('reset').onclick=reset;", "$('reset').onclick=()=>Challenge.active()?Challenge.start(Challenge.state().seed,Relics.state().keep):reset();")
replace('function resetCombat(){','function resetCombat(){WolfLab.reset();')
# Inject a per-target receipt into the unmodified V5.5.6 FX source. Preserve slot keys.
replace('function step(dt,out,targets,enabled){','function step(dt,out,targets,enabled,receipt){')
assert s.count('areaHit(a,t,j);hitCount++')==3
s=s.replace('areaHit(a,t,j);hitCount++','areaHit(a,t,j);receipt?.(t,a.damage,a);hitCount++')
replace('if(onContact(a,targets[j],j,out,spawn))','const consumed=onContact(a,targets[j],j,out,spawn);receipt?.(targets[j],a.damage,a);if(consumed)')
replace("guide(a,targets,dt,'beam');","guide(a,targets,dt,'beam');Terrain.clip(a);")
replace("a.history.push([ox,oy]);","if(!Terrain.visible(ox,oy,a.x,a.y)){cue(ox,oy,a.spec.elements);out.splice(i,1);continue}a.history.push([ox,oy]);")
replace("fields.push({x:clamp", "if(Terrain.visible(x,y,x+ux*100-Math.sin(angle)*lateral*.55,y+uy*100+Math.cos(angle)*lateral*.55))fields.push({x:clamp")
replace("const move=Math.min(best.d,115*dt);","const move=Math.min(best.d,115*dt);if(!Terrain.visible(a.x,a.y,a.x+best.dx/best.d*move,a.y+best.dy/best.d*move))return;")
assert s.count(".filter(({j,d})=>!a.hitTargets.includes(j)")==2
s=s.replace(".filter(({j,d})=>!a.hitTargets.includes(j)",".filter(({j,d,t})=>Terrain.visible(a.x,a.y,t.x,t.y-26)&&!a.hitTargets.includes(j)")
replace('hits+=FX.step(dt,projectiles,targets,targetsEnabled);','hits+=WolfLab.enabled()?WolfLab.advance(dt,p):FX.step(dt,projectiles,targets,targetsEnabled);')
replace('if(targetsEnabled)for(const t of targets){drawTarget(t);FX.targetMark(ctx,t);}','if(WolfLab.enabled())WolfLab.draw(ctx,p.y,false);else if(targetsEnabled)for(const t of targets){drawTarget(t);FX.targetMark(ctx,t);}')
replace('drawHero(sc);drawCombat();','drawHero(sc);if(WolfLab.enabled()){WolfLab.draw(ctx,p.y,true);ArrowArt.draw(ctx,WolfLab.room);}drawCombat();')
replace('function tick(t){',(p/'controls.js').read_text()+'\nfunction tick(t){')
replace('draw();drawGallery();requestAnimationFrame(tick)','draw();Challenge.draw(ctx);Spoils.label(ctx);$("wolfState").textContent=Challenge.active()?Challenge.caption():WolfLab.caption();drawGallery();WolfArt.gallery($("wolfGallery"));requestAnimationFrame(tick)')
s=s.replace('Разбойник · V5.5.6','Разбойник · V5.11.1').replace('C07 · V5.5.6 / урон и атаки','C07 · V5.11.1 / S01').replace('<title>Разбойник V5.5.6','<title>Разбойник V5.11.1')
s=s.replace('Утверждённый V5.5.3 · лаборатория подбора и классовой способности','Вересковые рубежи · лаборатория противников')
a=s.index('<section class="fxlab"')
b=s.index('<section class="fxlab" id="arena">')
training=s[a:b].replace('<section ','<section id="training" ',1)
s=s[:a]+(p/'navigation.html').read_text()+s[b:]
replace('<section class="fxlab"><div class="gearhead" style="margin:0"><h2>Конструктор атаки',training+'<section class="fxlab" id="combat"><div class="gearhead" style="margin:0"><h2>Конструктор атаки')
replace('<a href="#gallery">','<a href="#relics">Предметы</a><a href="#gallery">')
replace('<canvas id="gallery"',(p/'relics.html').read_text()+'<canvas id="gallery"')
replace('ready=true;refresh();refreshGear();','ready=true;refresh();refreshGear();if(Relics.ready())Relics.init();else Relics.art.onload=Relics.init;')
replace('function pickGear(){','function pickGear(){if(Relics.pending())return Relics.take();')
replace('function drawGroundGear(){','function drawGroundGear(){if(Relics.pending())return;')
replace('drawHero(sc);if(WolfLab.enabled())','Spoils.draw(ctx);Relics.draw(ctx);drawHero(sc);if(WolfLab.enabled())')
replace("if(a.kind==='gear'){","if(a.kind==='relic')Relics.icon(c,a.key,x,y,40);else if(a.kind==='gear'){")
replace("return {reset,start,pre,move,collect","return {changeMana:n=>{mana=Math.min(cap,Math.max(0,mana+n))},reset,start,pre,move,collect")
replace('function smokeStep(){','function smokeStep(){if(!Relics.canCast())return false;')
replace('KeyQ:smokeStep','KeyX:()=>Spoils.take(true),KeyF:Relics.drink,KeyQ:smokeStep')
replace('function update(dt){RogueActions','function update(dt){Relics.tick(dt);RogueActions')
replace("const sp=+$('speed').value*","const sp=+$('speed').value*Relics.stats().speed*")
replace('const raw=options.spec||snapshot(),','const raw=Relics.compose(options.spec||snapshot()),')
replace('damageFactor=profiles[raw.profile].damage','damageFactor=profiles[raw.profile].damage*(raw.damage||1)')
replace('FX.profiles[spec.profile].rate)','FX.profiles[spec.profile].rate*Relics.stats().rate)')
replace('.2*(a.spec.chargePower||1)*profiles[a.spec.profile].damage','.2*(a.spec.chargePower||1)*profiles[a.spec.profile].damage*(a.spec.damage||1)')
replace('a.secondary?192.5:385,dist=Math.min(310*dt','(a.secondary?192.5:385)*(a.spec.range||1),dist=Math.min(310*(a.spec.velocity||1)*dt')
replace("if(a.spec.shape==='hammer')c.drawImage", "if(a.spec.shape==='arrow')c.drawImage(Relics.arrow,-18,-7,36,14);else if(a.spec.shape==='hammer')c.drawImage")
(p/'preview.html').write_text(s)
