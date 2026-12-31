extends SceneTree
# Full path with Q and a stable preference list. The controller never teleports.
func _initialize():
	call_deferred("run")

func run():
	var room = load("res://room.tscn").instantiate()
	root.add_child(room)
	room.set_physics_process(false)
	var pilot = load("res://tests/pilot.gd")
	var keys = load("res://tests/check.gd").new()
	for form in ["TrollF","Shark","DemonF","Aether"]:
		room.hero.rig.setup(form)
		room.start_descent(1532)
		var d = room.descent
		var f = room.fight
		await physics_frame
		var uses := 0
		for step in 13000:
			if not d.choices.is_empty():
				var which := 0
				for id in ["IT-011","IT-012","IT-016","IT-024","IT-032","IT-085","LAB-POWDER","IT-022"]:
					if d.choices.has(id):
						which = d.choices.find(id)
						break
				keys.press(room,KEY_1+which)
			if f.outcome!="":
				break
			if f.started and not room.backdrop.cleared and f.power.recovery<=0. and form!="Aether":
				var close = f.foes.any(func(foe):return foe.position.distance_to(room.hero.position)<2.4)
				if (form!="Shark" or close) and f.power.use(f):
					uses += 1
			d.before(f,1./60)
			pilot.tick(room,1./60)
			d.after(room)
			await physics_frame
		print("RESULT ",form," ",f.outcome," Q=",uses," chamber=",d.index+1," kills=",f.kills," hp=",room.hero.hp," time=",d.seconds," set=",room.sets.active)
		if f.outcome=="":
			quit(1)
			return
	quit()
