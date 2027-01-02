extends Node2D
var scene
const Art = preload("res://src/element_art.gd")
const Stones = preload("res://src/stones.gd")
const IVORY := Color("fff0cb")
const GOLD := Color("ecb35a")
const INK := Color("211824f4")
const BLUE := Color("72dced")

func _process(_dt):
	queue_redraw()

func panel(x,y,w,h):
	draw_rect(Rect2(x+2,y+3,w,h),Color(0,0,0,0.45))
	draw_rect(Rect2(x,y,w,h),INK)
	draw_rect(Rect2(x,y,w,h),Color("af7947"),1.4)
	draw_rect(Rect2(x+3,y+3,w-6,h-6),Color("634338"),1.0)

func label_at(txt, x,y,size=14,color=IVORY):
	var f := ThemeDB.fallback_font
	var start := Vector2(x-f.get_string_size(txt,HORIZONTAL_ALIGNMENT_LEFT,-1,size).x/2,y)
	draw_string_outline(f,start,txt,HORIZONTAL_ALIGNMENT_LEFT,-1,size,3,Color("20141c"))
	draw_string(f,start,txt,HORIZONTAL_ALIGNMENT_LEFT,-1,size,color)

func _draw():
	if scene.mixing:
		if scene.inventory:
			preload("res://src/relic_book.gd").show(self,scene)
		else:
			Art.book(self,scene)
		return
	if scene.preview:
		var view = scene.preview
		if view.index<view.HERO_COUNT:
			var info: Array = scene.fight.power.TRAITS[view.rig.race]
			var key := "Пассивно" if info[2]==0. else "Q  ·  %d с"%int(info[2])
			var title: String = view.ACTORS[view.index][1]
			if view.partner:
				title = title.split("   ·")[0]+"    М / Ж" if view.index%2==0 else title.split("   ·")[0]+"    Ж / М"
			for unit in [view.rig,view.partner]:
				if unit:
					effects(unit)
			panel(90,9,780,57)
			label_at("%s     /     %s    ·    %s" % [title,info[0],key],480,33,17,GOLD)
			label_at(info[1],480,54,13)
			var rate := "×0,35" if scene.slow_motion else "×1"
			panel(149,440,662,32)
			label_at("%02d   %s     ·     E  Следующий     T  Повтор     C  Снять     Z  %s"%[view.form,scene.sets.NAMES[view.form],rate],480,461,14,BLUE)
		else:
			label_at(view.ACTORS[view.index][1],480,36,19,GOLD)
		panel(33,482,894,42)
		label_at("← →  Выбор    A D  Поворот    W S  Наклон    V  Пара    G  Пол    Пробел  Пауза    Enter  В бой    Esc  Назад",480,508,14)
		return
	var fight = scene.fight
	var hero = scene.hero
	effects(hero.rig)
	if scene.descent:
		preload("res://src/descent_hud.gd").guard_marker(self,scene)
	elif scene.sets.enabled:
		var book = scene.sets
		var n: int = book.count(book.cursor)
		var stage := ["","  ·  1/3","  ·  Резонанс","  ·  Открыт"][mini(n,3)] as String
		if book.cursor==book.active:
			stage = "  ·  Надет"
		panel(138,61,684,30)
		label_at("E  %s%s    I  Получить предмет    T  Надеть вне боя"%[book.NAMES[book.cursor],stage],421,81,13,GOLD)
		var effect := "Без следа" if not book.stone_theme else "След "+str(book.last_equipped)
		label_at(effect,754,81,13,Color(Stones.PALETTE[book.stone_theme]))
	elif fight.practice:
		label_at("Полигон    ·    Яд 100%    ·    Стреляйте влево    ·    L   Расстановка    ·    F8   Начать бой",480,78,14,GOLD)
	elif not fight.started:
		label_at("F5   Подземелье   ·   3 этажа      /      B   Стихии     N   Вещи     F7   Сложность     F8   Полигон",480,78,14,GOLD)
	if scene.slow_motion:
		label_at("Z  ×0,35",61,84,15,BLUE)
	for enemy in fight.foes:
		if enemy.hp < enemy.life_cap or enemy.marks:
			var at := Vector2(scene.screen(enemy.position))-Vector2(17,62 if scene.drawn and enemy.kind=="BlueFly" else (48 if enemy.kind=="BlueFly" else 43))
			Art.target(self,enemy,scene.screen(enemy.position),at+Vector2(17,0),fight.mix.clock)
			draw_rect(Rect2(at,Vector2(34,5)),INK)
			draw_rect(Rect2(at+Vector2.ONE,Vector2(32.0*enemy.hp/enemy.life_cap,3)),Color("ff8456"))
	for event in fight.mix.events:
		Art.impact(self,event,scene.screen(event.point),fight.mix.clock)
	for p in fight.shots:
		var xy := Vector2(scene.screen(p.get("prev",p.pos).lerp(p.pos,scene.stage.alpha) if scene.stage else p.pos))-Vector2(0,16)
		var age: float = p.get("lifetime",2.5)-p.life
		if p.get("air",false):
			xy.y -= 24.0*clampf((.28-age)/.28,0,1)
		var d := Vector2(p.vel.x,p.vel.z*0.755).normalized()
		if p.has("stone"):
			if p.get("mods",0):
				Art.projectile(self,xy,d,age,p.mods)
			if p.has("shard"):
				var glass := Color("85f9ff") if p.shard>0 else Color("ffc1ee")
				draw_line(xy-d*16,xy,Color(glass,.55),3.,true)
				var side := d.orthogonal()*3.5
				draw_colored_polygon(PackedVector2Array([xy+d*7,xy+side,xy-d*5,xy-side]),glass)
				draw_line(xy,xy+d*5,Color.WHITE,2.)
			else:
				Stones.draw(self,xy,d,2.5-age,p.stone)
			continue
		var tint := Color("c5eeff") if p.kind=="Rogue" else (BLUE if p.kind=="Weaver" else Color("fe6072"))
		draw_line(xy-d*18,xy,Color(tint,0.37),5,true)
		draw_circle(xy,9,Color(tint,0.24))
		if p.kind=="Rogue":
			draw_colored_polygon(PackedVector2Array([xy+d*10,xy+d.orthogonal()*3-d*4,xy-d.orthogonal()*3-d*4]),IVORY)
			draw_line(xy-d*4,xy-d*10,GOLD,3,true)
		else:
			draw_circle(xy,6,INK)
			draw_circle(xy,5,tint)
			draw_circle(xy-Vector2(1,2),2,Color.WHITE)
	for s in fight.sparks:
		draw_circle(s.pos,minf(2.6,s.ttl*14),s.color)
	if hero.invulnerable>0:
		draw_arc(scene.screen(hero.position),22,0,TAU,32,Color(1,0.87,0.54,0.6),2,true)
	panel(12,10,175,48)
	for i in hero.max_hp:
		var pos := Vector2(32+i*(151./hero.max_hp),29)
		var c := Color("ef5050") if i<hero.hp else Color("57404a")
		draw_circle(pos+Vector2(-3.5,-2),4.6,c)
		draw_circle(pos+Vector2(3.5,-2),4.6,c)
		draw_colored_polygon(PackedVector2Array([pos+Vector2(-8,-1),pos+Vector2(8,-1),pos+Vector2(0,8)]),c)
		if i<hero.hp:
			draw_circle(pos-Vector2(4,3),1.6,IVORY)
	draw_rect(Rect2(24,43,151,5),Color("53405b"))
	draw_rect(Rect2(24,43,151*clampf(1-hero.dash_cd/1.15,0,1),5),BLUE)
	var flight = fight.flight
	if flight.mode==flight.AETHER:
		var passive: bool = flight.mode==flight.AETHER
		var text := "Эфирный полёт" if passive else "Q   Взлететь"
		var ratio := 1.0
		var accent := BLUE if passive else GOLD
		if not passive and flight.airborne:
			text = "Полёт   %.1f с" % flight.remaining
			ratio = flight.remaining/flight.DURATION
			if ratio<.25:
				accent = Color("ff8356")
		elif not passive and flight.cooldown>0:
			text = "Взлёт через %.1f с" % flight.cooldown
			ratio = 1.0-flight.cooldown/flight.RECOVERY
		panel(198,10,176,48)
		label_at(text,286,34,14,accent)
		draw_rect(Rect2(210,43,152,5),Color("53405b"))
		draw_rect(Rect2(210,43,152*ratio,5),accent)
	var power = fight.power
	var entry: Array = power.TRAITS[hero.rig.race]
	if entry[2]>0.:
		var start := 198
		var timer: float = power.duration if power.duration>0 else power.recovery
		var color := Color(entry[4]) if power.duration>0 or timer<=.00001 else Color("dcc6b2")
		panel(start,10,194,44)
		label_at("Q   "+entry[0] if timer<=.00001 else "%s  %.1f" % [entry[0],timer],start+97,33,13,color)
		var bar: float = power.duration/entry[3] if power.duration>0 else 1.-power.recovery/maxf(power.total,.01)
		draw_rect(Rect2(start+12,41,170,4),Color("53405b"))
		draw_rect(Rect2(start+12,41,170*bar,4),color)
	if scene.descent:
		preload("res://src/descent_hud.gd").show(self,scene)
		return
	if scene.has_method("draw_world"):
		scene.draw_world(self)
		return
	Art.bar(self,fight.mix)
	panel(584,10,125,32)
	label_at("N   Вещи · %d"%String.num_int64(fight.gear.mask,2).count("1"),646,32,14,BLUE)
	panel(718,10,230,38)
	var wave_name: String = fight.Waves.NAMES[fight.wave]
	var number := "%d/3" % (fight.wave+1) if fight.mode==0 else "№ %d" % fight.mode
	if fight.practice:
		label_at("Полигон   ·   %d/3"%fight.kills,833,34,14,GOLD)
	else:
		label_at("%s    ·    %s    ·    %d/%d" % [number,wave_name.to_upper(),fight.wave_kills,fight.Waves.COUNTS[fight.wave]],833,34,14,GOLD)
	if fight.veteran:
		label_at("Ветеран",875,88,13,GOLD)
	if fight.remaining_delay>0:
		panel(300,466,360,46)
		label_at("Далее    ·    %s    ·    %d" % [fight.Waves.NAMES[fight.wave+1],ceili(fight.remaining_delay)],480,495,18,GOLD)
	if hero.slow>0:
		label_at("Паутина",480,453,15,BLUE)
	if not fight.started and not fight.practice:
		panel(46,465,868,66)
		for i in 4:
			var x := 240+i*160
			if i==fight.mode:
				draw_rect(Rect2(x-68,471,136,24),Color("76472d"))
				draw_line(Vector2(x-68,495),Vector2(x+68,495),GOLD,1.3)
			var title: String = "Три волны" if i==0 else fight.Waves.NAMES[i-1]
			label_at("%d   %s"%[i,title],x,489,15,GOLD if i==fight.mode else IVORY)
		label_at("WASD  Ход     Стрелки / ЛКМ  Атака     Shift  Рывок     P  Пауза     F2  Раса     G  Пол     F4  Осмотр     F10  Экран",480,517,14)
	elif scene.backdrop.cleared:
		panel(280,483,400,40)
		label_at("Выйдите через ворота под черепом",480,509,17,GOLD)
		draw_line(Vector2(480,155),Vector2(480,128),GOLD,4)
		draw_colored_polygon(PackedVector2Array([Vector2(480,115),Vector2(471,130),Vector2(489,130)]),GOLD)
	if scene.paused or fight.outcome != "":
		draw_rect(Rect2(0,0,960,540),Color(0.06,0.04,0.09,0.53))
		panel(285,204,390,132)
		var title := "Пауза" if scene.paused else ("Комната пройдена" if fight.outcome=="won" else "Герой пал")
		label_at(title,480,248,26,GOLD)
		label_at("P   Продолжить     ·     R   Заново" if scene.paused else "R   Повторить бой",480,285,16)
		label_at("0   Три волны    ·    1 / 2 / 3   Отдельный бой",480,312,13)

const FX = preload("res://src/effects.gd")
func effects(rig):
	var scale_factor: float = (540./scene.camera.size if scene.preview else 40.)*rig.size_ratio
	var origin: Vector2 = scene.camera.unproject_position(rig.global_position)/scene.actors.size.x*960. if scene.preview else scene.screen(rig.global_position)
	var target := Vector2(1.09,0)
	if not scene.preview:
		target = (scene.screen(scene.fight.power.center)-origin)/scale_factor
	draw_set_transform(origin,0,Vector2.ONE*scale_factor)
	FX.draw(self,rig,target,scene.preview!=null or scene.fight.power.decoy_hp>0)
	draw_set_transform(Vector2.ZERO)
