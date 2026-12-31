extends SceneTree
func _initialize():
	call_deferred("run")
func run():
	var room = load("res://room.tscn").instantiate()
	root.add_child(room)
	room.set_physics_process(false)
	var suite = load("res://tests/check.gd").new()
	await load("res://tests/descent_check.gd").run(room,suite)
	print("RUN_FAILURES ",suite.failures)
	quit(suite.failures)
