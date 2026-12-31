extends SceneTree
# Gameplay calls only, including transitions. No video output or frame waits in samples.
func _initialize():
	call_deferred("run")

func run():
	var room = load("res://room.tscn").instantiate()
	root.add_child(room)
	room.set_physics_process(false)
	var pilot = load("res://tests/pilot.gd")
	var keys = load("res://tests/check.gd").new()
	room.start_descent(1532)
	var d = room.descent
	var f = room.fight
	var samples := PackedFloat64Array()
	var peak := 0
	var transition := PackedFloat64Array()
	await physics_frame
	for i in 15000:
		if not d.choices.is_empty():
			var n := 0
			for id in ["IT-011","IT-012","IT-016","IT-024","IT-032","IT-085","LAB-POWDER","IT-022"]:
				if id in d.choices:
					n = d.choices.find(id)
					break
			keys.press(room,KEY_1+n)
		if f.outcome!="":
			break
		var chamber: int = d.index
		var t := Time.get_ticks_usec()
		d.before(f,1./60.)
		pilot.tick(room,1./60.)
		d.after(room)
		var ms := (Time.get_ticks_usec()-t)*.001
		if d.index!=chamber:
			transition.append(ms)
		else:
			samples.append(ms)
		peak = maxi(peak,OS.get_static_memory_usage())
		await physics_frame
	samples.sort()
	var n := samples.size()
	print("SIM samples=",n," median_ms=",samples[n/2]," p95_ms=",samples[int(n*.95)]," peak_bytes=",peak)
	print("TRANSITION_MS ",transition)
	print("FINISH ",f.outcome," kills=",f.kills)
	quit(0 if f.outcome=="won" else 1)
