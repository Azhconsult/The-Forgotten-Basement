extends RefCounted

# One simulation tick per rendered frame, like the short seed 29 reference.
func run(scene):
	scene.set_physics_process(false)
	var args := OS.get_cmdline_user_args()
	if "--volume" in args and scene.drawn:
		scene.toggle_style()
	if "--brood" in args:
		scene.restart(2)
	elif "--swarm" in args:
		scene.restart(3)
	var fight = scene.fight
	var samples := PackedFloat64Array()
	var last := 0
	for i in 121:
		var step := 1.0/60
		var move := Vector3(cos(i*0.06),0,sin(i*0.06))
		fight.tick(step,move,Vector3.ZERO,false)
		scene.lights[2].position = scene.hero.position+Vector3(-1,1.9,0.5)
		await RenderingServer.frame_post_draw
		var stamp := Time.get_ticks_usec()
		if i >= 31:
			samples.append((stamp-last)*0.001)
		last = stamp
	var total := 0.0
	for t in samples:
		total += t
	samples.sort()
	print("BENCH ",scene.get_viewport().get_texture().get_image().get_size()," actors=",fight.foes.size()+1,
		" frames=",samples.size()," fps=",90000.0/total," median_ms=",samples[44],
		" p95_ms=",samples[85]," calls=",Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),
		" memory_bytes=",OS.get_static_memory_usage())
	scene.get_tree().quit()
