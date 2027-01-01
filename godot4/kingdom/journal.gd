extends RefCounted
const Gear = preload("res://src/relics.gd")
const Mix = preload("res://src/infusion.gd")
const Errands=preload("res://kingdom/errands.gd")
const Signals=preload("res://kingdom/signals.gd")
const BONUSES=["+5% к урону камня","+5% к скорости ходьбы","+1 к максимуму ОЗ","Наследие H7","Недоступно"]
const PLATES = ["Наручи жатвы","Поножи жатвы","Кираса жатвы","Венец из Садов","Сердечник жатвы"]
const CROWN = "R01-GARDENS-CROWN"
var path = "user://goldvale-1.save"
var data = {
	"version":2,"hero":"Rogue","area":1,"point":Vector2(-8,1),"hp":7.0,"home":1,
	"visited":{},"quest":{},"nodes":{},"dead":{},"clock":0.0,"bag":[0,0,0],"bars":0,
	"items":[],"worn":[],"coins":0,"store":0,"parts":0,"wear":0,"scrap":0,"lessons":0,
	"bombs":0,"engineering":0,"open_prison":false,"seed":0,"visits":0,"journal":[],"work":[0,0,0]
}

var recovered=false
var blocked=false

func read_save():
	for suffix in ["",".bak",".new"]:
		if not FileAccess.file_exists(path+suffix): continue
		var file=FileAccess.open(path+suffix,FileAccess.READ)
		if not file or file.get_length()<8: continue
		var state=file.get_var(false)
		file.close()
		if not state is Dictionary or not state.has("version"): continue
		if state.version>2:
			blocked=true
			return false
		if state.version not in [1,2]: continue
		var required=data.keys()
		if state.version==1:
			for key in ["bombs","engineering","open_prison"]: required.erase(key)
		if not state.has_all(required): continue
		if state.version==1:
			var dest=ProjectSettings.globalize_path(path)
			if not FileAccess.file_exists(dest+".v1") and DirAccess.copy_absolute(dest+suffix,dest+".v1")!=OK:
				blocked=true
			state.version=2
			state.bombs=0
			state.engineering=0
			state.open_prison=state.quest.get("prison",false) or not state.items.is_empty()
			if state.area==11 and not state.open_prison:
				state.area=3
				state.point=Vector2(19,-17)
			if state.quest.get("mill",false): state.quest.scythe=true
		data=state
		recovered=suffix!=""
		return true
	return false

func save():
	if blocked: return false
	var file=FileAccess.open(path+".new",FileAccess.WRITE)
	if not file: return false
	file.store_var(data)
	file.flush()
	if file.get_error()!=OK: return false
	file.close()
	var dest=ProjectSettings.globalize_path(path)
	if not recovered and FileAccess.file_exists(dest):
		if DirAccess.copy_absolute(dest,dest+".tmpbak")!=OK: return false
		if DirAccess.rename_absolute(dest+".tmpbak",dest+".bak")!=OK: return false
	if DirAccess.rename_absolute(dest+".new",dest)!=OK: return false
	recovered=false
	return true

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
	for i in PLATES.size():
		if data.parts & (1<<i):
			rows.append([i,PLATES[i]+"    "+BONUSES[i],bool(data.wear & (1<<i))])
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
	var rows=[]
	rows.append(["Дорога в Каменный Венец","Письмо у Вельта. Поставки с востока прекратились." if q.has("captain") else ("Доставь письмо Вельту в казарму на северо-востоке города." if q.has("letter") else "Поговори с наставником в Тихом Доле."),"Готово" if q.has("captain") else "Письмо"])
	if q.has("captain") or q.has("farm") or q.has("mill") or q.has("scythe"):
		var task="Фермер на западе полей знает, отчего встала мельница."
		if q.has("farm"): task="На юге полей дорога к мельнице. Останови косаря у привода."
		if q.has("scythe"): task="Почини привод у мельницы, чтобы город снова получал муку."
		if q.has("mill"): task="Вернись к фермеру на западе полей за кирасой из комплекта жатвы."
		if q.has("reward_mill"): task="Мельник вернулся. Кираса жатвы у тебя."
		rows.append(["Сломанная жатва",task,"Готово" if q.has("reward_mill") else "Мельница"])
	if q.has("captain") or q.has("mine") or q.has("smithy") or data.parts&3 or q.has("coil"):
		var task="Кряж • добудь медь и сними резонатор к югу от горняка. Кузница на западе города."
		if q.has("coil") or data.parts&1: task="Кузница • по слитку на поножи у ученика и наручи на верстаке. Слиток из двух руд."
		if data.parts&3==3: task="Поножи и наручи готовы. Надень наручи и проверь приём у учебного механизма."
		rows.append(["Медная жила",task,"Готово" if data.parts&3==3 else "Кузница"])
	if q.has("captain") or q.has("garden") or q.has("gardener"):
		var task="Найди садовника у рассады на юго-востоке города. Он знает служебный проход."
		if q.has("gardener"): task="Подними защёлку ворот на северо-востоке Золотых полей."
		if q.has("latch"): task="Защёлка открыта. На этом заканчивается путь к Садам в этой версии."
		rows.append(["Последний садовник",task,"Готово" if q.has("latch") else "Сады"])
	if q.get("boss",false): rows.append(["Дозорный рубеж","Победа над Жнецом сохранена. Дальнейший путь пока недоступен.","Готово"])
	return rows

