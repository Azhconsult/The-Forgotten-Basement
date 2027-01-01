extends RefCounted
const R = preload("res://src/relic_book.gd")
const A = preload("res://src/element_art.gd")
const D = preload("res://src/descent.gd")
const GOLD := Color("ffda90")
const WHITE := Color("fff2d2")
const MINT := Color("94f1cb")
const INK := Color("191222")
const NOTES := [
	["+5% к урону","основного броска"],["+5% к темпу","бросков"],["+5% к скорости","ходьбы"],["+1 пустое сердце","без лечения"],
	["+5% к урону","основного броска"],["+6% к темпу","бросков"],["+8% к скорости","полёта камня"],["+8% к дальности","полёта камня"],
	["Два осколка по 20%","переносят огонь и лёд"],["Поворот к цели","до 90° в секунду"],["Пробивает первого","врага и бьёт второго"],["Отскок от стены","без повторного удара"]]

static func icon(c,id,point,w):
	if id==D.BRACERS:
		for k in [-1,1]:
			c.draw_set_transform(point+Vector2(k*.17*w,0),k*.16,Vector2.ONE*w/100.)
			c.draw_rect(Rect2(-14,-27,28,54),Color("743f2f"))
			c.draw_rect(Rect2(-14,-27,28,54),INK,false,3.)
			for y in [-23,-6,11]:
				c.draw_rect(Rect2(-17,y,34,13),Color("d8824a"))
				c.draw_line(Vector2(-14,y),Vector2(14,y),GOLD,3.)
				c.draw_circle(Vector2(k*10,y+7),2.5,GOLD)
		c.draw_set_transform(Vector2.ZERO)
	elif id in D.Gear.IDS:
		R.sprite(c,D.Gear.IDS.find(id),point,w)
	else:
		A.sprite(c,D.Mix.ITEMS.find(id),0,point,w)

static func title(id):
	if id==D.BRACERS:
		return "Медные наручи"
	return D.Gear.NAMES[D.Gear.IDS.find(id)] if id in D.Gear.IDS else D.Mix.NAMES[D.Mix.ITEMS.find(id)]

static func notes(id):
	if id==D.BRACERS:
		return NOTES[0]
	return NOTES[D.Gear.IDS.find(id)] if id in D.Gear.IDS else A.DETAILS[D.Mix.ITEMS.find(id)]

static func guard_marker(c,scene):
	var d = scene.descent
	if not d.alive():
		return
	var pos: Vector2 = scene.screen(d.guard.position)
	c.draw_set_transform(pos,0.,Vector2(1,.755))
	c.draw_arc(Vector2.ZERO,31,0,TAU,28,GOLD,1.6,true)
	if d.ward_time>=2.7:
		var u: float = (d.ward_time-2.7)/.8
		var rays: int = 5+2*d.depth()
		for i in rays:
			var angle: float = TAU*(i+.5*((d.volley+1)%2))/rays
			var dir := Vector2.RIGHT.rotated(-angle)
			c.draw_line(dir*30,dir*(45.+u*64.),Color(1.,.58,.25,.9),3.,true)
	c.draw_set_transform(Vector2.ZERO)

