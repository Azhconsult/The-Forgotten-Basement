extends RefCounted

# Stable IDs double as the original H8 station actions.
const BOOK={
	"forge":{"name":"Медный слиток","job":"Плавка","station":"forge","cost":{"ore":2},"result":"Слиток × 1","note":"Медь для ковки и инженерного дела."},
	"smith":{"name":"Поножи жатвы","job":"Ковка","station":"smith","cost":{"bar":1},"result":"Поножи жатвы","note":"+5% к скорости ходьбы. Надеть в N."},
	"bench":{"name":"Наручи жатвы","job":"Инженерное дело","station":"bench","cost":{"bar":1,"coil":1},"result":"Наручи жатвы","note":"+5% к урону камня. Надеть в N."},
	"pick":{"name":"Медная кирка","job":"Ковка","station":"smith","cost":{"bar":1,"stone":1},"result":"Медная кирка","note":"+1 руда с каждой третьей медной жилы."},
	"wrench":{"name":"Гаечный ключ","job":"Инженерное дело","station":"bench","cost":{"bar":1,"stone":1},"result":"Гаечный ключ","note":"Экономит камень при сборке пары бомб.","source":"Награда Ратмира за «Ремесло под защитой»"},
	"pair":{"name":"Две бомбы","job":"Инженерное дело","station":"bench","cost":{"stone":2,"herb":1},"result":"Обычная бомба × 2","note":"B в бою рядом с врагом.","source":"Редкий чертёж у Марты в лавке припасов"}
}
const TRADE={
	"buy":{"name":"Купить руду","cost":{"coin":2},"result":"Медная руда × 1","note":"Две порции руды дают слиток."},
	"sell":{"name":"Продать камень","cost":{"stone":1},"result":"Монета × 1","note":"Камень пригодится и для инструментов."},
	"bombshop":{"name":"Купить бомбу","cost":{"coin":1},"result":"Обычная бомба × 1","note":"B в бою рядом с врагом."},
	"blueprint":{"name":"Чертёж «Две бомбы»","cost":{"coin":3},"result":"Изучить рецепт навсегда","note":"Сборка у верстака в кузнице."},
	"herbs":{"name":"Продать травы","cost":{"herb":2},"result":"Монета × 1","note":"Лея сушит травы для настоев."}
}
const SITES={"bench":"Верстак","smith":"Ученик","forge":"Горн"}
const MATERIAL={"ore":"Медная руда","stone":"Камень","herb":"Луговая трава","bar":"Медный слиток","coin":"Монеты","coil":"Резонатор"}

static func options(site):
	if site in SITES: return BOOK.keys().filter(func(k): return BOOK[k].station==site)
	if site=="herbs": return ["herbs"]
	if site in TRADE: return ["buy","sell","bombshop","blueprint"]
	return []

static func known(d,id):
	return not BOOK[id].has("source") or id in d.learned

static func cost(d,id):
	var amounts=(BOOK if id in BOOK else TRADE)[id].cost.duplicate()
	if id=="pair" and "wrench" in d.tools: amounts.stone-=1
	return amounts

static func stock(d):
	return {"ore":d.bag[0],"stone":d.bag[1],"herb":d.bag[2],"bar":d.bars,"coil":int(d.quest.get("coil",false) and not d.parts&1),"coin":d.coins}

static func reason(d,id):
	if id in BOOK and not known(d,id): return "Сначала изучи рецепт"
	if id=="blueprint" and known(d,"pair"): return "Чертёж уже изучен"
	if id in d.tools: return "Инструмент уже работает"
	if (id=="bench" and d.parts&1) or (id=="smith" and d.parts&2): return "Уже в снаряжении"
	var have=stock(d)
	var need=cost(d,id)
	for mat in need:
		if need[mat]>have[mat]: return "Не хватает • "+MATERIAL[mat].to_lower()
	return ""

static func transact(d,id):
	var error=reason(d,id)
	if error: return error
	var have=stock(d)
	var need=cost(d,id)
	for mat in need: have[mat]-=need[mat]
	d.bag=[have.ore,have.stone,have.herb]
	d.bars=have.bar
	d.coins=have.coin
	# Coil remains a historical quest flag. The bracers bit consumes its sole use.
	if id in BOOK:
		d.quest.smithy=true
		match BOOK[id].station:
			"forge": d.work[1]+=1
			"smith": d.work[2]+=1
			"bench": d.engineering+=1
	match id:
		"buy": d.bag[0]+=1
		"sell","herbs": d.coins+=1
		"bombshop": d.bombs+=1
		"blueprint":
			d.learned.append("pair")
			return "Изучен редкий чертёж «Две бомбы». В кузнице подойди к верстаку."
		"forge": d.bars+=1
		"smith": d.parts|=2
		"bench": d.parts|=1
		"pick","wrench": d.tools.append(id)
		"pair": d.bombs+=2
	var item=(BOOK if id in BOOK else TRADE)[id]
	return item.result+"  •  "+item.note

static func mine(d):
	if "pick" not in d.tools: return 1
	d.pick_progress=(d.pick_progress+1)%3
	return 2 if d.pick_progress==0 else 1
