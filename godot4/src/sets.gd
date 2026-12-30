extends RefCounted
# Visual sandbox. Explicit members from R-008, never writes to the drop tables.
const NAMES := ["Базовый облик", "Страж рубежей", "Пепельный властелин", "Инеевый странник", "Грозокрылый", "Хранитель праха", "Светоносец", "Корневой хранитель", "Странник изнанки", "Зверовод"]
const MEMBERS := [[], ["IT-011", "IT-012", "IT-013", "IT-016", "IT-017"], ["IT-002", "IT-020", "IT-039", "IT-055"], ["IT-001", "IT-028", "IT-063", "IT-064"], ["IT-005", "IT-037", "IT-046", "IT-049", "IT-060"], ["IT-018", "IT-038", "IT-042", "IT-050", "IT-062"], ["IT-010", "IT-030", "IT-044", "IT-058", "IT-061"], ["IT-006", "IT-034", "IT-035", "IT-051", "IT-054"], ["IT-026", "IT-027", "IT-029", "IT-057", "IT-066"], ["IT-041", "IT-043", "IT-047", "IT-048", "IT-065"]]
var acquired := {}
var active := 0
var cursor := 1
var enabled := false
# Independent of the three-piece appearance. Extraction counts towards
# resonance but only equipping an item changes the trail of future throws.
var last_equipped := ""
var stone_theme := 0

func count(index: int) -> int:
	var n := 0
	for id in MEMBERS[index]:
		if acquired.has(id):
			n += 1
	return n

func receive(id: String,transaction: String) -> bool:
	if not enabled or transaction not in ["equip","extract"] or acquired.has(id):
		return false
	for i in range(1,10):
		if id in MEMBERS[i]:
			acquired[id] = true
			if transaction=="equip":
				last_equipped = id
				stone_theme = i
			if count(i)==3 and active==0:
				active = i
			return true
	return false

func grant():
	for id in MEMBERS[cursor]:
		if receive(id,"equip"):
			return

func select(index: int,safe: bool) -> bool:
	if not enabled or not safe or index==active or index<1 or index>9 or count(index)<3:
		return false
	active = index
	return true

func snapshot() -> Dictionary:
	return {"ids":acquired.keys(),"active":active,"equipped":last_equipped}

func restore(data: Dictionary):
	if not enabled:
		return
	acquired.clear()
	active = 0
	stone_theme = 0
	last_equipped = ""
	for id in data.get("ids",[]):
		if id is String:
			receive(id,"equip" if id==data.get("equipped","") else "extract")
	select(int(data.get("active",0)),true)
