extends SceneTree
func _initialize():
	call_deferred("run")
func run():
	var room = load("res://room.tscn").instantiate()
	root.add_child(room)
	room.set_physics_process(false)
	var pilot = load("res://tests/pilot.gd")
	var keys = load("res://tests/check.gd").new()
	for number in [1532,1890,5304,4725]:
		room.start_descent(number)
		var d = room.descent
		var f = room.fight
		await physics_frame
		var last := -1
		for step in 17500:
			if last!=d.index:
				last = d.index
				print(number," chamber=",last+1," seed flip=",d.flipped," hp=",room.hero.hp," foes=",f.foes.size()," time=",snappedf(d.seconds,.1)," items=",d.owned)
			if not d.choices.is_empty():
				var which := 0
				for id in ["IT-011","IT-012","IT-016","IT-024","IT-032","IT-085","LAB-POWDER","IT-022"]:
					if d.choices.has(id):
						which = d.choices.find(id)
						break
				if number==1890: which=1
				if number==5304: which=2
				keys.press(room,KEY_1+which)
			if f.outcome!="":
				break
			d.before(f,1./60)
			pilot.tick(room,1./60)
			d.after(room)
			await physics_frame
		print("RESULT ",number," ",f.outcome," kills=",f.kills," hp=",room.hero.hp," time=",d.seconds," set=",room.sets.active)
	quit()
