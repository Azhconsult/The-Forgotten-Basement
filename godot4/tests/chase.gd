extends RefCounted

# Regression from the upper-left rock and urn. Use a stationary, invulnerable
# target to measure actual motion without knockback displacing the hero.
const LINE := [Vector2(185,236),Vector2(234,236),Vector2(301,242),Vector2(337,215),Vector2(370,143),Vector2(282,275),Vector2(186,285),Vector2(410,244),Vector2(487,202)]
const TARGETS := [Vector2(201,134),Vector2(301,137),Vector2(578,435),Vector2(745,435)]

static func arrange(scene, target: Vector2):
	scene.restart(2)
	scene.hero.position = scene.world(target)
	scene.hero.invulnerable = 100.0
	for i in LINE.size():
		var foe = scene.fight.foes[i]
		foe.position = scene.world(LINE[i])
		foe.facing = foe.position.direction_to(scene.hero.position)
		foe.rig.rotation.y = atan2(foe.facing.x,foe.facing.z)

static func run(scene, suite):
	for target in TARGETS:
		arrange(scene,target)
		var contacts := {}
		var nearest := INF
		var flips := 0
		var previous := {}
		for frame in 420:
			for foe in scene.fight.foes:
				var pos: Vector3 = foe.position
				scene.fight.enemy_step(foe,1.0/60)
				var travel: Vector3 = foe.position-pos
				nearest = minf(nearest,foe.position.distance_to(scene.hero.position))
				if foe.position.distance_to(scene.hero.position)<1.36:
					contacts[foe] = true
				elif frame>10 and travel.length()>.009 and previous.has(foe) and previous[foe].dot(travel.normalized())<-.5:
					flips+=1
				previous[foe]=travel.normalized()
			await scene.get_tree().physics_frame
		print("CHASE ",target," close=",contacts.size()," reversals=",flips," nearest=",nearest)
		suite.check(contacts.size()==9 and flips<6 and nearest<.88,"reach cover without oscillation")

static func capture(scene):
	scene.set_physics_process(false)
	for target in TARGETS.slice(0,2):
		arrange(scene,target)
		scene.hero.rig.setup("Goblin")
		scene.fight.started = true
		scene.lights[2].position = scene.hero.position+Vector3(-1,1.9,.5)
		for frame in 112:
			for j in 2:
				scene.fight.tick(1.0/60,Vector3.ZERO,Vector3.ZERO,false)
			await RenderingServer.frame_post_draw
			if frame in [0,20,45,95]:
				var name := "user://chase%d-%d.png"%[int(target.x),frame]
				scene.get_viewport().get_texture().get_image().save_png(name)
	scene.get_tree().quit()
