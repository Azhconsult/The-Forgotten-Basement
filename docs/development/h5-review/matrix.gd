extends SceneTree
# Verify the actual payload emitted by each legal pair of workshop masks.
# Physics coverage here is limited to selected cases, not 131072 battles.
func _initialize():
	call_deferred("run")

func run():
	var room = load("res://room.tscn").instantiate()
	root.add_child(room)
	room.set_physics_process(false)
	room.restart(0,true)
	var f = room.fight
	var h = room.hero
	var count := 0
	for bits in 4096:
		f.gear.set_items(bits,h)
		for magic in 32:
			f.mix.selected = magic
			f.shoot(h,Vector3.LEFT)
			var s = f.shots.pop_back()
			var amount := 1.+.05*((bits&1)+((bits>>4)&1))
			var reach := 38.75*(1.08 if bits&128 else 1.)
			var speed := 15.5*(1.08 if bits&64 else 1.)
			if s.mods!=magic or s.path!=(bits&3840) or s.has("excluded")!=(s.path!=0) or not is_equal_approx(s.life*speed,reach) or not is_equal_approx(s.vel.length(),speed) or not is_equal_approx(s.damage,amount):
				push_error("Mismatch %d / %d"%[bits,magic])
				quit(1)
				return
			count += 1
	print("Verified launch payloads ",count)
	var keys = load("res://tests/check.gd").new()
	var records := []
	for key in [KEY_9,KEY_Q,KEY_W,KEY_E]:
		room.restart(0)
		keys.press(room,KEY_N)
		keys.press(room,key)
		keys.press(room,KEY_TAB)
		keys.press(room,KEY_1)
		keys.press(room,KEY_F8)
		if key==KEY_W:
			keys.press(room,KEY_L)
		f = room.fight
		await physics_frame
		var aim := Vector3.LEFT
		if key==KEY_Q:
			aim = aim.rotated(Vector3.UP,.28)
		elif key==KEY_E:
			aim = Vector3.RIGHT
		for i in 94:
			f.tick(1./60,Vector3.ZERO,aim if i==3 else Vector3.ZERO,false)
			await physics_frame
		var damaged := f.foes.filter(func(e):return e.hp<30.).size() as int
		var lit := f.foes.filter(func(e):return e.marks!=null and e.marks.mask(f.mix.clock)==1).size() as int
		print(OS.get_keycode_string(key)," / damaged ",damaged," / burning ",lit)
		records.append([damaged,lit])
	if records!=[[3,3],[1,1],[2,2],[1,1]]:
		quit(1)
		return
	print("OK recorded workshop routes")
	quit()
