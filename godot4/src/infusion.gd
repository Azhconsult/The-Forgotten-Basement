extends RefCounted
# Bit order is also the atlas column order. The stone stores the mask by value.
const FIRE := 1
const ICE := 2
const BOMB := 4
const VENOM := 8
const HEX := 16
const ALL := 31
const ITEMS := ["IT-002","IT-001","LAB-POWDER","IT-035","IT-062"]
const NAMES := ["Посох тлеющего янтаря","Лук ледяной лозы","Пороховая бомба","Клык болотной гидры","Печать сумеречной тени"]
const SHORT := ["Огонь","Лёд","Взрыв","Яд","Проклятие"]
const TINT := [Color("ff9150"),Color("73eaff"),Color("ffd458"),Color("aff75b"),Color("ec96ff")]
const HELP := ["Горение на 3 с. Каждую секунду цель теряет 0,10 здоровья.",
	"Замедляет движение на 20% на 2 с. Враг продолжает атаковать.",
	"Раз в 1,25 с наносит 0,30 урона цели и до трёх соседей в радиусе 2,6 м.",
	"Шанс 20%. Доза наносит 0,08 сразу и по 0,03 ещё 4 с. До трёх доз.",
	"На 4 с усиливает следующие прямые попадания камнями на 8%."]
# Stable priority, independent of pickup order. Last two pairs coexist.
const PAIRS := [FIRE|ICE,FIRE|VENOM,ICE|VENOM,FIRE|HEX,BOMB|FIRE,BOMB|ICE,BOMB|VENOM,BOMB|HEX,ICE|HEX,VENOM|HEX]
const TITLE := ["Термический раскол","Тлеющие споры","Оцепенение","Пепельная метка",
	"Огненная волна","Ледяная волна","Ядовитое облако","Тёмная волна","Холод и метка","Яд и метка"]
const RESULT := ["+0,35 урона. Лёд тает, горение остаётся.",
	"До двух соседей теряют по 0,25 здоровья. Уходит доза яда.",
	"Враг замирает на 1 с. Уходят лёд и доза яда.",
	"+0,30 урона. Проклятие снято, горение остаётся.",
	"Взрыв поджигает соседей на 3 с.",
	"Взрыв замедляет соседей на 20% на 2 с.",
	"Взрыв переносит по одной дозе яда на соседей.",
	"Взрыв проклинает соседей на 4 с.",
	"Два эффекта. Медленная цель уязвима для камней.",
	"Два эффекта. Метка усиливает камни, яд действует отдельно."]
const LOCK := [2.,3.,4.,3.,2.,2.,2.,2.]
const RADIUS := 2.6
const EPS := .000001

# One timeline per living target. Absolute tick deadlines survive refreshes.
class Marks:
	var expiry := [0.,0.,0.,0.,0.]
	var ready := [0.,0.,0.,0.,0.]
	var lock := [0.,0.,0.,0.,0.,0.,0.,0.]
	var next_rx := 0.
	var burn_tick := 0.
	var doses := []
	var root := 0.
	func mask(at: float) -> int:
		var bits := 0
		for i in [0,1,4]:
			if expiry[i]>at+EPS:
				bits |= 1<<i
		if not doses.is_empty():
			bits |= VENOM
		return bits
	func add(i: int,at: float) -> bool:
		if at+EPS<ready[i]:
			return false
		ready[i] = at+[.5,.5,1.25,1.,.5][i]
		if i==0 and expiry[0]<=at+EPS:
			burn_tick = at+1.
		if i==3:
			if doses.size()==3:
				doses.pop_front()
			doses.append({"end":at+4.,"tick":at+1.})
		expiry[i] = at+[3.,2.,0.,4.,4.][i]
		return true

var selected := 0
var clock := 0.
var events := []
var last := -1
var notice_until := 0.
var triggers := 0
var extra_damage := 0.
var dice := RandomNumberGenerator.new()
func _init():
	dice.seed = 417
func equip(id: String):
	var col := ITEMS.find(id)
	if col>=0:
		selected |= 1<<col

func movement(foe) -> float:
	if foe.marks==null:
		return 1.
	if foe.marks.root>clock+EPS:
		return 0.
	return .8 if foe.marks.expiry[1]>clock+EPS else 1.

