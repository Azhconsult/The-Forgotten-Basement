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
	var views=[[21,7,-3,"trade"],[20,0,2,"recipes"],[20,-6,2,"craft"],[11,0,-21,"portal"],[3,23,-19,"legacy"],[20,0,1,"bag"],[20,0,1,"log"],[3,12,17,"map"],[22,0,0,"side"],[4,40,-28,"latch"],[7,-13,15,"repair"],[20,0,2,"signal"],[4,40,-24],[3,-12,14],[21,0,2],[22,0,2],[23,0,2],[25,0,2],[26,0,2],[6,-23,4],[5,30,-2],[4,-30,0],[1,-8,0],[1,11,0],[3,-12,-6],[3,0,4],[3,21,-18],[20,0,2],[4,38,-24],[4,39,-29],[4,10,10],[4,23,-10],[5,18,14],[6,-17,13],[10,14,-4],[11,1,-21],[1,-16,10],[2,7,0],[7,-12,16],[8,-27,-14],[9,-19,-12],[24,0,2],[3,-12,-12]]
	for view in views:
		var tag=view[3] if view.size()>3 else ""
		w.record.data.open_prison=view[0]==11 or tag=="legacy"
		if tag=="bag":
			for action in ["mentor","captain","gardener","lea","satchel","archive","family","cargo","trail","drill","coil"]:
				w.record.interact(action,3)
			w.record.data.bars=2
			for action in ["bench","smith"]: w.record.interact(action,20)
			w.record.data.quest.scythe=true
			w.record.interact("mill",7)
			w.record.interact("farmer",4)
			w.record.toggle(0,w.fight)
		if tag=="latch": w.record.interact("garden",4)
		if tag=="signal":
			w.record.data=load("res://kingdom/journal.gd").new().data
			w.record.data.seed=713
		w.visit(view[0],Vector2(view[1],view[2]))
		if tag in ["map","log","bag","side"]:
			w.pages="log" if tag=="side" else tag
			w.book_tab=int(tag=="side")
		if tag=="signal": w.use()
		if tag=="trade":
			w.record.data.coins=4
			w.use()
			w.selected=3
		if tag=="craft":
			w.use()
			w.selected=1
		if tag=="recipes":
			w.pages=tag
			w.offers=w.Recipes.BOOK.keys()
			w.selected=3
		var last=0
		var samples=[]
		var images={}
		var count=157 if not tag and view[0]==4 and view[1] in [10,23] else 66 if tag in ["portal","latch"] or (not tag and view[0] in [3,4]) else 8
		for i in count:
			w._physics_process(1./60)
			await RenderingServer.frame_post_draw
			var stamp=Time.get_ticks_usec()
			if i>5: samples.append((stamp-last)*.001)
			last=stamp
			if i==6 or (i in [27,49,65,81,96,124,154] and (view[0]==4 or tag=="portal")):
				var frame=root.get_texture().get_image()
				if tag in ["portal","legacy"] and i==6:
					var pixels=0
					var bounds=w.district.entrance.veil.get_global_rect()
					for x in range(int(bounds.position.x),int(bounds.end.x)):
						for y in range(int(bounds.position.y),int(bounds.end.y)):
							var pixel=frame.get_pixel(x,y)
							if pixel.b>.66 and pixel.b>pixel.r+.25: pixels+=1
					print("H81_PORTAL ",tag," lit_pixels=",pixels)
					if pixels<200:
						push_error("Missing visible entrance effect")
						quit(1)
						return
				var path=folder.path_join(tag+"S%d_%d_%d.jpg"%[view[0],view[1],i])
				images[path]=frame
		for file in images:
			if images[file].save_jpg(file,.94)!=OK:
				quit(1)
				return
		samples.sort()
		print("H7_VIEW ",view," p50_ms=",samples[samples.size()/2]," p95_ms=",samples[int(samples.size()*.95)]," fps=",samples.size()*1000./samples.reduce(func(a,b):return a+b)," memory=",OS.get_static_memory_usage()," transition_ms=",w.transit)
	quit()
