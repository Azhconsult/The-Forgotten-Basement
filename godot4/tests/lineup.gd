extends RefCounted

# A replay of the actual paired inspector followed by a playable encounter.
static func run(scene):
	scene.set_physics_process(false)
	var quick := "--still" in OS.get_cmdline_user_args()
	var keys = preload("res://tests/check.gd").new()
	keys.press(scene,KEY_F4)
	keys.press(scene,KEY_V)
	var view = scene.preview
	for index in [0,6,12,10,18,2,8,4,16,14,20]:
		view.select(index-view.index)
		view.elevation = 13 if index!=18 else 24
		view.frame()
		var count := 6 if quick else 66
		for i in count:
			view.rig.rotation.y = -.51+.85*sin(TAU*i/66.)
			if index==14 and i==26:
				keys.press(scene,KEY_E)
			view.advance(1./30)
			await RenderingServer.frame_post_draw
			if i==2:
				scene.get_viewport().get_texture().get_image().save_png("user://pair-"+view.rig.race+".png")
	if quick:
		scene.get_tree().quit()
		return
	view.select(18-view.index)
	keys.press(scene,KEY_ENTER)
	scene.restart(2)
	for i in 315:
		for j in 2:
			preload("res://tests/pilot.gd").tick(scene,1./60)
		if i==31:
			keys.press(scene,KEY_Q)
		await RenderingServer.frame_post_draw
		if i==34:
			scene.get_viewport().get_texture().get_image().save_png("user://hunt.png")
		if scene.fight.outcome!="":
			break
	print("H2_DEMO ",scene.fight.outcome," kills ",scene.fight.kills)
	scene.get_tree().quit()
