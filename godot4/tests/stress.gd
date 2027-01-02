extends SceneTree
func _initialize(): call_deferred("run")
func run():
	var w=load("res://render/lab.gd").new()
	root.add_child(w)
	w.set_physics_process(false)
	var dest=OS.get_environment("OUT")
	for n in range(1,8):
		if n>1: w.configure(n)
		var samples=[]
		var cpu=[]
		var last=Time.get_ticks_usec()
		var peak=0
		var peak_fx=0
		for i in 135:
			var t=Time.get_ticks_usec()
			w._physics_process(1./60.)
			var step=Time.get_ticks_usec()-t
			await RenderingServer.frame_post_draw
			var now=Time.get_ticks_usec()
			if i>=35:
				samples.append(now-last)
				cpu.append(step)
			last=now
			peak=maxi(peak,w.fight.shots.size())
			peak_fx=maxi(peak_fx,w.fight.sparks.size())
		if w.fight.foes.size()!=w.COUNTS[n-1] or (n==7 and w.parade.size()!=22) or (n==5 and not peak_fx) or (n==6 and peak<100):
			printerr("FAILED load ",n)
			quit(2)
			return
		print("LOAD ",JSON.stringify([n,w.fight.foes.size(),peak,peak_fx,OS.get_static_memory_usage(),Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED),samples,cpu]))
		root.get_texture().get_image().save_png(dest+"/lab%d.png"%n)
	quit()
