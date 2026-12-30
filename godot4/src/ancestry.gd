extends RefCounted

# Name, hint in the gallery, recovery, duration, effect colour.
const Flight = preload("res://src/flight.gd")
const TRAITS := {
	"Rogue":["Приманка","Манекен отвлекает ближайших врагов на четыре секунды",11.,4.,"ffca68"],
	"Undead":["Костяной щит","Две секунды без урона",11.,2.,"a9ecce"],
	"Elf":["Лунный круг","Четырнадцать клинков во все стороны",10.,0.,"a3cbff"],
	"Orc":["Ярость","Двойной урон камней на три секунды",12.,3.,"ff7951"],
	"Goblin":["Дымовая шашка","Убирает вражеские снаряды и паутину",9.,0.,"a4dd71"],
	"Tauren":["Топот","Урон и отбрасывание наземных врагов рядом",9.,0.,"ffbf6b"],
	"Troll":["Регенерация","По сердцу сразу и через две секунды",15.,2.,"88eb93"],
	"Demon":["Взмах крыльев","Полёт четыре секунды, затем десять секунд восстановления",Flight.RECOVERY,Flight.DURATION,"db93ff"],
	"Stag":["Лесная тропа","Три секунды ускорения и защиты от паутины",10.,3.,"c1ee57"],
	"Shark":["Хищный укус","Круговой укус в радиусе 2,6 м возвращает одно сердце при попадании",9.,0.,"6ddff6"],
	"Aether":["Эфирный полёт","Постоянно парит над предметами и паутиной",0.,0.,"85ddff"]
}
# Shared cooldown prevents cycling through 22 forms to refill abilities.
var recovery := 0.
var total := 0.
var duration := 0.
var source := ""
const WIND := {"Rogue":.23,"Undead":.13,"Elf":.24,"Orc":.16,"Goblin":.28,"Tauren":.29,"Troll":0.,"Demon":.14,"Stag":.12,"Shark":.16}
const SHOCK := 4.75
const BITE_RADIUS := 2.6
const BITE := .52
var center := Vector3.ZERO
var elapsed := 100.
var pending := false
var hit := {}
var healed := false
var flinch := 0.
var bearing := 0.
var decoy_hp := 0
var decoy_lock := 0.

func active(race: String) -> bool:
	return source==race and duration>0.

func cancel():
	duration = 0.
	pending = false
	source = ""
	elapsed = 100.
	decoy_hp = 0
	hit.clear()

func switched(hero):
	if source!=hero.rig.race or hero.hp<=0:
		cancel()

func tick(hero,dt: float):
	switched(hero)
	recovery = maxf(0.,recovery-dt)
	flinch = maxf(0.,flinch-dt)
	decoy_lock = maxf(0.,decoy_lock-dt)
	if source=="":
		hero.rig.action = 100.
		return
	var before := elapsed
	elapsed += dt
	var wind: float = WIND[source]
	var fight = hero.get_parent().fight
	if pending and elapsed+.000001>=wind:
		pending = false
		contact(fight)
		if source=="Demon":
			recovery = Flight.DURATION+Flight.RECOVERY
			total = recovery
	# Duration starts on contact. Flight counts its own landing tick.
	elif duration>0.:
		duration = maxf(0.,duration-dt)
		if duration<.00001:
			duration = 0.
			if source=="Troll":
				hero.hp = mini(hero.hp+1,hero.max_hp)
				fight.burst(hero.position,Color("98ff55"),12)
			decoy_hp = 0
	if source=="Shark" and elapsed>=wind and before<wind+BITE:
		bite(fight,maxf(0.,before-wind),minf(BITE,elapsed-wind))
	hero.rig.action = elapsed
	hero.rig.bearing = bearing
	hero.rig.flinch = flinch

func use(fight) -> bool:
	var h = fight.hero
	var race: String = h.rig.race
	var info: Array = TRAITS[race]
	if recovery>.00001 or info[2]==0. or fight.outcome!="" or fight.remaining_delay>0 or h.hp<=0 or fight.room.backdrop.cleared:
		return false
	if race=="Troll" and h.hp==h.max_hp:
		return false
	if race=="Demon" and (fight.flight.cooldown>0 or fight.flight.airborne):
		return false
	source = race
	recovery = info[2]
	total = recovery
	duration = 0.
	flinch = 0.
	elapsed = 0.
	bearing = h.rig.rotation.y
	healed = false
	hit.clear()
	pending = true
	fight.started = true
	tick(h,0.)
	return true

func contact(fight):
	var h = fight.hero
	duration = TRAITS[source][3]
	center = h.position
	match source:
		"Rogue":
			for offset in [0.,PI/2.,-PI/2.,PI]:
				var p: Vector3 = center+h.facing.rotated(Vector3.UP,offset)*1.25
				if fight.flight.clear_floor(fight.room,p):
					center = p
					break
			decoy_hp = 4
			decoy_lock = 0.
		"Demon":
			fight.flight.activate(fight.room)
		"Elf":
			for i in 14:
				fight.shoot(h,h.facing.rotated(Vector3.UP,i*TAU/14),true)
		"Goblin":
			fight.shots = fight.shots.filter(func(p):return p.kind=="Rogue")
			fight.patches.clear()
			h.slow = 0.
		"Tauren":
			for enemy in fight.foes.duplicate():
				var delta: Vector3 = enemy.position-center
				if enemy.kind=="BlueFly" or delta.length()>SHOCK:
					continue
				var push := delta.normalized()*9.
				if delta.length()<=3.35:
					fight.strike(enemy,2,push)
				else:
					enemy.recoil = push
		"Troll":
			h.hp = mini(h.hp+1,h.max_hp)
		"Stag":
			h.slow = 0.
	fight.burst(center,Color(TRAITS[source][4]),12)

func bite(fight,a: float,b: float):
	var h = fight.hero
	for enemy in fight.foes.duplicate():
		var id: int = enemy.get_instance_id()
		var delta: Vector3 = enemy.position-h.position
		var yaw := fposmod(atan2(delta.x,delta.z)-bearing,TAU)
		if delta.length()>BITE_RADIUS or hit.has(id) or yaw<a*TAU/BITE-.01 or yaw>b*TAU/BITE+.01:
			continue
		if fight.strike(enemy,2,delta.normalized()*2.2):
			hit[id] = true
			if not healed:
				h.hp = mini(h.hp+1,h.max_hp)
				healed = true

func diverted(foe) -> bool:
	return decoy_hp>0 and foe.kind in ["Grub","Weaver","BlueFly"] and foe.position.distance_to(center)<=5.

func absorb(fight):
	if decoy_lock>0 or decoy_hp<=0:
		return
	decoy_lock = .32
	decoy_hp -= 1
	fight.burst(center,Color("ffcd77"),5)
	if decoy_hp==0:
		duration = 0.
		elapsed = 4.24
