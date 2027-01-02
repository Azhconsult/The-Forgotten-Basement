extends RefCounted
const Body = preload("res://src/body.gd")
const Routes = preload("res://src/routes.gd")
var routes := {}
var power := preload("res://src/ancestry.gd").new()
var flight := preload("res://src/flight.gd").new()
var room
var mix := preload("res://src/infusion.gd").new()
var gear := preload("res://src/relics.gd").new()
var practice := false
var veteran := false
var hero: Body
var foes: Array[Body] = []
var shots := []
var patches := []
var sparks := []
var spare=[]
var grid=preload("res://render/neighbors.gd").new()
var ray=PhysicsRayQueryParameters3D.new()
func step_sparks(dt,gravity):
	var n=0
	for s in sparks:
		s.ttl-=dt
		if s.ttl<=0:
			if spare.size()<1024: spare.append(s)
			continue
		s.pos+=s.vel*dt
		s.vel.y+=gravity*dt
		sparks[n]=s
		n+=1
	sparks.resize(n)

var dash_dir := Vector3.ZERO
var started := false
var outcome := ""
var time := 0.0
var kills := 0
var rng := RandomNumberGenerator.new()

const Waves = preload("res://src/waves.gd")
var mode := 0 # 0 plays the sequence, 1..3 isolate one encounter
var wave := 0
var remaining_delay := 0.0
var wave_kills := 0

func setup(scene, selected: int=0, range_mode := false,hard := false):
	veteran = hard and not range_mode
	practice = range_mode
	room = scene
	hero = scene.hero
	gear.base_health = hero.max_hp
	flight.select(room)
	rng.seed = 29
	mode = selected
	wave = maxi(0,selected-1)
	launch()

func launch():
	wave_kills = 0
	var lineup: Array = room.descent.lineup() if room.descent else Waves.lineup(wave,room)
	if practice:
		lineup = [["Weaver",Vector2(411,278),30,0.,.51],["BlueFly",Vector2(364,232),30,0.,.35],["Grub",Vector2(364,324),30,0.,.47]]
	for spec in lineup:
		foes.append(room.spawn(spec[0],spec[1],spec[2],spec[3],spec[4]))
	for index in foes.size():
		var foe := foes[index]
		foe.serial = index
		if veteran:
			# Fractional thresholds let one timed tick save a throw.
			foe.hp = {2:5.05,4:10.1,7:18.2}[foe.max_hp]
			foe.life_cap = foe.hp
		if foe.kind!="BlueFly" and not routes.has(foe.radius):
			var graph := Routes.new()
			graph.setup(room.props,foe.radius)
			routes[foe.radius] = graph
		foe.age = index * 1.74
		foe.cooldown = .66 + index*(.215 if wave==2 else .37)
		foe.facing = foe.position.direction_to(hero.position)
		foe.rig.rotation.y = atan2(foe.facing.x,foe.facing.z)

func shoot(owner: Body, dir: Vector3, moon := false):
	var kind := owner.kind
	var speed := 15.5 if kind == "Rogue" else (6.25 if kind=="Weaver" else 7.15)
	shots.append({"pos":owner.position,"vel":dir*speed,"kind":kind,"damage":2 if kind=="Rogue" and power.active("Orc") else 1,"life":2.5,"air":kind=="Rogue" and flight.airborne})
	if kind=="Rogue":
		if moon:
			shots.back().moon = true
		else:
			shots.back().stone = room.sets.stone_theme
			shots.back().mods = mix.selected
			gear.stamp(shots.back(),dir)
			owner.rig.throw_time = 0.
			owner.rig.throw_side *= -1
	if kind=="Rogue" and not moon and gear.rate>1.:
		# Carry only the overshoot of this step during sustained fire.
		owner.cooldown = gear.PERIOD/gear.rate+(owner.cooldown if owner.cooldown>=-1./Engine.physics_ticks_per_second else 0.)
	else:
		owner.cooldown = 0.21 if kind == "Rogue" else (2.38 if kind=="Weaver" else 1.87)

