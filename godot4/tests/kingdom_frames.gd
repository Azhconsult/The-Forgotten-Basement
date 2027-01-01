extends SceneTree
# Uses the same district, camera, inputs, animation and renderer as the campaign.
func _initialize():
	call_deferred("capture")

func capture():
	var w=load("res://kingdom/world.gd").new()
	w.record=load("res://kingdom/journal.gd").new()
	w.record.path="user://frame-test.save"
	w.record.data.seed=713
	root.add_child(w)
	w.set_physics_process(false)
	var folder=OS.get_environment("KINGDOM_REVIEW")
	var views=[[1,-8,0],[1,11,0],[3,-12,-6],[3,0,4],[3,21,-18],[20,0,2],[4,38,-24],[4,39,-29],[4,10,10],[4,23,-10],[5,18,14],[6,-17,13],[10,14,-4],[11,1,-21],[1,-16,10],[2,7,0],[7,-12,16],[8,-27,-14],[9,-19,-12],[24,0,2],[3,-12,-12]]
	for view in views:
		w.visit(view[0],Vector2(view[1],view[2]))
		var last=0
		var samples=[]
		var images={}
		var count=157 if view[0]==4 and view[1] in [10,23] else 66 if view[0] in [3,4] else 8
		for i in count:
			w._physics_process(1./60)
			await RenderingServer.frame_post_draw
			var stamp=Time.get_ticks_usec()
			if i>5: samples.append((stamp-last)*.001)
			last=stamp
			if i==6 or (i in [27,49,65,81,96,124,154] and view[0]==4):
				var frame=root.get_texture().get_image()
				var path=folder.path_join("S%d_%d_%d.jpg"%[view[0],view[1],i])
				images[path]=frame
		for file in images:
			if images[file].save_jpg(file,.94)!=OK:
				quit(1)
				return
		samples.sort()
		print("H7_VIEW ",view," p50_ms=",samples[samples.size()/2]," p95_ms=",samples[int(samples.size()*.95)]," fps=",samples.size()*1000./samples.reduce(func(a,b):return a+b)," memory=",OS.get_static_memory_usage()," transition_ms=",w.transit)
	quit()
