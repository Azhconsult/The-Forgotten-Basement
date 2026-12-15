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
replace('<canvas id="scene"','<section class="fxlab"><div class="gearhead" style="margin:0"><h2>EN02 · Серый волк (анимации · приёмка)</h2><button id="wolfToggle">Начать бой с волком</button><button id="wolfReset">Перезапустить бой</button><label style="display:flex;align-items:center;gap:6px;margin:0"><input type="checkbox" id="wolfHP">HP врага (тест)</label><span id="wolfState"></span></div><p>Касание: ½ сердца. Укус: 1 сердце, замах 0,35 с. HP врага скрыто; тестовый переключатель показывает здоровье. Старая лаборатория мишеней сохраняется. Покадровые шаги, замах лапой, укус и падение. Атаки чередуются, обе снимают 1 сердце. Контакт при остановке волка исправлен.</p></section><canvas id="scene"')
replace('<section class="fxlab"><div class="gearhead" style="margin:0"><h2>Конструктор атаки', '<section class="fxlab"><h2>EN02 · просмотр анимаций</h2><label>Анимация <select id="wolfAnimation"><option value="walk">Шаги</option><option value="run">Бег · ускоренный цикл</option><option value="stand">Покой</option><option value="turn">Повороты</option><option value="paw">Удар лапой</option><option value="bite">Укус</option><option value="hurt">Получение урона</option><option value="death">Смерть</option></select></label><div class="gearhead"><button id="playWolf">Пауза</button><button id="stepWolf">+ 1/60 с</button><select aria-label="Скорость показа" id="wolfRate"><option value="1">1×</option><option value="0.5">0,5×</option><option value="0.25">0,25×</option></select><input id="wolfTime" type="range" min="0" max="999" value="0" aria-label="Позиция в цикле"><output id="wolfFrame"></output></div><canvas id="wolfGallery" width="960" height="248" aria-label="Восемь ракурсов волка и Разбойника"></canvas></section><section class="fxlab"><div class="gearhead" style="margin:0"><h2>Конструктор атаки')
replace('// V5.4.4 attack composition sandbox.', modules+'const WOLF_ATLAS_B64='+repr(base64.b64encode((p/'wolf-animation-atlas.png').read_bytes()).decode())+';\n'+(p/'wolf-art.js').read_text()+'\n'+(p/'wolf.js').read_text()+'\n// V5.4.4 attack composition sandbox.')
replace('function resetCombat(){','function resetCombat(){WolfLab.reset();')
replace('hits+=FX.step(dt,projectiles,targets,targetsEnabled);','''if(WolfLab.enabled()){
  const prev=FX.state().totalDamage;
  hits+=FX.step(dt,projectiles,WolfLab.targets(),true);
  WolfLab.damage(FX.state().totalDamage-prev);
  WolfLab.step(dt,p,(dx,dy,amount)=>HurtRig.hit(p,amount,dx,dy,interruptForDamage),HurtRig.state().dead);
}else{hits+=FX.step(dt,projectiles,targets,targetsEnabled);}''')
replace('if(targetsEnabled)for(const t of targets){drawTarget(t);FX.targetMark(ctx,t);}','if(WolfLab.enabled()){if(WolfLab.state().y<=p.y)WolfLab.draw(ctx);}else if(targetsEnabled)for(const t of targets){drawTarget(t);FX.targetMark(ctx,t);}')
replace('drawHero(sc);drawCombat();','drawHero(sc);if(WolfLab.enabled()&&WolfLab.state().y>p.y)WolfLab.draw(ctx);drawCombat();')
replace('function tick(t){', '''$('wolfToggle').onclick=()=>{WolfLab.enable(!WolfLab.enabled());reset();$('wolfToggle').textContent=WolfLab.enabled()?'Вернуться к мишеням':'Начать бой с волком';};
$('wolfReset').onclick=()=>{WolfLab.enable(true);reset();$('wolfToggle').textContent='Вернуться к мишеням';};
$('wolfHP').onchange=()=>{WolfLab.setShowHP($('wolfHP').checked);cv.focus();};
function tick(t){''')
replace('draw();drawGallery();requestAnimationFrame(tick)','draw();const ws=WolfLab.state();$("wolfState").textContent=ws.enabled?`${ws.showHP?`HP ${ws.hp.toFixed(2)}/2 · `:""}${{chase:"преследование",windup:"подготовка атаки",recovery:"восстановление",dead:"повержен"}[ws.phase]}`:"Мишени";drawGallery();WolfArt.gallery($("wolfGallery"));requestAnimationFrame(tick)')
s=s.replace('Разбойник · V5.5.6','Разбойник · V5.6.4 EN02').replace('C07 · V5.5.6 / урон и атаки','C07 · V5.6.4 / EN02').replace('<title>Разбойник V5.5.6','<title>Разбойник V5.6.4')
s=s.replace('Утверждённый V5.5.3 · лаборатория подбора и классовой способности','Вересковые рубежи · лаборатория противников')
(p/'preview.html').write_text(s)