func control(dt: float, move: Vector3, aim: Vector3, dash: bool):
	flight.tick(room,dt)
	power.tick(hero,dt)
	if not move.is_zero_approx() or not aim.is_zero_approx() or dash:
		started = true
	if dash and hero.dash_cd <= 0:
		dash_dir = hero.facing if move.is_zero_approx() else move
		hero.dash = 0.16
		hero.dash_cd = 1.15
		hero.invulnerable = maxf(hero.invulnerable,0.26)
		hero.slow = 0
		hero.recoil = Vector3.ZERO
	if hero.dash > 0:
		hero.walk(dt,dash_dir*16,dash_dir)
		burst(hero.position,Color("65d9ea"),1)
	else:
		hero.walk(dt,move*hero.speed*gear.stride*(1.46 if power.active("Stag") else 1.),move if aim.is_zero_approx() else aim)
		if not aim.is_zero_approx() and hero.cooldown <= .000001:
			shoot(hero,aim.normalized())
		hero.rig.rotation.x = maxf(0,hero.cooldown-0.09)*1.45

func burst(at: Vector3, color: Color, count: int):
	for i in count:
		var v := Vector2.RIGHT.rotated(rng.randf()*TAU)*rng.randf_range(24,105)
		var particle={} if spare.is_empty() else spare.pop_back()
		particle.pos=room.screen(at)+Vector2(0,-12)
		particle.vel=v
		particle.color=color
		particle.ttl=rng.randf_range(.13,.38)
		sparks.append(particle)

func enemy_step(foe: Body,dt: float):
	var diverted := power.diverted(foe)
	var target := power.center if diverted else hero.position
	var pursuit := Vector3.ZERO if diverted else hero.velocity
	var delta := target-foe.position
	var dist := delta.length()
	var dir := delta.normalized()
	var side := Vector3(-dir.z,0,dir.x)
	var move := dir
	match foe.kind:
		"BlueFly":
			# Commit to a brief pass after firing, then bank around the player.
			var sweep := sin(foe.age*2.55)
			var dive := foe.cooldown>1.46 and dist<5.4
			move = dir*(1.0 if dive else clampf((dist-3.05)*.89,-.64,1.0))
			move += side*sweep*(.29 if dive else .91)
			for other in grid.query(foe,foes):
				if other!=foe:
					var apart: Vector3 = foe.position-other.position
					move += apart.normalized()*maxf(0,1.48-apart.length())*1.95
			if foe.cooldown <= 0:
				shoot(foe,(delta+pursuit.limit_length(5.6)*minf(.20,dist*.046)).normalized())
		"Weaver":
			var lane: Vector3 = routes[foe.radius].steer(foe,target,dt)
			move = lane if not foe.route.is_empty() else dir*(1.0 if dist>3.65 else -.12)+side*sin(foe.age*2.2)*.72
			if foe.cooldown <= 0:
				shoot(foe,dir)
		"Grub":
			var lead := pursuit.limit_length(5.6)*minf(.26,dist*.065)
			var lane: Vector3 = routes[foe.radius].steer(foe,target+lead,dt)
			var pace := (.87+.13*sin(foe.age*9))*(1.46 if sin(foe.age*3.1)>.6 and dist<5.2 else 1.)
			move = lane*pace*clampf((dist-.56)/.52,0.,1.)
	if foe.kind != "BlueFly":
		var crowd := Vector3.ZERO
		for other in grid.query(foe,foes):
			if other != foe and other.kind != "BlueFly":
				var repel: Vector3 = foe.position-other.position
				crowd += repel.normalized()*maxf(0,1.14-repel.length())*1.6
		# Separation cannot reverse a pursuing animal or pin it to a corner.
		move += crowd.limit_length(.24 if not foe.route.is_empty() else .72)
		if foe.kind=="Grub" and dist<.68:
			move -= dir*maxf(0,move.dot(dir)+(.68-dist)*3.0)
		foe.steering = foe.steering.lerp(move,1.-exp(-14.*dt))
		move = foe.steering if foe.steering.length_squared()>.0016 else Vector3.ZERO
	foe.walk(dt,mix.movement(foe)*move.limit_length(1.38 if foe.kind=="Grub" else 1.0)*foe.speed,move if foe.kind=="Grub" else dir)
	if diverted and dist < .45+foe.radius:
		power.absorb(self)
	if hero.position.distance_to(foe.position)<hero.radius+foe.radius+.08 and strike(hero,1,foe.position.direction_to(hero.position)*4.):
		burst(hero.position,Color("ff6c48"),9)

func web(pos: Vector3):
	patches.append({"pos":pos,"life":4.3})

