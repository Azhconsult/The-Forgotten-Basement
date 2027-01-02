extends SceneTree
func _initialize():
	call_deferred("go")
func go():
	var w=load("res://kingdom/world.gd").new()
	w.record=load("res://kingdom/journal.gd").new()
	w.record.path="user://blood-benchmark.test"
	w.record.data.seed=0
	root.add_child(w)
	w.set_physics_process(false)
	for view in [[1,-8,1],[3,0,4],[4,40,-28],[20,-6,2]]:
		w.visit(view[0],Vector2(view[1],view[2]))
		var samples=[]
		var last=0
		for i in 101:
			w._physics_process(1./60)
			await RenderingServer.frame_post_draw
			var now=Time.get_ticks_usec()
			if i>10: samples.append((now-last)/1000.)
			last=now
		samples.sort()
		var out=[]
		OS.execute("ps",["-o","rss=","-p",str(OS.get_process_id())],out)
		var rss=out[0].strip_edges()
		print("Godot ",view," FPS ",90000./samples.reduce(func(a,b):return a+b)," p95 ms ",samples[85]," RSS ",rss)
	quit()