static func show(c,scene):
	var d = scene.descent
	var f = scene.fight
	var depth: int = d.depth()
	c.panel(400,10,293,44)
	c.label_at("%d/3    %s"%[depth+1,D.FLOORS[depth]],546,30,15,GOLD)
	for i in 9:
		var x := 456+(i/3)*63+(i%3)*19
		c.draw_rect(Rect2(x,39,15,5),MINT if i<d.index else (GOLD if i==d.index else Color("6e5260")))
	c.panel(700,10,248,44)
	c.label_at("%s    %d/%d"%[D.ROOMS[d.index],f.wave_kills,d.room_count],824,37,14,WHITE)
	if scene.show_fps:
		c.label_at("%d FPS"%Engine.get_frames_per_second(),884,79,14,MINT)
	if not d.owned.is_empty():
		c.panel(14,62,17+d.owned.size()*32,36)
		for i in d.owned.size():
			icon(c,d.owned[i],Vector2(38+i*32,80),29.)
	if d.alive():
		c.panel(338,63,284,38)
		c.label_at(D.GUARDS[depth],480,82,14,GOLD)
		c.draw_rect(Rect2(350,88,260,5),INK)
		c.draw_rect(Rect2(350,88,260*d.guard.hp/d.guard.life_cap,5),Color("fb8060"))
	if not d.choices.is_empty():
		c.draw_rect(Rect2(0,0,960,540),Color("0c0716cf"))
		c.panel(58,74,844,401)
		c.label_at("ВЫБЕРИТЕ НАГРАДУ",480,115,23,GOLD)
		c.label_at("Один предмет до конца забега     ·     Вещи действуют сразу",480,142,14,WHITE)
		for i in 3:
			var id = d.choices[i]
			var x := 214+i*266
			var box := Rect2(x-127,162,254,253)
			c.draw_rect(box,Color("3e3232") if d.selected==i else Color("261e29"))
			c.draw_rect(box,GOLD if d.selected==i else Color("926548"),false,2.)
			c.label_at(str(i+1),x-102,192,18,GOLD)
			icon(c,id,Vector2(x,230),110.)
			c.label_at(title(id),x,310,14,GOLD)
			var lines = notes(id)
			c.label_at(lines[0],x,340,15,WHITE)
			c.label_at(lines[1],x,361,15,WHITE)
			var tag: String = "Страж рубежей   ·   %d/3"%(scene.sets.count(1)+1) if id in D.GUARD_SET else id
			c.label_at(tag,x,394,13,MINT)
		c.label_at("1 / 2 / 3    Взять предмет      ·      ← →    Выбор      ·      Enter    Подтвердить",480,450,15,WHITE)
		return
	if scene.paused or f.outcome!="":
		c.draw_rect(Rect2(0,0,960,540),Color("110b17ca"))
		c.panel(99,58,762,433)
		var heading := "Снаряжение" if scene.paused else ("Три этажа пройдены" if f.outcome=="won" else "Герой пал")
		c.label_at(heading,480,99,24,GOLD)
		c.label_at("Забег %04d    ·    Врагов побеждено %d    ·    В бою %d:%02d"%[d.seed_value,d.kills,int(d.seconds)/60,int(d.seconds)%60],480,129,15,WHITE)
		c.label_at("Урон %.2f     ·     Бросков/с %.2f     ·     Шаг %.2f м/с     ·     ОЗ %d/%d"%[f.gear.damage,f.gear.rate/.21,scene.hero.speed*f.gear.stride,scene.hero.hp,scene.hero.max_hp],480,161,15,MINT)
		for i in d.owned.size():
			var id = d.owned[i]
			var x: int = 302+356*(i%2)
			var y: int = 204+53*(i/2)
			icon(c,id,Vector2(x-141,y),45.)
			c.label_at(title(id),x+22,y-2,14,GOLD)
			c.label_at(" ".join(notes(id)),x+22,y+16,12,WHITE)
		if d.owned.is_empty():
			c.label_at("Первая награда появится после зачистки.",480,270,16,WHITE)
		var info := "P   Продолжить" if scene.paused else "Конец забега"
		if d.hard:
			info += "   ·   Ветеран"
		c.label_at("%s     ·     Страж рубежей   %d/3"%[info,scene.sets.count(1)],480,426,15,MINT)
		c.label_at("R   Повторить маршрут       F5   Новый забег       F8   "+("В город" if scene.has_meta("campaign") else "Выйти в тренировку"),480,462,15,GOLD)
		return
	if scene.backdrop.cleared:
		var msg := "К воротам на севере" if d.hard else "К воротам на севере    ·    +1 ОЗ"
		if d.index%3==2:
			msg = "К лестнице    ·    +%d ОЗ на новом этаже"%(2 if d.hard else 4)
		if d.index==8:
			msg = "К воротам    ·    Завершить забег"
		c.panel(229,471,502,46)
		c.label_at(msg,480,500,17,GOLD)
		var tip := Vector2(480,123+4*sin(d.screen_time*6))
		c.draw_colored_polygon(PackedVector2Array([tip,tip+Vector2(-10,14),tip+Vector2(10,14)]),GOLD)
	elif f.mix.last>=0 and f.mix.clock<f.mix.notice_until:
		c.panel(215,471,530,54)
		c.label_at(D.Mix.TITLE[f.mix.last],480,493,16,GOLD)
		c.label_at(D.Mix.RESULT[f.mix.last],480,513,13,WHITE)
	elif not f.started or d.ready>0:
		c.panel(114,470,732,46)
		c.label_at("WASD   Ход     Стрелки / ЛКМ   Бросок     Shift   Рывок     Q   Способность     N   Вещи",480,499,15,WHITE)
