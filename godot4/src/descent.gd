extends RefCounted
# Run-local item IDs and encounters. No writes to global loot or saved characters.
const Gear = preload("res://src/relics.gd")
const Mix = preload("res://src/infusion.gd")
const FLOORS := ["Медные штольни","Грибные галереи","Затопленные своды"]
const ROOMS := ["Вход в выработку","Склад руды","Медный дозор","Споровая тропа","Питомник","Маточное гнездо","Старая переправа","Колодец эха","Последний караул"]
const GUARDS := ["Ткач штольни","Вожак роя","Ткач глубин"]
const COLOURS := [Color("fff0db"),Color("d0f4d5"),Color("bfdbff")]
# W = web caster, F = ranged flyer, G = charging larva. First slot guards the stairs.
const PACKS := ["GGFG","FGWGG","WGGF","GFGGWG","WGGFFGG","FFGGGW","FWGGFW","GGWFFGW","WFGGFWG"]
const PLACES := [Vector2(480,186),Vector2(170,200),Vector2(789,190),Vector2(145,333),Vector2(806,332),Vector2(330,181),Vector2(632,180),Vector2(480,267)]
const LAYOUTS := [
	[[235,273,0],[721,273,1],[331,344,2]],
	[[294,270,3],[655,269,1],[773,258,2],[199,394,0]],
	[[319,286,1],[641,286,1],[225,224,2],[735,224,2]],
	[[225,288,2],[336,354,0],[620,231,3],[695,323,2]],
	[[267,218,2],[685,218,2],[374,291,0],[575,291,0],[227,391,3]],
	[[255,315,1],[700,315,1],[357,233,2],[603,233,2]],
	[[330,256,2],[337,354,1],[630,256,2],[637,354,1],[202,399,0]],
	[[225,290,0],[375,261,3],[595,338,2],[727,246,0],[747,392,3]],
	[[266,252,2],[694,252,2],[310,357,0],[650,357,0]]]
const SIZES := [61,93,63,74]
const TYPES := ["stone","urn","crystals","jar"]
const BRACERS := "IT-016"
const GUARD_SET := ["IT-011","IT-012","IT-016"]
const PRIZES := 8
var seed_value := 0
var rng := RandomNumberGenerator.new()
var index := 0
var owned := []
var choices := []
var selected := 0
var room_count := 0
var kills := 0
var seconds := 0.
var paid := false
var flipped := false
var last_reward := ""
var ready := 0.
var guard
var ward_time := 0.
var volley := 0
var screen_time := 0.
var hard := false

func depth() -> int:
	return index/3

func begin(scene,number: int):
	seed_value = number
	rng.seed = number
	scene.sets.enabled = true
	load_room(scene)

func load_room(scene):
	var f = scene.fight
	for enemy in f.foes:
		enemy.free()
	f.foes.clear()
	f.shots.clear()
	f.patches.clear()
	f.sparks.clear()
	f.routes.clear()
	f.mix.events.clear()
	f.mix.last = -1
	f.power.cancel()
	f.started = false
	f.wave_kills = 0
	f.outcome = ""
	f.mode = 1
	f.wave = 0
	f.remaining_delay = 0.
	var h = scene.hero
	h.route.clear()
	h.repath = 0.
	h.velocity = Vector3.ZERO
	h.position = scene.world(Vector2(480,396))
	h.recoil = Vector3.ZERO
	h.facing = Vector3.FORWARD
	h.dash = 0.
	h.slow = 0.
	h.cooldown = 0.
	h.invulnerable = .6
	h.rig.position = Vector3.ZERO
	if f.flight.mode==f.flight.WINGS and f.flight.airborne:
		f.flight.remaining = 0.
		f.flight.cooldown = f.flight.RECOVERY
		f.flight.land(scene)
		f.flight.height = 0.
	f.flight.display(h)
	scene.dash_requested = false
	scene.paused = false
	scene.backdrop.cleared = false
	scene.backdrop.modulate = COLOURS[depth()]
	scene.backdrop.queue_redraw()
	scene.clear_props()
	flipped = bool(rng.randi()%2)
	for p in LAYOUTS[index]:
		scene.add_prop(TYPES[p[2]],960-p[0] if flipped else p[0],p[1],SIZES[p[2]])
	paid = false
	guard = null
	ward_time = 0.
	volley = 0
	ready = 3.
	f.launch()
	room_count = f.foes.size()
	if index%3==2:
		guard = f.foes[0]
		guard.paper.scale *= 1.26
		guard.rig.scale *= 1.26
		guard.rig.size_ratio *= 1.26

