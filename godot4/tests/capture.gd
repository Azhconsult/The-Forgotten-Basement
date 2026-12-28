extends RefCounted

func run(scene, movie: bool):
	scene.set_physics_process(false)
	for i in 30:
		await RenderingServer.frame_post_draw
	if not movie:
		scene.get_viewport().get_texture().get_image().save_png("user://room.png")
	scene.toggle_preview()
	for i in scene.preview.HERO_COUNT:
		if i:
			scene.preview.select(1)
		var view = scene.preview
		var frames := 68 if movie else 14
		for j in frames:
			view.advance(1.0/30)
			if movie:
				view.rig.rotation.y = -0.40+TAU*(0.5-0.5*cos(PI*j/frames))
				view.elevation = 13+35*smoothstep(0.75,1.0,float(j)/frames)
				view.frame()
			await RenderingServer.frame_post_draw
		if not movie:
			scene.get_viewport().get_texture().get_image().save_png("user://"+view.rig.kind+".png")
			if i<scene.preview.HERO_COUNT:
				for angle in [0,90,180]:
					view.rig.rotation.y = deg_to_rad(angle)
					await RenderingServer.frame_post_draw
					await RenderingServer.frame_post_draw
					scene.get_viewport().get_texture().get_image().save_png("user://"+view.rig.kind+str(angle)+".png")
				view.rig.rotation.y = -0.38
	scene.toggle_preview()
	if movie:
		for i in 165:
			if i==80:
				var event := InputEventKey.new()
				event.pressed = true
				event.physical_keycode = KEY_F2
				scene._unhandled_key_input(event)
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
	else:
		# Regression: after the last shaded foe disappears the backdrop must remain.
		for foe in scene.fight.foes:
			foe.free()
		scene.fight.foes.clear()
		scene.fight.tick(1.0/60,Vector3.LEFT,Vector3.ZERO,false)
		for j in 5:
			await RenderingServer.frame_post_draw
		var frame = scene.get_viewport().get_texture().get_image()
		frame.save_png("user://clear.png")
		if frame.get_pixel(frame.get_width()/3,frame.get_height()/2).r < 0.18:
			push_error("Missing floor after clear")
			scene.get_tree().quit(1)
			return
	scene.get_tree().quit()
