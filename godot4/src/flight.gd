extends RefCounted
# Ground-plane combat and walls are shared. Only scenery (layer 8) and
# floor effects are below the flight path.
const DURATION := 4.0
const RECOVERY := 10.0
const GROUND := 0
const WINGS := 1
const AETHER := 2
var mode := GROUND
var remaining := 0.0
var cooldown := 0.0
var height := 0.0
var airborne := false

static func ability(form: String) -> int:
	if form.begins_with("Aether"):
		return AETHER
	if form.begins_with("Demon"):
		return WINGS
	return GROUND

func select(room):
	var next := ability(room.hero.rig.kind)
	if next == mode:
		return
	if remaining>0.0:
		remaining = 0.0
		cooldown = RECOVERY
	mode = next
	if mode == AETHER:
		takeoff(room)
		height = 1.0
	elif airborne:
		land(room)
		height = 0.0
	display(room.hero)

func activate(room) -> bool:
	if mode!=WINGS or airborne or cooldown>0.0:
		return false
	remaining = DURATION
	takeoff(room)
	return true

func takeoff(room):
	airborne = true
	room.hero.collision_mask = 1
	room.hero.slow = 0.0

func land(room):
	var hero = room.hero
	var at: Vector3 = hero.position
	var dest := floor_point(room,at)
	# If the timer expired over scenery, preserve the current rendered
	# position for the first frame and glide the rig to its new footprint.
	hero.position = dest
	hero.rig.position += at-dest
	hero.collision_mask = 9
	airborne = false

static func clear_floor(room, p: Vector3) -> bool:
	if room.has_method("valid_floor"): return room.valid_floor(p)
	var edge: Vector2 = room.screen(p)
	var r: float = room.hero.radius-.001
	if edge.x<46+(0.5+r)*room.UNIT or edge.x>914-(0.5+r)*room.UNIT:
		return false
	if edge.y<101+(0.5+r)*room.UNIT*room.PITCH or edge.y>489-(0.5+r)*room.UNIT*room.PITCH:
		return false
	for prop in room.props:
		var delta: Vector3 = (p-prop[0]).abs()-prop[2]
		if maxf(delta.x,0)**2+maxf(delta.z,0)**2 < (r+.006)**2:
			return false
	return true

static func floor_point(room, p: Vector3) -> Vector3:
	if room.has_method("landing"): return room.landing(p)
	if clear_floor(room,p):
		return p
	# Project onto the nearest free side, checking adjacent props and walls.
	var best := INF
	var dest: Vector3 = room.world(Vector2(550,278))
	for prop in room.props:
		for axis in [0,2]:
			for side in [-1,1]:
				var q := p
				q[axis] = prop[0][axis]+side*(prop[2][axis]+room.hero.radius+.035)
				var d := p.distance_squared_to(q)
				if d<best and clear_floor(room,q):
					dest = q
					best = d
	return dest

func tick(room,dt: float):
	select(room)
	cooldown = maxf(0.0,cooldown-dt)
	if cooldown<.00001:
		cooldown = 0.0
	if remaining>0.0:
		remaining = maxf(0.0,remaining-dt)
		if remaining<=.00001:
			remaining = 0.0
			cooldown = RECOVERY
			land(room)
	height = move_toward(height,1.0 if airborne else 0.0,dt*4.4)
	var rig = room.hero.rig
	rig.position = Vector3(rig.position.x,0,rig.position.z).move_toward(Vector3.ZERO,dt*5.7)
	display(room.hero)

func display(hero):
	var rig = hero.rig
	rig.lift = smoothstep(0.0,1.0,height)
	rig.position.y = rig.lift*(1.09+.085*sin(hero.age*9.5)) if mode==WINGS else rig.lift*.94
