extends RefCounted

const R=preload("res://kingdom/recipes.gd")
const L=preload("res://kingdom/ledger.gd")
const Art=preload("res://kingdom/puppet.gd")
const ART=preload("res://kingdom/art/trade.png")
const ICONS={"pick":0,"wrench":1,"pair":2,"bombshop":2,"blueprint":3}
const ALERT=Color("f49e83")

static func icon(c,id,rect):
	if id in ["buy","sell","herbs"]:
		var src=Art.region("grove",{"buy":4,"sell":3,"herbs":1}[id])
		var size=src.size*rect.size.x/maxf(src.size.x,src.size.y)
		c.draw_texture_rect_region(Art.sheet("grove"),Rect2(rect.get_center()-size*.5,size),src)
		return
	var cell=ICONS.get(id,3)
	c.draw_texture_rect_region(ART,rect,Rect2((cell%2)*256,(cell>>1)*256,256,256))

static func draw(w,c):
	var d=w.record.data
	var id=w.offers[w.selected]
	var reading=w.pages=="recipes"
	var crafting=id in R.BOOK
	var entries=R.BOOK if crafting else R.TRADE
	var item=entries[id]
	var title="Книга рецептов" if reading else "Кузница" if crafting else "Травная лавка  •  Лея" if id=="herbs" else "Лавка припасов  •  Марта"
	c.label_at(title,480,69,24,c.GOLD)
	c.draw_rect(Rect2(410,92,460,306),Color("312332"))
	c.draw_line(Vector2(410,92),Vector2(410,398),Color("845537"),2)
	for i in w.offers.size():
		var key=w.offers[i]
		var y=92+51*i
		var active=i==w.selected
		if active:
			c.draw_rect(Rect2(89,y,321,49),Color("6d4532"))
			c.draw_rect(Rect2(89,y,4,49),c.GOLD)
		var subtitle=""
		if crafting:
			subtitle=R.SITES[entries[key].station]+"   /   "+("Изучено" if R.known(d,key) else "Не изучено")
			if key in d.tools: subtitle="В работе"
		else:
			var price=R.cost(d,key)
			var mat=price.keys()[0]
			subtitle=R.MATERIAL[mat]+" × "+str(price[mat])
			if key=="blueprint" and R.known(d,"pair"): subtitle="Изучено"
		icon(c,key,Rect2(103,y+6,37,37))
		L.left(c,entries[key].name,154,y+21,237,16,c.GOLD if active else c.IVORY)
		L.left(c,subtitle,154,y+39,237,12,L.MUTED)
	var topic=item.job+"   /   "+R.SITES[item.station] if crafting else "Редкий чертёж" if id=="blueprint" else "Обмен"
	L.left(c,topic,436,120,326,14,c.GOLD)
	L.left(c,item.result,436,151,320,20,L.MINT)
	icon(c,id,Rect2(770,101,83,83))
	L.left(c,item.note,436,183,415)
	c.draw_line(Vector2(434,196),Vector2(847,196),Color("815843"))
	L.left(c,"Материалы" if crafting else "Цена",436,220,220,13,c.GOLD)
	c.label_at("Есть",722,220,13,c.GOLD)
	c.label_at("Нужно",810,220,13,c.GOLD)
	var have=R.stock(d)
	var need=R.cost(d,id)
	var y=249
	for mat in need:
		L.left(c,R.MATERIAL[mat],436,y,240,15)
		c.label_at(str(have[mat]),722,y,15,L.MINT if have[mat]>=need[mat] else ALERT)
		c.label_at(str(need[mat]),810,y,15)
		y+=25
	var source=item.get("source","Доступно сразу") if crafting else "Монеты  %d     Руда  %d     Бомбы  %d"%[d.coins,d.bag[0],d.bombs]
	if id=="pair": source+="  •  %d монеты"%R.TRADE.blueprint.cost.coin
	if id=="pick" and id in d.tools: source="До дополнительной руды осталось жил • %d"%(3-d.pick_progress)
	if id=="bench" and not d.quest.has("coil") and not d.parts&1: source="Резонатор • списанный бур к югу от Борина"
	L.left(c,source,436,310,410,14,L.MUTED)
	var reason=R.reason(d,id)
	var action="В кузнице • "+R.SITES[item.station] if reading else "Enter    Изготовить" if crafting else "Enter    Подтвердить"
	c.draw_rect(Rect2(434,335,412,42),Color("462935" if reason else "23443c"))
	c.label_at(reason if reason else action,640,362,16,ALERT if reason else L.MINT)
	var tools=[]
	for key in ["pick","wrench"]:
		if key in d.tools: tools.append(R.BOOK[key].name)
	c.label_at("Инструменты в работе     •     "+("   /   ".join(tools) if tools else "пока нет"),480,432,14,L.MINT)
	c.label_at("↑  ↓    Выбор     •     "+("F у мастера или станка для изготовления" if reading else "Enter    Одна операция"),480,464,14,c.GOLD)
