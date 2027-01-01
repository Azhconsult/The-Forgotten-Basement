extends RefCounted
const Gear = preload("res://src/relics.gd")
const Mix = preload("res://src/infusion.gd")
const PLATES = ["Наручи жатвы","Поножи жатвы","Кираса жатвы","Венец из Садов"]
const CROWN = "R01-GARDENS-CROWN"
var path = "user://goldvale-1.save"
var data = {
	"version":1,"hero":"Rogue","area":1,"point":Vector2(-8,1),"hp":7.0,"home":1,
	"visited":{},"quest":{},"nodes":{},"dead":{},"clock":0.0,"bag":[0,0,0],"bars":0,
	"items":[],"worn":[],"coins":0,"store":0,"parts":0,"wear":0,"scrap":0,"lessons":0,
	"seed":0,"visits":0,"journal":[],"work":[0,0,0]
}
func read_save():
	for suffix in ["",".bak"]:
		if not FileAccess.file_exists(path+suffix):
			continue
		var file=FileAccess.open(path+suffix,FileAccess.READ)
		if not file: continue
		var state=file.get_var(false)
		if state is Dictionary and state.get("version")==1 and state.has_all(data.keys()):
			data=state
			return true
	return false

func save():
	var file=FileAccess.open(path+".new",FileAccess.WRITE)
	if not file: return false
	file.store_var(data)
	file.flush()
	if file.get_error()!=OK: return false
	file.close()
	var dest=ProjectSettings.globalize_path(path)
	if FileAccess.file_exists(dest) and DirAccess.rename_absolute(dest,dest+".bak")!=OK:
		return false
	return DirAccess.rename_absolute(dest+".new",dest)==OK

func discover(ids):
	for id in ids:
		if id==CROWN:
			data.parts |= 8
		elif (id in Gear.IDS or id in Mix.ITEMS or id=="IT-016") and id not in data.items:
			data.items.append(id)

func apply(f):
	var bits=0
	f.mix.selected=0
	var visuals=preload("res://src/sets.gd").new()
	visuals.enabled=true
	for id in data.worn:
		visuals.receive(id,"equip")
		if id in Gear.IDS: bits |= 1<<Gear.IDS.find(id)
		if id in Mix.ITEMS: f.mix.selected |= 1<<Mix.ITEMS.find(id)
	f.room.sets.stone_theme=visuals.stone_theme
	f.gear.base_health=7+int(bool(data.wear & 4))
	f.gear.set_items(bits,f.hero)
	if "IT-016" in data.worn: f.gear.damage+=.05
	if data.wear & 1: f.gear.damage+=.05
	if data.wear & 2: f.gear.stride*=1.05

func list_items():
	var rows=[]
	for i in 4:
		if data.parts & (1<<i):
			rows.append([i,PLATES[i]+"    "+["+5% к урону","+5% к шагу","+1 к здоровью","Защита Жнеца"][i],bool(data.wear & (1<<i))])
	for id in data.items:
		var label="Медные наручи   +5% к урону"
		if id in Gear.IDS:
			label=Gear.NAMES[Gear.IDS.find(id)]+"   "+Gear.BONUS[Gear.IDS.find(id)]
		elif id in Mix.ITEMS: label=Mix.NAMES[Mix.ITEMS.find(id)]
		rows.append([id,label,id in data.worn])
	return rows

func toggle(slot,f):
	var rows=list_items()
	if slot>=rows.size(): return
	var id=rows[slot][0]
	if id is int: data.wear ^= 1<<id
	elif id in data.worn: data.worn.erase(id)
	else: data.worn.append(id)
	apply(f)

func status():
	var q=data.quest
	return [
		"Дорога в Каменный Венец   ·   "+("письмо передано" if q.has("captain") else ("к капитану в казарму" if q.has("letter") else "поговорить с наставником")),
		"Сломанная жатва   ·   "+("мельница запущена" if q.has("mill") else ("победить косаря у мельницы и осмотреть привод" if q.has("farm") else "разыскать фермера в полях")),
		"Медная жила   ·   "+("выковано частей %d/3"%[int(data.parts&1)+int(bool(data.parts&2))+int(bool(data.parts&4))] if data.parts else "2 руды на слиток, кузница на западе города"),
		"Тишина под городом   ·   "+("караул спасён" if q.has("prison") else "через тюремный двор к спуску"),
		"Дозорный   ·   "+("открыт путь к первой форме" if q.has("boss") else "полная броня жатвы и венец из Садов"),
		"Сады заводной весны   ·   "+("ворота обнаружены, проход закрыт" if q.has("garden") else "северо-восток Золотых полей")
	]

