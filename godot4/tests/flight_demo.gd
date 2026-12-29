extends RefCounted
# In-engine replay at 30 fps. Movement, timers and combat use real 60 Hz ticks.
static func run(scene):
	scene.set_physics_process(false)
	for form in ["DemonF","Aether"]:
		scene.restart(1)
		var hero = scene.hero
		hero.rig.setup(form)
		hero.set_style(scene.drawn)
		scene.fight.flight.select(scene)
		hero.position = scene.world(Vector2(442,402))
		var fight = scene.fight
		for i in 181:
			if i==18 and form=="DemonF":
				preload("res://tests/check.gd").new().press(scene,KEY_E)
			for j in 2:
				var target := Vector2(442,402)
				if i>=19:
					target = Vector2(832,402) if i<78 else Vector2(578,402)
				if i>146:
					target = Vector2(360,278)
				var offset: Vector3 = scene.world(target)-hero.position
				var move := offset.normalized() if offset.length()>.102 else Vector3.ZERO
				var aim := Vector3.ZERO
				var best := INF
				if i>30:
					for foe in fight.foes:
						var d: float = hero.position.distance_to(foe.position)
						if d<best:
							best = d
							aim = hero.position.direction_to(foe.position+foe.velocity*d/15.5)
				fight.tick(1.0/60,move,aim,false)
				scene.lights[2].position = hero.position+Vector3(-1,1.9,.5)
			await RenderingServer.frame_post_draw
			if i in [35,74,134,148]:
				scene.get_viewport().get_texture().get_image().save_png("user://"+form+"-flight-"+str(i)+".png")
	scene.get_tree().quit()
