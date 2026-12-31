extends RefCounted
# Real framebuffer companion to the software review. No capture while headless.
static func run(room):
	room.set_physics_process(false)
	var tree = room.get_tree()
	var keys = preload("res://tests/check.gd").new()
	keys.press(room,KEY_B)
	keys.press(room,KEY_1)
	keys.press(room,KEY_2)
	for i in 60:
		await RenderingServer.frame_post_draw
	keys.press(room,KEY_F8)
	var masks: Array = [1,2,4,8,16]+room.fight.mix.PAIRS
	for mask in masks:
		room.restart(1,true)
		room.fight.mix.selected = mask
		await tree.physics_frame
		for i in 66:
			room.fight.tick(1./30,Vector3.ZERO,Vector3.LEFT if i in [4,44] else Vector3.ZERO,false)
			await RenderingServer.frame_post_draw
		assert(room.fight.foes[0].hp<30)
	tree.quit()
