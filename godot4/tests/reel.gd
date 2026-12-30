extends RefCounted

# Use identical inspector inputs for viewport capture and offline pose review.
static func run(scene,writer=null):
	scene.set_physics_process(false)
	var args := OS.get_cmdline_user_args()
	var keys = preload("res://tests/check.gd").new()
	keys.press(scene,KEY_F4)
	keys.press(scene,KEY_V)
	var v = scene.preview
	var choices := [0,2,4,6,8,10,12,14,16,18,20]
	var kind := "walk"
	if "--forms" in args:
		kind = "forms"
		choices = [0,6,18,14,2,20,16,12,10]
	if "--powers" in args:
		kind = "powers"
	if "--matrix" in args:
		kind = "matrix"
		choices.clear()
		for j in 11:
			for m in 9:
				choices.append(2*j)
	for j in choices.size():
		var index: int = choices[j]
		v.select(index-v.index)
		v.elevation = 13. if index!=18 else 21.
		v.frame()
		var num := (j%9)+1
		var title: String = v.ACTORS[index][1].split("   ·")[0]
		var sub := "Мужской и женский облики"
		var count := 60
		if kind=="forms" or kind=="matrix":
			v.transform_to(0)
			sub = scene.sets.NAMES[num]
			count = 68 if kind=="forms" else 3
		if kind=="powers":
			sub = scene.fight.power.TRAITS[v.rig.race][0]
			count = [124,83,60,101,60,63,86,125,101,72,65][j]
		for frame in count:
			var dt := 1./24.
			v.rig.rotation.y = -.48+.64*sin(TAU*frame/count) if kind=="walk" else -.41+.16*sin(TAU*frame/count)
			if kind=="powers":
				if frame==8:
					v.play()
				if j in [2,4,5,9]:
					dt *= .45
			if kind=="forms":
				if frame==10:
					v.transform_to(num)
				dt *= .59
			if kind=="matrix":
				if frame==0:
					v.transform_to(num)
				dt = [.32,.34,.47][frame]
			v.advance(dt)
			if writer:
				writer.render(scene,title,sub)
			else:
				await RenderingServer.frame_post_draw
				if kind=="matrix":
					var path := OS.get_environment("MATRIX_DIR")+"/%02d-%02d-%d.jpg"%[index,num,frame]
					scene.get_viewport().get_texture().get_image().save_jpg(path,.93)
	if writer:
		writer.finish()
	scene.get_tree().quit()
