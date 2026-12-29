extends Node2D
var scene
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
	if scene.preview:
		var view = scene.preview
		panel(290,14,380,42)
		label_at("%02d / %02d    ·    %s" % [view.index+1,view.ACTORS.size(),view.ACTORS[view.index][1]],480,42,18,GOLD)
		if view.rig.kind.begins_with("Aether") or view.rig.kind.begins_with("Demon"):
			var innate: bool = view.rig.kind.begins_with("Aether")
			panel(40,232,218,78)
			label_at("Эфирный полёт" if innate else "Взмах крыльев",149,258,17,BLUE if innate else GOLD)
			label_at("Расовая способность" if innate else "Классовая способность",149,280,13)
			label_at("Действует постоянно" if innate else "E   Полёт   ·   4 с / 8 с",149,299,13)
		panel(47,485,866,39)
		var action := "Стоп" if view.moving else "Пуск"
		var camera_hint := "W S  Наклон     G  Пол     Enter  Выбрать     " if view.index<view.HERO_COUNT else ""
		label_at("← →  Модель     A D  Поворот     %sПробел  %s       Esc  К бою" % [camera_hint,action],480,510,14)
		return
	var fight = scene.fight
	var hero = scene.hero
	for enemy in fight.foes:
		if enemy.hp < enemy.max_hp:
			var at := Vector2(scene.screen(enemy.position))-Vector2(17,62 if scene.drawn and enemy.kind=="BlueFly" else (48 if enemy.kind=="BlueFly" else 43))
			draw_rect(Rect2(at,Vector2(34,5)),INK)
			draw_rect(Rect2(at+Vector2.ONE,Vector2(32.0*enemy.hp/enemy.max_hp,3)),Color("ff8456"))
	for p in fight.shots:
		var xy := Vector2(scene.screen(p.pos))-Vector2(0,16)
		if p.get("air",false):
			xy.y -= 24.0*clampf((p.life-2.22)/.28,0,1)
		var d := Vector2(p.vel.x,p.vel.z*0.755).normalized()
		var tint := GOLD if p.kind=="Rogue" else (BLUE if p.kind=="Weaver" else Color("fe6072"))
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
		var pos := Vector2(32+i*22,29)
		var c := Color("ef5050") if i<hero.hp else Color("57404a")
		draw_circle(pos+Vector2(-3.5,-2),4.6,c)
		draw_circle(pos+Vector2(3.5,-2),4.6,c)
		draw_colored_polygon(PackedVector2Array([pos+Vector2(-8,-1),pos+Vector2(8,-1),pos+Vector2(0,8)]),c)
		if i<hero.hp:
			draw_circle(pos-Vector2(4,3),1.6,IVORY)
	draw_rect(Rect2(24,43,151,5),Color("53405b"))
	draw_rect(Rect2(24,43,151*clampf(1-hero.dash_cd/1.15,0,1),5),BLUE)
	var flight = fight.flight
	if flight.mode!=flight.GROUND:
		var passive: bool = flight.mode==flight.AETHER
		var text := "Эфирный полёт" if passive else "E   Взлететь"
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
	panel(535,10,174,32)
	label_at("F6    ·    Рисунок" if scene.drawn else "F6    ·    3D",622,32,15,BLUE if scene.drawn else GOLD)
	panel(718,10,230,38)
	var wave_name: String = fight.Waves.NAMES[fight.wave]
	var number := "%d/3" % (fight.wave+1) if fight.mode==0 else "№ %d" % fight.mode
	label_at("%s    ·    %s    ·    %d/%d" % [number,wave_name.to_upper(),fight.wave_kills,fight.Waves.COUNTS[fight.wave]],833,34,14,GOLD)
	if fight.remaining_delay>0:
		panel(300,466,360,46)
		label_at("Далее    ·    %s    ·    %d" % [fight.Waves.NAMES[fight.wave+1],ceili(fight.remaining_delay)],480,495,18,GOLD)
	if scene.show_fps:
		label_at("%d FPS" % Engine.get_frames_per_second(),901,67,15,BLUE)
	if hero.slow>0:
		label_at("Паутина",480,453,15,BLUE)
	if not fight.started:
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
