extends RefCounted
# Capture real input and collisions in the same viewport as a normal run.
static func run(room):
	room.set_physics_process(false)
	var tree = room.get_tree()
	var keys = preload("res://tests/check.gd").new()
	keys.press(room,KEY_N)
	for key in [KEY_1,KEY_5,KEY_2,KEY_6,KEY_4,KEY_9]:
		keys.press(room,key)
		for i in 29:
			await RenderingServer.frame_post_draw
	keys.press(room,KEY_TAB)
	keys.press(room,KEY_1)
	for i in 42:
		await RenderingServer.frame_post_draw
	keys.press(room,KEY_F8)
	for key in [KEY_9,KEY_W,KEY_Q,KEY_E]:
		if key!=KEY_9:
			keys.press(room,KEY_N)
			keys.press(room,KEY_0)
			keys.press(room,key)
			for i in 47:
				await RenderingServer.frame_post_draw
			keys.press(room,KEY_ENTER)
			room.restart(1,true)
			room.fight.gear.equip({KEY_W:"IT-024",KEY_Q:"IT-023",KEY_E:"IT-026"}[key],room.hero)
			room.fight.mix.selected = 1
			if key==KEY_W:
				keys.press(room,KEY_L)
		await tree.physics_frame
		var aim := Vector3.LEFT
		if key==KEY_Q:
			aim = aim.rotated(Vector3.UP,.28)
		elif key==KEY_E:
			aim = Vector3.RIGHT
		for i in 94:
			room.fight.tick(1./60,Vector3.ZERO,aim if i==3 else Vector3.ZERO,false)
			await RenderingServer.frame_post_draw
	room.restart(0,false,true)
	room.fight.gear.set_items(4095,room.hero)
	room.fight.mix.selected = 12
	await tree.physics_frame
	for i in 210:
		for step in 2:
			preload("res://tests/pilot.gd").tick(room,1./60)
			await tree.physics_frame
		await RenderingServer.frame_post_draw
	tree.quit()
