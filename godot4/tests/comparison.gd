extends RefCounted

static func save(scene, name: String):
	scene.get_viewport().get_texture().get_image().save_png("user://"+name+".png")

# The opening tracks one running cycle from the room camera. The encounter
# uses the same fixed-step control inputs as the regression suite.
static func run(scene):
	scene.set_physics_process(false)
	var quick := "--still" in OS.get_cmdline_user_args()
	var step := 1./60.
	for draw in [false,true]:
		if scene.drawn!=draw:
			scene.toggle_style()
		for j in 4:
			await RenderingServer.frame_post_draw
		save(scene,"hybrid" if draw else "volume")
	if quick:
		scene.get_tree().quit()
		return
	for draw in [false,true]:
		scene.restart(0)
		if scene.drawn!=draw:
			scene.toggle_style()
		scene.fight.started = true
		var hero = scene.hero
		hero.position = scene.world(Vector2(400,265))
		for i in 108:
			for j in 2:
				var t := TAU*(i*2+j)/216.
				var dir := Vector3(sin(t),0,cos(t))
				hero.walk(step,dir*hero.speed,dir)
				for foe in scene.fight.foes:
					foe.walk(step,Vector3.ZERO,foe.facing)
				scene.lights[2].position = hero.position+Vector3(-1,1.9,.5)
			scene.focus_on(hero.position+Vector3.UP*1.1,3.2)
			await RenderingServer.frame_post_draw
			if i in [13,29,55,94]:
				save(scene,("ink" if draw else "glb")+str(i))
	scene.focus_on(Vector3.ZERO,1.)
	scene.restart(0)
	for i in 720:
		for j in 2:
			preload("res://tests/pilot.gd").tick(scene,step)
		await RenderingServer.frame_post_draw
		if i in [16,49,82,125,155,203,246,316,348,381,420,460,490]:
			save(scene,"combat"+str(i))
		if scene.fight.outcome!="":
			break
	for j in 32:
		await RenderingServer.frame_post_draw
	print("HYBRID_REPLAY ",scene.fight.outcome," kills ",scene.fight.kills)
	scene.get_tree().quit(0 if scene.fight.outcome=="won" else 1)