func interact(key,area):
	var d=data
	var q=d.quest
	if key in Errands.FIND: return Errands.inspect_obj(q,key)
	match key:
		"mentor":
			q.letter=true
			return "Из города опять вернулась пустая телега. Отнеси письмо Вельту в казарму. Дорога на востоке." if not q.has("captain") else "Спасибо за весточку. Как запустите мельницу, я первый приеду за мукой." if not q.has("mill") else "В Дол привезли первую муку. Заходи вечером на хлеб!"
		"guard":
			return "Пост сдал. Проход свободен." if d.open_prison else "Двор закрыт по приказу капитана. На рынке сегодня людно, присматривай за кошелём."
		"miner":
			q.mine=true
			return "Иди на юг вдоль скалы. У списанного бура забери резонатор, дальше три медных жилы. Две руды на слиток."
		"farmer":
			q.farm=true
			if q.has("mill"):
				if q.has("reward_mill"): return "Слышишь? Жернова гудят. К утру смелем остатки зерна."
				q.reward_mill=true
				if d.parts&4: return "Свою кирасу ты уже добыл. Спасибо за мельницу!"
				d.parts |= 4
				return "Это кираса ремонтной службы. Бери!  •  Комплект жатвы  /  Кираса  +1 к максимуму ОЗ  •  N"
			if q.has("scythe"): return "Косарь затих. Подними рычаг у мельницы, и можно будет везти зерно."
			return "Косарь бросил жатву и гонит людей от мельницы на юге. Останови его и запусти привод. Дам кирасу из комплекта жатвы."
		"mill":
			q.drive=true
			if q.has("mill"): return "Колесо крутится. Внизу уже белеет мука."
			if not q.has("scythe"): return "Рычаг заклинило. Останови косаря перед мельницей. У него две косы — дождись второго взмаха."
			q.mill=true
			d.scrap+=1
			return "Передача зацепилась! Сохранена закалённая пластина. Скажи фермеру, что мельница работает."
		"miller": return "У косаря в шарнирах проросли корни. Из-за них он и дёргался. Одну косу я нашёл в жёлобе."
		"gardener":
			q.gardener=true
			if q.has("latch"): return "За воротами мы оставили всё. Даже журнал смены. Хорошо бы узнать, что стало с мастерской."
			return "Из глубины пошли толчки. Машины оглохли, Жнец ушёл на рубеж. Вот ключ от боковой защёлки. Ворота на северо-востоке полей."
		"garden":
			q.garden=true
			if not q.has("gardener"): return "На цепи клеймо садовника. Беженцы из Садов живут в юго-восточной части города."
			if q.has("latch"): return "Служебный проход открыт. Внутренние Сады пока недоступны."
			q.latch=true
			return "Цепь упала. Защёлка открыта навсегда. Здесь заканчивается путь к Садам в этой версии."
		"watch":
			q.watch=true
			return "Удар рассёк щит насквозь. Без защитной формы Жнец убивает с первого попадания."
		"scout":
			return "На рубеже тихо. Я доложу Вельту." if q.get("boss",false) else "Посты мигают в один такт. Это караул. Жнец не пускает никого в обе стороны. Слышишь сигнал — отступай."
		"coil":
			if q.has("coil") or d.parts&1: return "Списанный бур. Гнездо резонатора пусто."
			q.coil=true
			return "Ты снял исправный резонатор. На инженерном верстаке из него и слитка можно собрать наручи."
		"ratmir":
			q.smithy=true
			if q.has("drill_stopped") and not q.has("drill_done"): return Errands.talk(d,"drill")
			return "В комплекте жатвы пять частей. Ученик куёт поножи, наручи соберёшь на верстаке. За кирасой сходи к фермеру."
		"forge":
			q.smithy=true
			if d.bag[0]<2: return "Нужно две порции медной руды. Добывай на Медном кряже или купи у Марты."
			d.bag[0]-=2
			d.bars+=1
			d.work[1]+=1
			return "Слиток готов. Ученик куёт поножи, инженерный верстак нужен для наручей."
		"smith","bench":
			q.smithy=true
			var bit=1 if key=="bench" else 2
			var title="Комплект жатвы  /  "+PLATES[bit-1]
			if d.parts&bit: return title+" уже есть. "+("Проверь приём у учебного механизма." if bit==1 else "Для наручей нужен верстак и резонатор с кряжа.")
			if bit==1 and not q.has("coil"): return title+"  •  Нужны слиток и резонатор из списанного бура к югу от горняка."
			if d.bars<1: return title+"  •  Нужен один медный слиток. Плавка у горна."
			d.bars-=1
			d.parts |= bit
			if bit==1: d.engineering+=1
			else: d.work[2]+=1
			return title+"  •  "+BONUSES[bit-1]+"  •  N — надеть"
		"test": return Signals.receive("test",d.wear)
		"lea","cargo","family","trail","satchel","drill": return Errands.talk(d,key)
		"archive": return Errands.talk(d,"scribe")
		"captain":
			if not q.has("letter"): return "Жду вестей от наставника из Тихого Дола. Иди на запад по Старой дороге."
			if not q.has("captain"):
				q.captain=true
				d.coins+=2
				return "За письмо — две монеты. Люди бегут из Садов. Поговори с фермером, Ратмиром и садовником. Порядок выбирай сам."
			if q.has("mill"): return "Обоз муки уже здесь. На рубеже всё ещё тишина. Садовник у южных домов может знать больше."
			return "Дозорные пропали. Ратмир разбирается в машинах, а фермер у западного края полей видел их в тот день."
		"rest": return "Отдохни. Я постелила здесь всем, кто ушёл из Садов. Садовник теперь растит рассаду у южных домов. ОЗ восстановлены."
		"well": return "Здоровье восстановлено."
		"hint": return ["Кузница к западу от рынка.","Из лавки видно башню казармы.","В таверне ночуют семьями. Дома за полями стоят пустые.","В пекарне снова пахнет хлебом!" if q.has("mill") else "С тех пор как остановилась мельница, хлеб делим на всех."][randi()%4]
		"bombshop":
			if d.coins<1: return "Обычная бомба стоит медяк. Марта покупает камень."
			d.coins-=1
			d.bombs+=1
			return "В сумке бомб  •  %d. В бою нажми B рядом с врагом."%d.bombs
		"cache":
			var id="cache%d"%area
			if q.has(id): return "Тайник пуст."
			q[id]=true
			d.coins+=2
			return "На дне кошеля две медные монеты."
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
		"store":
			if d.store:
				d.bag[1]+=d.store
				d.store=0
				return "Камень возвращён."
			d.store=d.bag[1]
			d.bag[1]=0
			return "Камня на хранении %d. Обратись снова, чтобы забрать."%d.store
	return ""
