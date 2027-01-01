extends RefCounted

const MINT=Color("adf9cd")
const MUTED=Color("c4b5ac")
const SOURCES=["Верстак в кузнице","Ученик кузнеца","Фермер • мельница","Сады • позже","Сады • позже"]
const LABELS=["Наручи","Поножи","Кираса","Венец","Сердечник"]

static func left(c,line,x,y,width,size=14,color=Color("fff0cb")):
	var font=ThemeDB.fallback_font
	while size>10 and font.get_string_size(line,HORIZONTAL_ALIGNMENT_LEFT,-1,size).x>width: size-=1
	c.draw_string(font,Vector2(x,y),line,HORIZONTAL_ALIGNMENT_LEFT,width,size,color)

static func journal(w,c):
	var d=w.record.data
	var side=w.book_tab==1
	var rows=w.record.Errands.entries(d.quest) if side else w.record.status()
	for i in 2:
		var x=83+399*i
		c.draw_rect(Rect2(x,82,395,31),Color("674337" if i==w.book_tab else "312433"))
		c.label_at(["‹   Путь к Садам","Истории жителей   ›"][i],x+197,103,15,c.GOLD if i==w.book_tab else MUTED)
	if rows.is_empty():
		c.label_at("Жители расскажут о своих заботах. Загляни к Лее в травную лавку.",480,218,16)
	var h=45 if side else 60
	for i in rows.size():
		var y=134+i*h
		var row=rows[i]
		var done=row[2]=="Готово"
		c.draw_line(Vector2(84,y+24),Vector2(876,y+24),Color("503844"))
		left(c,row[0],95,y,540,15,MINT if done else c.GOLD)
		left(c,row[1],95,y+17,770,13)
		c.label_at(row[2],796,y,13,MINT if done else MUTED)
	c.label_at("Добыча  %d     Плавка  %d     Ковка  %d     Инженерное дело  %d"%(d.work+[d.engineering]),480,457,14,MINT)
	c.label_at("←  →    Сменить раздел",480,479,12,c.GOLD)

static func inventory(w,c):
	var r=w.record
	var d=r.data
	var rows=r.list_items()
	var owned=String.num_int64(d.parts,2).count("1")
	var wearing=String.num_int64(d.wear,2).count("1")
	c.label_at("Руда  %d     Камень  %d     Травы  %d     Слитки  %d     Монеты  %d     Пластины  %d     Бомбы  %d"%(d.bag+[d.bars,d.coins,d.scrap,d.bombs]),480,99,14,MINT)
	c.draw_line(Vector2(501,120),Vector2(501,403),Color("755447"),1.5)
	var first=maxi(0,w.selected-6)
	if not rows: c.label_at("За первой вещью загляни в кузницу.",284,185,15)
	for i in range(first,mini(first+7,rows.size())):
		var y=145+(i-first)*37
		var row=rows[i]
		if i==w.selected: c.draw_rect(Rect2(80,y-21,410,31),Color("664436"))
		if row[0] is String: preload("res://src/descent_hud.gd").icon(c,row[0],Vector2(104,y-6),27)
		else: c.label_at("◆",104,y,17,c.GOLD)
		left(c,r.PLATES[row[0]] if row[0] is int else row[1],126,y,276,14)
		c.label_at("Надето" if row[2] else "В сумке",448,y,12,MINT if row[2] else MUTED)
	if rows:
		var id=rows[w.selected][0]
		if id is int:
			left(c,"◆  Комплект жатвы   /   "+r.BONUSES[id],88,386,402,14,c.GOLD)
			left(c,"Штрафов нет. "+("Перевод входящих сигналов при ношении." if id==0 else "Отдельного сюжетного эффекта нет."),88,407,402,13)
		else:
			var desc="Урон камня +5%."
			if id in r.Mix.ITEMS: desc=r.Mix.HELP[r.Mix.ITEMS.find(id)]
			elif id in r.Gear.IDS: desc=r.Gear.DETAIL[r.Gear.IDS.find(id)]
			left(c,desc,88,398,405,13)
	c.label_at("◆  Комплект жатвы",694,141,19,c.GOLD)
	c.label_at("Собрано  %d/5     Надето  %d/5"%[owned,wearing],694,167,15,MINT)
	for i in [0,1,2,4,3]:
		var y=196+[0,1,2,4,3].find(i)*26
		var has=d.parts&(1<<i)
		left(c,("◆  " if has else "–   ")+LABELS[i],522,y,140,14,c.GOLD if has else MUTED)
		left(c,("Надето" if d.wear&(1<<i) else "Получено") if has else SOURCES[i],674,y,205,14,MINT if has else MUTED)
	c.label_at("Полный комплект",693,345,15,c.GOLD)
	c.label_at("Первое превращение и ответ Жнецу",693,367,14)
	c.label_at("Форма пока недоступна",693,389,13,MUTED)
	var part="Резонатор установлен" if d.parts&1 else ("Резонатор в сумке" if d.quest.has("coil") else "Резонатор • списанный бур на кряже")
	c.label_at(part+"     /     B   Бомба рядом с врагом",480,438,14,MINT)
	c.label_at("↑  ↓   Выбор     Enter   Надеть или снять     R   Рецепты и инструменты",480,469,14,c.GOLD)
