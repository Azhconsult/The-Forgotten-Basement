extends RefCounted

# Name, hint in the gallery, recovery, duration, effect colour.
const TRAITS := {
	"Rogue":["Веер клинков","Пять клинков по направлению взгляда",5.,0.,"ffca68"],
	"Undead":["Бестелесность","Две секунды без урона",9.,2.,"a9ecce"],
	"Elf":["Лунный круг","Четырнадцать клинков во все стороны",8.,0.,"a3cbff"],
	"Orc":["Ярость","Двойной урон клинков на три секунды",10.,3.,"ff7951"],
	"Goblin":["Дымовая шашка","Убирает вражеские снаряды и паутину",7.,0.,"a4dd71"],
	"Tauren":["Топот","Урон и отбрасывание наземных врагов рядом",7.,0.,"ffbf6b"],
	"Troll":["Регенерация","По сердцу сразу и через две секунды",12.,2.,"88eb93"],
	"Demon":["Адское пламя","Огненная волна обжигает всех врагов рядом",8.,0.,"ff6643"],
	"Stag":["Лесная тропа","Три секунды ускорения и защиты от паутины",8.,3.,"c1ee57"],
	"Shark":["Хищный укус","Укус вблизи возвращает одно сердце",7.,0.,"6ddff6"],
	"Aether":["Эфирный полёт","Постоянно парит над предметами и паутиной",0.,0.,"85ddff"]
}
# Shared cooldown prevents cycling through 22 forms to refill abilities.
var recovery := 0.
var total := 0.
var duration := 0.
var source := ""
var ripple := 0.
var center := Vector3.ZERO
var radius := 0.

func active(race: String) -> bool:
	return source==race and duration>0.

func switched(hero):
	if source!=hero.rig.race:
		duration = 0.

func tick(hero,dt: float):
	switched(hero)
	recovery = maxf(0.,recovery-dt)
	ripple = maxf(0.,ripple-dt)
	if duration>0.:
		duration = maxf(0.,duration-dt)
		if duration<.00001:
			duration = 0.
			if source=="Troll" and hero.hp>0:
				hero.hp = mini(hero.hp+1,hero.max_hp)

func use(fight) -> bool:
	var h = fight.hero
	var race: String = h.rig.race
	var info: Array = TRAITS[race]
	if recovery>.00001 or info[2]==0. or fight.outcome!="" or fight.remaining_delay>0 or h.hp<=0 or fight.room.backdrop.cleared:
		return false
	if race=="Troll" and h.hp==h.max_hp:
		return false
	source = race
	recovery = info[2]
	total = recovery
	duration = info[3]
	center = h.position
	ripple = .4
	radius = 1.18
	fight.started = true
	match race:
		"Rogue","Elf":
			var count := 5 if race=="Rogue" else 14
			for i in count:
				var yaw := (i-2)*.24 if count==5 else i*TAU/count
				fight.shoot(h,h.facing.rotated(Vector3.UP,yaw))
		"Goblin":
			fight.shots = fight.shots.filter(func(p):return p.kind=="Rogue")
			fight.patches.clear()
			h.slow = 0.
			radius = 5.
		"Tauren","Demon","Shark":
			radius = {"Tauren":3.35,"Demon":2.65,"Shark":2.25}[race]
			var healed := false
			for enemy in fight.foes.duplicate():
				if race=="Tauren" and enemy.kind=="BlueFly":
					continue
				var delta: Vector3 = enemy.position-center
				if delta.length()>radius:
					continue
				var force := 9. if race=="Tauren" else 2.2
				if fight.strike(enemy,3 if race=="Demon" else 2,delta.normalized()*force):
					if race=="Shark" and not healed:
						h.hp = mini(h.hp+1,h.max_hp)
						healed = true
		"Troll":
			h.hp = mini(h.hp+1,h.max_hp)
		"Stag":
			h.slow = 0.
	fight.burst(center,Color(info[4]),18)
	return true
