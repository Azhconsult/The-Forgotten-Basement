extends SceneTree
# Simulation only. Start using --headless --fixed-fps 60; the viewport is excluded.
func _initialize():
	call_deferred("run")

func run():
	var scene = load("res://room.tscn").instantiate()
	root.add_child(scene)
	scene.set_physics_process(false)
	var driver = load("res://tests/pilot.gd")
	var times := PackedFloat64Array()
	var peak := 0
	var sum := 0.
	for j in 4:
		scene.restart(0)
		await physics_frame
		for i in 2000:
			var start := Time.get_ticks_usec()
			driver.tick(scene,1./60)
			var tick := (Time.get_ticks_usec()-start)*.001
			if j:
				times.append(tick)
				sum += tick
				peak = maxi(peak,OS.get_static_memory_usage())
			await physics_frame
			if scene.fight.outcome!="":
				break
		if scene.fight.kills!=21 or scene.fight.outcome!="won":
			quit(1)
			return
	times.sort()
	var n := times.size()
	print("SIM ",ProjectSettings.get_setting("application/config/version")," samples=",n," mean_ms=",sum/n," median_ms=",times[n/2]," p95_ms=",times[int(n*.95)]," peak_bytes=",peak)
	quit()
