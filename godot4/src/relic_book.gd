extends RefCounted
const ATLAS = preload("res://assets/Relics.png")
const R = preload("res://src/relics.gd")
const GOLD := Color("ffd683")
const MUTED := Color("dbc3af")
const MINT := Color("9df2cb")
const CYAN := Color("9ae3ff")
const KEYS := ["1","2","3","4","5","6","7","8","9","Q","W","E"]

static func sprite(c,i: int,center: Vector2,w: float):
	c.draw_texture_rect_region(ATLAS,Rect2(center-Vector2.ONE*w*.5,Vector2.ONE*w),Rect2(i%4*256,i/4*256,256,256))

static func show(c,scene):
	var r = scene.fight.gear
	var slot: int = scene.slot
	c.draw_rect(Rect2(0,0,960,540),Color("0c0716e5"))
	c.panel(17,12,926,516)
	c.draw_rect(Rect2(25,20,910,500),Color("1e1522"))
	c.label_at("СНАРЯЖЕНИЕ",158,52,23,GOLD)
	c.label_at("Стрелки   Осмотр      ·      Пробел   Надеть или снять      ·      0   Снять вещи и руны",590,49,13,MUTED)
	for i in 12:
		var x := 109+(i%4)*151
		var y := 66+(i/4)*103
		var on := bool(r.mask & (1<<i))
		var box := Rect2(x-72,y,144,96)
		c.draw_rect(box,Color("25463e") if on else Color("352737" if i<8 else "29293f"))
		c.draw_rect(box,GOLD if i==slot else (MINT if on else Color("574052")),false,2. if i==slot else 1.)
		c.label_at(KEYS[i],x-56,y+19,14,GOLD)
		if on:
			c.label_at("◆",x+54,y+19,12,MINT)
		sprite(c,i,Vector2(x,y+29),56.)
		c.label_at(R.SHORT[i],x,y+70,13,Color.WHITE)
		c.label_at(R.BONUS[i],x,y+87,13,MINT if on else CYAN)
	c.draw_rect(Rect2(650,66,273,302),Color("302736"))
	c.label_at("ВАШИ ХАРАКТЕРИСТИКИ",786,94,16,GOLD)
	var stats := [
		["Урон камня",r.damage,1.,"%.2f"],
		["Бросков в секунду",r.rate/R.PERIOD,1./R.PERIOD,"%.2f"],
		["Ходьба, м/с",scene.hero.speed*r.stride,scene.hero.speed,"%.2f"],
		["Макс. здоровье",scene.hero.max_hp,r.base_health,"%d"],
		["Полёт камня, м/с",r.speed,R.SPEED,"%.2f"],
		["Дальность, м",r.reach,R.REACH,"%.2f"]]
	for i in stats.size():
		var row = stats[i]
		var y := 125+31*i
		var value: String = row[3]%row[1]
		c.label_at(row[0],735,y,13,MUTED)
		c.label_at(value.replace(".",","),872,y,15,MINT if row[1]>row[2] else Color.WHITE)
		c.draw_line(Vector2(666,y+9),Vector2(906,y+9),Color("503e4b"))
	c.label_at("РУНЫ",696,341,13,CYAN)
	for i in 4:
		var xy := Vector2(752+i*41,336)
		if r.mask & (256<<i):
			sprite(c,i+8,xy,34.)
		else:
			c.draw_circle(xy,4.,Color("70566b"))
	c.draw_rect(Rect2(37,381,886,96),Color("392936"))
	sprite(c,slot,Vector2(88,428),84.)
	c.label_at(R.NAMES[slot],486,405,17,GOLD)
	c.label_at(R.IDS[slot],186,405,12,MUTED)
	var enabled := bool(r.mask & (1<<slot))
	c.label_at("Надето" if enabled else "В запасе",848,405,14,MINT if enabled else MUTED)
	c.label_at(R.DETAIL[slot],527,434,14,Color.WHITE)
	c.label_at(R.STORY[slot],527,458,13,MUTED)
	c.label_at("Tab   Стихии      ·      Enter   Продолжить      ·      F7   Сложность      ·      F8   Полигон / бой      ·      Бой остановлен",480,505,14,GOLD)