func nearby(f,target) -> Array:
	var group := []
	for other in f.foes:
		if other!=target and other.hp>0 and target.position.distance_squared_to(other.position)<=RADIUS*RADIUS+EPS:
			group.append(other)
	group.sort_custom(func(a,b):
		var d: float = target.position.distance_squared_to(a.position)
		var e: float = target.position.distance_squared_to(b.position)
		return a.serial<b.serial if d==e else d<e)
	return group.slice(0,3)

func pulse(target,element: int,rx: int = -1,amount := 0.):
	if events.size()>=48:
		events.pop_front()
	events.append({"born":clock,"point":target.position,"fly":target.kind=="BlueFly","element":element,"rx":rx,"amount":amount})

func secondary(f,foe,amount: float,col: int):
	if foe.hp<=0:
		return
	extra_damage += minf(foe.hp,amount)
	pulse(foe,col,-1,amount)
	f.secondary(foe,amount)

func apply_hit(f,foe,shot) -> bool:
	var bits: int = shot.mods
	var force: Vector3 = shot.vel.normalized()*2.2
	var damage: float = shot.damage
	if not shot.has("shard") and foe.marks!=null and foe.marks.expiry[4]>clock+EPS:
		damage *= 1.08
	if not f.strike(foe,damage,force):
		return false
	if not bits:
		return true
	if foe.marks==null:
		foe.marks = Marks.new()
	var m: Marks = foe.marks
	var fresh := 0
	for i in 5:
		if not (bits & (1<<i)) or (foe.hp<=0 and i!=2) or m.ready[i]>clock+EPS:
			continue
		if i==3 and not f.practice and dice.randf()>=.20:
			continue
		if m.add(i,clock):
			fresh |= 1<<i
			if i!=2:
				pulse(foe,i)
	if shot.has("shard"):
		return true
	if fresh & VENOM:
		secondary(f,foe,.08,3)
	var blast := bool(fresh & BOMB)
	var group := nearby(f,foe) if blast or (fresh and not m.doses.is_empty()) else []
	if blast:
		pulse(foe,2)
		secondary(f,foe,.30,2)
		for other in group:
			secondary(f,other,.30,2)
		group = group.filter(func(enemy):return enemy.hp>0)
	if foe.hp<=0 or not fresh or clock+EPS<m.next_rx:
		return true
	var active := m.mask(clock) | (BOMB if blast else 0)
	for k in LOCK.size():
		var pair: int = PAIRS[k]
		if (active & pair) != pair or not (fresh & pair) or m.lock[k]>clock+EPS:
			continue
		if (k==1 or k>=4) and group.is_empty():
			continue
		m.lock[k] = clock+LOCK[k]
		m.next_rx = clock+2.
		triggers += 1
		last = k
		notice_until = clock+1.7
		pulse(foe,-1,k)
		match k:
			0:
				m.expiry[1] = 0.
				secondary(f,foe,.35,1)
			1:
				m.doses.pop_front()
				for other in group.slice(0,2):
					secondary(f,other,.25,3)
			2:
				m.doses.pop_front()
				m.expiry[1] = 0.
				m.root = clock+1.
			3:
				m.expiry[4] = 0.
				secondary(f,foe,.30,4)
			_:
				var col: int = [0,1,3,4][k-4]
				for other in group:
					if other.marks==null:
						other.marks = Marks.new()
					if other.marks.add(col,clock):
						pulse(other,col)
						if col==3:
							secondary(f,other,.08,3)
		return true
	return true

func tick(f,dt: float):
	clock += dt
	while not events.is_empty() and clock-events[0].born>=.65:
		events.pop_front()
	for foe in f.foes.duplicate():
		var m: Marks = foe.marks
		if m==null or foe.hp<=0:
			continue
		while m.burn_tick>0 and m.burn_tick<=minf(clock,m.expiry[0])+EPS and foe.hp>0:
			m.burn_tick += 1.
			secondary(f,foe,.10,0)
		for dose in m.doses.duplicate():
			while dose.tick<=minf(clock,dose.end)+EPS and foe.hp>0:
				dose.tick += 1.
				secondary(f,foe,.03,3)
			if dose.end<=clock+EPS:
				m.doses.erase(dose)
