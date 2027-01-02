extends SceneTree
# Same external probe for both embedded packs. These are logic timings, not FPS.
func _initialize():
	call_deferred("run")

func run():
	var w=load("res://kingdom/world.gd").new()
	w.record=load("res://kingdom/journal.gd").new()
	w.record.path="user://h81-logic.test"
	w.record.data.seed=713
	root.add_child(w)
	w.set_physics_process(false)
	print(ProjectSettings.get_setting("application/config/version"))
	for pos in [[3,0,4],[4,40,-28],[20,-6,2],[11,0,-21]]:
		w.record.data.open_prison=pos[0]==11
		w.visit(pos[0],Vector2(pos[1],pos[2]))
		await physics_frame
		var samples=[]
		for i in 660:
			var start=Time.get_ticks_usec()
			w._physics_process(1./60)
			w.nearest()
			if i>=60: samples.append(Time.get_ticks_usec()-start)
			if i%10==0: await physics_frame
		samples.sort()
		print("S",pos[0]," p50_us=",samples[300]," p95_us=",samples[570]," memory=",OS.get_static_memory_usage())
	quit()
