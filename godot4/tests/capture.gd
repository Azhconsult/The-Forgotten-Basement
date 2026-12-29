extends RefCounted

func run(scene, movie: bool):
	scene.set_physics_process(false)
	var quick := "--portraits" in OS.get_cmdline_user_args()
	for i in 30:
		await RenderingServer.frame_post_draw
	if not movie:
		scene.get_viewport().get_texture().get_image().save_png("user://room.png")
	scene.toggle_preview()
	for i in scene.preview.HERO_COUNT:
		var desired: String = scene.preview.ACTORS[i][0]
		var options := OS.get_cmdline_user_args()
		if quick and options.size()>2 and not options.has(desired):
			continue
		if i:
			scene.preview.select(i-scene.preview.index)
		var view = scene.preview
		var frames := 45 if movie else (4 if quick else 14)
		if movie and desired.begins_with("Demon"):
			frames = 85
		for j in frames:
			if movie and desired.begins_with("Demon"):
				view.soaring = j>=10 and j<76
			view.advance(1.0/30)
			if movie:
				view.rig.rotation.y = -0.40+TAU*(0.5-0.5*cos(PI*j/frames))
				view.elevation = 13+35*smoothstep(0.75,1.0,float(j)/frames)
				view.frame()
			await RenderingServer.frame_post_draw
		if not movie:
			scene.get_viewport().get_texture().get_image().save_png("user://"+view.rig.kind+".png")
			if not quick:
				for angle in [0,90,180]:
					view.rig.rotation.y = deg_to_rad(angle)
					await RenderingServer.frame_post_draw
					await RenderingServer.frame_post_draw
					scene.get_viewport().get_texture().get_image().save_png("user://"+view.rig.kind+str(angle)+".png")
				view.rig.rotation.y = -0.38
	if quick:
		scene.get_tree().quit()
		return
	scene.toggle_preview()
	# Repeat the tested playthrough with the actual simulation and render each wave.
	var saved := [false,false,false]
	var empty_seen := false
	for i in 1800:
		for j in 2:
			preload("res://tests/pilot.gd").tick(scene,1.0/60)
		var wave: int = scene.fight.wave
		if not saved[wave] and scene.fight.wave_kills==0 and scene.fight.started:
			saved[wave] = true
			scene.hero.rig.setup(["Tauren","DemonF","Shark"][wave])
			scene.hero.set_style(scene.drawn)
			for j in 3:
				await RenderingServer.frame_post_draw
			if not movie:
				scene.get_viewport().get_texture().get_image().save_png("user://wave%d.png"%(wave+1))
		if scene.backdrop.cleared and not empty_seen:
			empty_seen = true
			for j in 4:
				await RenderingServer.frame_post_draw
			var frame = scene.get_viewport().get_texture().get_image()
			if not movie:
				frame.save_png("user://clear.png")
			if frame.get_pixel(frame.get_width()/3,frame.get_height()/2).r < 0.18:
				push_error("Missing floor after clear")
				scene.get_tree().quit(1)
				return
		if scene.fight.outcome!="":
			break
		await RenderingServer.frame_post_draw
	print("CAPTURE ",scene.fight.outcome," kills ",scene.fight.kills)
	if movie:
		for i in 32:
			await RenderingServer.frame_post_draw
	scene.get_tree().quit(0 if empty_seen and scene.fight.outcome=="won" else 1)
