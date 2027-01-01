extends SceneTree
func _initialize():
	call_deferred("run")
func run():
	var w=load("res://kingdom/world.gd").new()
	w.record=load("res://kingdom/journal.gd").new()
	w.record.path="user://smoke.save"
	w.record.data.seed=713
	root.add_child(w)
	w.set_physics_process(false)
	for id in range(1,12)+range(20,27):
		w.visit(id,Vector2.ZERO)
		await physics_frame
		print("sector ",id," population ",w.fight.foes.size()," walls ",w.district.blocks.size()," start ",w.transit)
		for p in w.district.things:
			if not w.district.clear(p.p): print("INVALID ",id," ",p.label,p.p)
		for m in w.fight.foes:
			if not w.district.clear(m.position.x*Vector2.RIGHT+m.position.z*Vector2.DOWN,m.radius): print("INVALID ENEMY ",m.species)
		for i in 12:
			w._physics_process(1./60)
			await physics_frame
	quit()