func interact(key,area):
	var d=data
	var q=d.quest
	match key:
		"mentor":
			q.letter=true
			return "Отнеси письмо капитану в казарму. Дорога на востоке. Учебный двор на юго-западе."
		"guard":
			q.guard=true
			return "За воротами споры. Пройди на север к решётке. Из Казематов возвращайся через паузу и F8."
		"miner":
			q.mine=true
			return "Медь рыжая, камень серый. Первые жилы южнее меня. Две порции руды дают слиток."
		"farmer":
			q.farm=true
			return "Косарь стерёжет привод мельницы. Уклонись от обеих кос и ударь, пока он их поднимает."
		"mill":
			if not q.has("farm"): return "Сломана передача. Фермер у западной дороги знает причину."
			if not q.has("scythe"): return "Сперва останови косаря рядом с приводом."
			if not q.has("mill"):
				q.mill=true
				d.scrap+=1
				return "Колесо снова крутится. Забираешь закалённую пластину для кирасы."
			return "Мельничный привод работает."
		"garden":
			q.garden=true
			return "Сады заводной весны. Створки опутаны цепями. Внутри мерно стучат шестерни."
		"watch":
			q.watch=true
			return "Щит разрезан надвое. Без четырёх надетых частей жатвы первый удар Жнеца смертелен."
		"rune":
			q.rune=true
			return "Под лишайником семь жрецов склонились у трещины. Двое стёрты вместе с именами."
		"cache":
			var id="cache%d"%area
			if q.has(id): return "Тайник пуст."
			q[id]=true
			d.coins+=2
			return "На дне кошеля две медные монеты."
		"well","rest":
			return "Здоровье восстановлено."
		"hint":
			return ["Кузница к западу от рынка.","Из лавки видно башню казармы.","У ворот тюрьмы даже птицы молчат."][randi()%3]
		"forge":
			if d.bag[0]<2: return "Плавка требует две порции медной руды с кряжа."
			d.bag[0]-=2
			d.bars+=1
			d.work[1]+=1
			return "Медный слиток готов. Ученик у наковальни поможет выковать броню."
		"smith":
			if d.parts&7==7: return "Остался венец. Ищи его за воротами Садов."
			if d.bars<1: return "Сначала выплави слиток у горна."
			var i=0 if not d.parts&1 else (1 if not d.parts&2 else 2)
			if i==2 and not d.scrap: return "Для кирасы нужна пластина с мельницы. Поговори с фермером."
			if i==2: d.scrap-=1
			d.parts |= 1<<i
			d.bars-=1
			d.work[2]+=1
			return PLATES[i]+" готовы. Открой N и надень вещь."
		"sell":
			if not d.bag[1]: return "Куплю камень за медяк. Руду продаю у полки справа."
			d.bag[1]-=1
			d.coins+=1
			return "Камень продан за медяк."
		"buy":
			if d.coins<2: return "Медная руда стоит два медяка."
			d.coins-=2
			d.bag[0]+=1
			return "Получена медная руда."
		"herbs":
			if d.bag[2]<2: return "Принеси две луговые травы. Я заплачу медяк."
			d.bag[2]-=2
			d.coins+=1
			return "Травы развешены на просушку. Получен медяк."
		"captain":
			if not q.has("letter"): return "Жду вестей от наставника из Тихого Дола."
			if not q.has("captain"):
				q.captain=true
				d.coins+=2
				return "Спасибо за письмо. Фермеры пропадают, машины взбесились, а тюрьма заросла грибами."
			return "Ищи фермера на востоке. Защиту от Жнеца выкуешь в кузнице."
		"store":
			if d.store:
				d.bag[1]+=d.store
				d.store=0
				return "Камень возвращён."
			d.store=d.bag[1]
			d.bag[1]=0
			return "Камня на хранении %d. Обратись снова, чтобы забрать."%d.store
		"archive":
			return "Так изображали старый дозор. Кто стёр два имени?" if q.has("rune") else "К западу от руин сохранилась часть росписи. Принеси её описание."
	return ""
