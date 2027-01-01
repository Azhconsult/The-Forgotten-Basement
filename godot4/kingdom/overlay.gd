extends RefCounted
const A=preload("res://kingdom/atlas.gd")
const Counter=preload("res://kingdom/counter.gd")
const Ledger=preload("res://kingdom/ledger.gd")
const Signs=preload("res://kingdom/signs.gd")
const S=Vector2(40,30.2)
const MINT=Color("adf9cd")
const TASKS=["WASD • шаг","Стрелки / ЛКМ • попади в мишень","Shift • рывок","Q • способность","N • вещи","F • трава севернее двора"]
static func paint(w,c):
	var zone=w.district
	var d=w.record.data
	Signs.draw(w,c)
	for cloud in w.fight.clouds:
		var pos=w.screen(cloud.at)
		for j in 17:
			var offset=Vector2.RIGHT.rotated(j*2.39+w.elapsed*.3)*sqrt(j)*17
			c.draw_circle(pos+offset*Vector2(1,.75),18,Color("d4f28069"))
	for m in w.fight.foes:
		var pt=w.screen(m.position)
		if m.beam_time>0 and is_instance_valid(m.beam):
			c.draw_line(pt-Vector2(0,33),w.screen(m.beam.position)-Vector2(0,19),MINT,3,true)
		if m.state=="alert": c.label_at("!",pt.x,pt.y-66,23,c.GOLD)
		elif m.state=="wind":
			c.label_at(m.spec[0],pt.x,pt.y-(140 if m.species==26 else 76),13,c.GOLD)
		elif m.state=="recover" and m.species in [11,21,22]:
			c.label_at("Уязвим",pt.x,pt.y-76,13,MINT)
		if m.species==12 and m.state=="alert":
			for i in 8: c.draw_circle(pt+Vector2.RIGHT.rotated(i*.78)*23,5,Color("805037"))
	var near=w.nearest()
	for obj in zone.things:
		if obj.sprite and not obj.sprite.visible: continue
		var p=c.scene.CENTER+obj.p*S-w.pan
		if obj==near or obj.key in ["garden","prison"] or obj.dest==11: continue
		if p.x<0 or p.x>960 or p.y<55 or p.y>510: continue
		if obj.key in ["door","mentor","lesson","farmer","miner","guard","gardener","family","satchel","scout","miller","ratmir","lea","cargo","bench","test","forge","smith","herbs","buy","bombshop","sell"] or obj.p.distance_to(w.at())<4:
			c.label_at(obj.label,clampf(p.x,96,864),p.y+20,12,c.IVORY)
	if near and not w.harvest:
		var action=near.label
		if near.key=="garden":
			action="Защёлка поднята  •  Сады недоступны" if d.quest.has("latch") else "Сады  •  снять цепь" if d.quest.has("gardener") else "Сады  •  осмотреть замок"
		elif near.key=="door": action="Войти  •  "+near.label
		var title="F    "+action
		var width=ThemeDB.fallback_font.get_string_size(title,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x+32
		var y=423 if w.screen(w.hero.position).y<385 else 159
		c.panel(480-width*.5,y,width,32)
		c.label_at(title,480,y+21,15,c.GOLD)
	if w.harvest:
		var p=w.screen(w.hero.position)
		var a=w.screen(zone.place(w.harvest.p))
		var t=1.-w.pick_time/.85
		var tip=p+Vector2(9,-23)
		var head=tip+Vector2(32,-13).rotated(sin(t*PI*4)*1.1)
		if w.harvest.slot==0 and "pick" in d.tools:
			var side=-1 if sin(w.bearing)<0 else 1
			c.draw_set_transform(p+Vector2(9*side,-23),side*(.4+sin(t*PI*4)*1.1),Vector2(side,1))
			Counter.icon(c,"pick",Rect2(-9,-42,49,49))
			c.draw_set_transform(Vector2.ZERO)
		else:
			c.draw_line(tip,head,Color("99582a"),5,true)
			var blade=(tip-head).orthogonal().normalized()*12
			c.draw_line(head-blade,head+blade,Color("eae4cf"),6,true)
		c.draw_circle(a.lerp(p,t)-Vector2(0,sin(PI*t)*47),6,c.GOLD)
		c.draw_line(p-Vector2(26,65),p+Vector2(-26+52*t,-65),MINT,4.)
	c.panel(405,10,290,44)
	c.label_at(A.title(w.area),550,30,16,c.GOLD)
	c.label_at("Свободный путь" if w.combat_allowed() else "Безопасная зона",550,46,11,MINT)
	c.panel(705,10,244,44)
	c.label_at("M Карта   J Журнал   N Вещи   R Рецепты",827,37,11)
	if w.show_fps: c.label_at("%d FPS  ·  %.2f мс  ·  %.0f МБ"%[Engine.get_frames_per_second(),w.frame_ms,OS.get_static_memory_usage()/1048576.],830,75,13)
	if w.message_time>0:
		banner(c,w.message,464,c.GOLD)
	elif w.lesson:
		var todo=[]
		for i in 6:
			if not d.lessons&(1<<i): todo.append("Пройди над паутиной или травой" if i==3 and w.hero.rig.race=="Aether" else TASKS[i])
		c.label_at("    ·    ".join(todo.slice(0,3)),480,507,15)
	elif w.area==1:
		c.label_at("WASD   Ход     F   Действие     Shift   Рывок     F2 / G   Облик вне двора     M   Карта",480,516,14)
	elif w.hero.slow>0 or w.fight.poison>0: c.label_at("Паутина" if w.hero.slow>0 else "Яд",480,509,15,c.GOLD)
	if w.signal_time>0:
		banner(c,w.record.Signals.receive(w.signal_id,d.wear),76,c.BLUE)
	if not w.pages: return
	c.draw_rect(Rect2(0,0,960,540),Color("120f1cc2"))
	c.panel(55,28,850,483)
	if w.pages in ["trade","recipes"]:
		Counter.draw(w,c)
		c.label_at("Esc   Назад",480,495,12)
		return
	c.label_at({"bag":"Снаряжение","log":"Задания","map":"Златоземье","pause":"Пауза"}[w.pages],480,68,24,c.GOLD)
	match w.pages:
		"pause":
			c.label_at("Ход   WASD      Бросок   ЛКМ / стрелки      Рывок   Shift      Способность   Q",480,190,16)
			c.label_at("F   Действие      C на карте   Возврат в город вне боя      F11   Полный экран",480,245,16)
			c.label_at("P   Продолжить",480,400,16,MINT)
		"log": Ledger.journal(w,c)
		"bag": Ledger.inventory(w,c)
		"map": draw_map(w,c)
	c.label_at("Esc   Назад",480,495,12)

static func dot(i):
	return Vector2(137,113)+A.point(A.MAP[i])*Vector2(170,63)

static func draw_map(w,c):
	var active=3 if w.area>=20 else w.area
	for i in A.LANDS:
		for j in A.LANDS[i][2]:
			if j==11 and not w.record.data.open_prison: continue
			if i<j: c.draw_line(dot(i),dot(j),Color("886744"),3.,true)
	for i in A.LANDS:
		if i==11 and not w.record.data.open_prison: continue
		var p=dot(i)
		c.draw_circle(p,7,c.GOLD if i==active else (MINT if w.record.data.visited.has(i) else Color("8c7873")))
		c.label_at(A.title(i),p.x,p.y-12,12,c.GOLD if i==active else c.IVORY)
	var field=Rect2(125,325,710,123)
	c.draw_rect(field,Color("3d3540"))
	var scale_factor=Vector2(330,50)/w.district.bounds
	for obj in w.district.things:
		var p=field.get_center()+obj.p*scale_factor
		if obj.sprite and not obj.sprite.visible: continue
		c.draw_circle(p,3,MINT if obj.key=="gather" else c.GOLD)
		if obj.key in ["door","prison","garden","lesson","mentor","miner","farmer","mill","gardener","family","scout","satchel","coil","bench","sprout","bloom","thorn","drill_bit","paw","silk","detour","tools","tracks","manifest","cart","keepsake"]:
			c.label_at(obj.label.split(" • ")[0],p.x,p.y-6,11)
	c.draw_circle(field.get_center()+w.at()*scale_factor,5,c.BLUE)
	c.label_at("Голубая точка — герой     •     C — в открытый город вне боя",480,470,13,MINT)

static func banner(c,line,y,col):
	var lines=[""]
	var font=ThemeDB.fallback_font
	for word in line.split(" "):
		var next=lines[-1]+" "+word
		if font.get_string_size(next,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x>835: lines.append(word)
		else: lines[-1]=next
	c.panel(42,y,876,21+lines.size()*20)
	for i in lines.size(): c.label_at(lines[i],480,y+26+20*i,15,col)
