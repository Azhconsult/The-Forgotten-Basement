extends RefCounted

func run(scene, movie: bool):
	scene.set_physics_process(false)
	for i in 30:
		await RenderingServer.frame_post_draw
	if not movie:
		scene.get_viewport().get_texture().get_image().save_png("user://room.png")
	scene.toggle_preview()
	for i in 4:
		if i:
			scene.preview.select(1)
		var view = scene.preview
		var frames := 96 if movie else 8
		for j in frames:
			view.advance(1.0/30)
			if movie:
				view.rig.rotation.y = -0.45+TAU*(0.5-0.5*cos(PI*j/frames))
			await RenderingServer.frame_post_draw
		if not movie:
			scene.get_viewport().get_texture().get_image().save_png("user://"+view.rig.kind+".png")
	scene.toggle_preview()
	if movie:
		for i in 105:
			for j in 2:
				var aim := Vector3.ZERO
				var best := INF
				for foe in scene.fight.foes:
					var d: float = scene.hero.position.distance_to(foe.position)
					if d < best:
						best = d
						aim = scene.hero.position.direction_to(foe.position+foe.velocity*d/15.5)
				var move := Vector3(-cos(i*0.055),0,sin(i*0.055))
				scene.fight.tick(1.0/60,move,aim,i==30 and j==0)
				scene.lights[2].position = scene.hero.position+Vector3(-1,1.9,0.5)
			await RenderingServer.frame_post_draw
	scene.get_tree().quit()