func strike(target: Body, damage: float, impulse: Vector3) -> bool:
	if target==hero and power.active("Undead"):
		power.flinch = .18
		return false
	if not target.hit(damage,impulse):
		return false
	burst(target.position,Color("ffe99a") if target!=hero else Color("ff7949"),7)
	if target!=hero and target.hp==0:
		defeat(target)
	return true

# Delayed damage bypasses contact immunity, preserving the next direct hit.
func secondary(target: Body, damage: float):
	if target.hp<=0 or target==hero:
		return
	target.hp = maxf(0.,snappedf(target.hp-damage,.0001))
	if target.hp==0:
		defeat(target)

func defeat(target: Body):
	if foes.has(target):
		foes.erase(target)
		target.collision_layer = 0
		burst(target.position,Color("ffb747"),18)
		target.queue_free()
		kills += 1
		wave_kills += 1

func projectile_hit(target,shot):
	strike(target,shot.get("damage",1),shot.vel.normalized()*2.2)

func advance_shots(dt: float):
	var space := hero.get_world_3d().direct_space_state
	for shot in shots.duplicate():
		shot.prev=shot.pos
		var friendly: bool = shot.kind == "Rogue"
		var dest: Vector3 = shot.pos+shot.vel*minf(dt,shot.life)
		var mask := 13 if friendly else 11
		if shot.get("air",false) or (not friendly and flight.airborne):
			mask &= ~8
		if shot.has("excluded"):
			if not gear.advance(self,shot,space,mask,dt):
				shots.erase(shot)
			continue
		var query=ray
		query.from=shot.pos
		query.to=dest
		query.collision_mask=mask
		query.hit_from_inside = true
		var impact := space.intersect_ray(query)
		if not friendly and power.decoy_hp>0:
			var end: Vector3 = impact.get("position",dest)
			if power.center.distance_to(Geometry3D.get_closest_point_to_segment(power.center,shot.pos,end))<.43:
				power.absorb(self)
				shots.erase(shot)
				continue
		shot.life -= dt
		if not impact.is_empty():
			var target = impact.collider
			if shot.kind=="Weaver":
				web(impact.position)
			if target is Body:
				if friendly and shot.has("mods"):
					mix.apply_hit(self,target,shot)
				else:
					projectile_hit(target,shot)
			shots.erase(shot)
		elif shot.life <= 0:
			shots.erase(shot)
		else:
			shot.pos = dest

func tick(dt: float,move: Vector3,aim: Vector3,dash: bool):
	step_sparks(dt,230.)
	if outcome != "":
		return
	mix.tick(self,dt)
	if remaining_delay>0:
		control(dt,move,Vector3.ZERO,dash)
		remaining_delay = maxf(0,remaining_delay-dt)
		if remaining_delay<=0:
			wave += 1
			launch()
		return
	control(dt,move,aim,dash)
	if not started:
		for foe in foes:
			foe.walk(dt,Vector3.ZERO,foe.facing)
		return
	time += dt
	for patch in patches.duplicate():
		patch.life -= dt
		if patch.life <= 0:
			patches.erase(patch)
		elif not flight.airborne and not power.active("Stag") and hero.position.distance_to(patch.pos)<1.02 and hero.dash<=0:
			hero.slow = 0.18
	grid.build(foes)
	for foe in foes:
		var old=foe.position
		if practice:
			foe.recoil = Vector3.ZERO
			foe.walk(dt,Vector3.ZERO,foe.facing)
		else:
			enemy_step(foe,dt)
		grid.moved(foe,old)
	advance_shots(dt)
	if hero.hp <= 0:
		power.cancel()
		hero.rig.action = 100.
		hero.rig.dress(0)
		if flight.mode==flight.WINGS and flight.airborne:
			flight.land(room)
			flight.remaining = 0.
			flight.height = 0.
			flight.display(hero)
		outcome = "lost"
	elif foes.is_empty() and not room.backdrop.cleared:
		shots.clear()
		patches.clear()
		hero.slow = 0.0
		if not practice and mode==0 and wave+1<Waves.COUNTS.size():
			remaining_delay = 2.0
			hero.hp = mini(hero.max_hp,hero.hp+1)
		else:
			room.backdrop.cleared = true
			room.backdrop.queue_redraw()
	if hero.hp > 0 and room.backdrop.cleared and hero.position.distance_to(room.world(room.EXIT))<1.38:
		outcome = "won"
