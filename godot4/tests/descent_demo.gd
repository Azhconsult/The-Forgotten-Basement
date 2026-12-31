extends RefCounted
# Identical movement and combat controller to the wave trials.
static func run(scene):
	scene.set_physics_process(false)
	var tree = scene.get_tree()
	var pilot = preload("res://tests/pilot.gd")
	var keys = preload("res://tests/check.gd").new()
	scene.start_descent(1532)
	var d = scene.descent
	var f = scene.fight
	await tree.physics_frame
	var last := -1
	for i in 12000:
		if last!=d.index:
			last = d.index
			print("DESCENT room=",d.index+1," hp=",scene.hero.hp," inventory=",d.owned," kills=",f.kills)
		if not d.choices.is_empty():
			var n := 0
			for id in ["IT-011","IT-012","IT-016","IT-024","IT-032","IT-085","LAB-POWDER","IT-022"]:
				if id in d.choices:
					n = d.choices.find(id)
					break
			d.selected = n
			for tick in 100:
				await tree.physics_frame
			keys.press(scene,KEY_1+n)
		if f.outcome!="":
			break
		d.before(f,1./60.)
		pilot.tick(scene,1./60.)
		d.after(scene)
		await tree.physics_frame
	print("DESCENT result=",f.outcome," kills=",f.kills," hp=",scene.hero.hp," set=",scene.sets.active," time=",d.seconds)
	for i in 150:
		await tree.physics_frame
	tree.quit(0 if f.outcome!="" else 1)
