extends RefCounted

# Exercise ordinary movement and attacks. Use the same input for the demo.
static func tick(scene, dt: float):
	var fight = scene.fight
	var hero = scene.hero
	if scene.backdrop.cleared:
		var move_exit: Vector3 = hero.position.direction_to(scene.world(scene.EXIT))
		if scene.descent and not fight.flight.airborne:
			if not fight.routes.has(hero.radius):
				var graph = preload("res://src/routes.gd").new()
				graph.setup(scene.props,hero.radius)
				fight.routes[hero.radius] = graph
			move_exit = fight.routes[hero.radius].steer(hero,scene.world(scene.EXIT),dt)
		fight.tick(dt,move_exit,Vector3.ZERO,false)
		return
	var best := INF
	var aim := Vector3.ZERO
	var nearest := Vector3.ZERO
	for foe in fight.foes:
		var dist: float = hero.position.distance_to(foe.position)
		if dist<best:
			best = dist
			nearest = hero.position.direction_to(foe.position)
			aim = hero.position.direction_to(foe.position+foe.velocity*minf(.30,dist/15.5))
	var at: Vector3 = hero.position
	var move := Vector3(-at.z,0,at.x).normalized()+at.normalized()*clampf((3.45-at.length())*1.1,-1.7,1.3)
	if best < 2.25:
		move -= nearest*.72
	if fight.remaining_delay>0:
		move = -at.normalized() if at.length()>1.4 else Vector3.ZERO
	fight.tick(dt,move.normalized(),aim,best<1.04 and hero.dash_cd<=0 and hero.invulnerable<=0)
	scene.lights[2].position = hero.position+Vector3(-1,1.9,0.5)
