extends SceneTree
# Sweep repeated visits, recruitment and collisions independently of rendering.
func _initialize():
	call_deferred("run")

func run():
	var w=load("res://kingdom/world.gd").new()
	w.record=load("res://kingdom/journal.gd").new()
	w.record.path="user://patrol-test.save"
	root.add_child(w)
	w.set_physics_process(false)
	var failures=0
	var seen=0
	var nodes=0
	var maps={}
	var samples=[]
	for seed_number in range(12):
		w.record.data.seed=seed_number*73+1
		for sector in range(1,12):
			w.visit(sector,Vector2.ZERO)
			await physics_frame
			var zone=w.district
			if not maps.has(sector): maps[sector]=zone.blocks.duplicate(true)
			if maps[sector]!=zone.blocks:
				print("geometry changed ",sector)
				failures+=1
			for obj in zone.things:
				if obj.key=="gather":
					nodes+=1
					if not zone.clear(obj.p,.42):
						print("node obstruction ",sector," ",obj.p)
						failures+=1
			for m in w.fight.foes:
				if m.species==0: continue
				var p=Vector2(m.home.x,m.home.z)
				seen+=1
				if not zone.clear(p,m.radius):
					print("obstruction ",sector," ",m.species," ",p)
					failures+=1
				for obj in zone.things:
					var pad=m.aggro_radius+.5 if obj.key=="door" else m.radius+.25
					if p.distance_to(obj.p)<pad:
						print("proximity ",sector," ",m.species," ",obj.label," ",p)
						failures+=1
			samples.append(w.transit)
	samples.sort()
	print("PATROLS failures=",failures," areas=",samples.size()," spawns=",seen," resources=",nodes," median_ms=",samples[66]," p95_ms=",samples[125]," max_ms=",samples.back())
	quit(1 if failures else 0)