func lineup() -> Array:
	var result := []
	var pack: String = PACKS[index]
	for i in pack.length():
		var group := "WFG".find(pack[i])
		var pos: Vector2 = PLACES[i]
		if flipped:
			pos.x = 960-pos.x
		var hp: int = [7,4,4][group]+depth()*2
		var radius: float = [.51,.35,.45][group]
		if index%3==2 and i==0:
			hp = [19,27,38][depth()]
			radius *= 1.22
		var pace: float = [2.4,4.1,3.1][group]+depth()*.15
		result.append([["Weaver","BlueFly","Grub"][group],pos,hp,pace,radius])
	return result

func alive() -> bool:
	return is_instance_valid(guard) and guard.hp>0

func before(f,dt: float):
	screen_time += dt
	ready = maxf(0.,ready-dt)
	if not f.started or f.room.backdrop.cleared or f.outcome!="":
		return
	seconds += dt
	if not alive():
		return
	ward_time += dt
	if ward_time<3.5:
		return
	ward_time = 0.
	volley += 1
	var rays := 5+depth()*2
	var saved: float = guard.cooldown
	for i in rays:
		var dir := Vector3.RIGHT.rotated(Vector3.UP,TAU*(i+.5*(volley%2))/rays)
		f.shoot(guard,dir)
		var shot = f.shots.back()
		# Web shooters' radial bolts are short-lived, with no additional floor traps.
		shot.kind = "Pulse"
		shot.vel = dir*(4.3+.4*depth())
		shot.life = 1.7
	guard.cooldown = maxf(saved,.5)
	f.burst(guard.position,Color("ffd870"),10)

func offer():
	var bag := []
	for id in Gear.IDS+Mix.ITEMS+[BRACERS]:
		if id not in owned:
			bag.append(id)
	choices.clear()
	# Give the player a route to one complete set, without requiring that route.
	if index in [0,3,6]:
		var id: String = GUARD_SET[depth()]
		if id not in owned:
			choices.append(id)
			bag.erase(id)
	var elements := bag.filter(func(id):return id in Mix.ITEMS)
	if not elements.is_empty():
		var element = elements[rng.randi_range(0,elements.size()-1)]
		choices.append(element)
		bag.erase(element)
	while choices.size()<3:
		choices.append(bag.pop_at(rng.randi_range(0,bag.size()-1)))
	selected = 0

func choose(scene,n: int):
	if n<0 or n>=choices.size() or choices[n] in owned:
		return
	var id: String = choices[n]
	owned.append(id)
	scene.fight.gear.equip(id,scene.hero)
	scene.fight.mix.equip(id)
	if id==BRACERS:
		scene.fight.gear.damage += .05
	elif BRACERS in owned and id in Gear.IDS:
		scene.fight.gear.damage += .05
	var prior: int = scene.sets.active
	scene.sets.receive(id,"equip")
	if scene.sets.active!=prior:
		scene.hero.rig.dress(scene.sets.active)
	choices.clear()
	last_reward = id
	scene.dash_requested = false

func after(scene):
	var f = scene.fight
	kills = f.kills
	if f.outcome=="lost":
		return
	if scene.backdrop.cleared and not paid:
		paid = true
		if index<PRIZES:
			offer()
			f.outcome = ""
			return
	if f.outcome=="won" and index<PRIZES:
		index += 1
		var heal := (2 if hard else 4) if index%3==0 else (0 if hard else 1)
		scene.hero.hp = minf(scene.hero.max_hp,scene.hero.hp+heal)
		load_room(scene)

func input(scene,key) -> bool:
	if not choices.is_empty():
		match key:
			KEY_1,KEY_2,KEY_3:
				choose(scene,key-KEY_1)
			KEY_LEFT,KEY_RIGHT:
				selected = posmod(selected+(1 if key==KEY_RIGHT else -1),3)
			KEY_ENTER,KEY_SPACE:
				choose(scene,selected)
		return true
	if scene.paused or scene.fight.outcome!="":
		match key:
			KEY_R:
				scene.start_descent(seed_value,hard)
			KEY_F5:
				scene.start_descent(-1,hard)
			KEY_F8:
				scene.end_descent()
			KEY_ESCAPE,KEY_P,KEY_N,KEY_B:
				if scene.fight.outcome=="":
					scene.paused = false
		return true
	if key in [KEY_N,KEY_B]:
		scene.paused = true
		return true
	return key not in [KEY_Q,KEY_SHIFT,KEY_SPACE,KEY_ESCAPE,KEY_P,KEY_Z,KEY_F3,KEY_F6,KEY_F10,KEY_F11]
