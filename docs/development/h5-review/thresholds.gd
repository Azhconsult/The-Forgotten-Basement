extends SceneTree
# Using the real attack scheduler isolates rounding at 60 physics steps/second.
# Assume a stationary point-blank target. No flight time or overkill recovery.
func _initialize():
	call_deferred("run")
func run():
	var room = load("res://room.tscn").instantiate()
	root.add_child(room)
	room.set_physics_process(false)
	room.restart(0,true)
	var f = room.fight
	var h = room.hero
	var foe = f.foes[0]
	print("gear,health,throws,seconds,damage,nominal_hz")
	for bits in [0,1,17,2,32,34,51]:
		f.gear.set_items(bits,h)
		for hp in [2.,4.,7.,5.05,10.10,18.20,30.]:
			h.cooldown = 0.
			h.position = Vector3.ZERO
			foe.hp = hp
			foe.marks = null
			var count := 0
			for i in 600:
				f.control(1./60,Vector3.ZERO,Vector3.LEFT,false)
				if f.shots.is_empty():
					continue
				var shot = f.shots.pop_back()
				count += 1
				# Stop before the fatal hit to reuse the body across runs.
				if foe.hp<=shot.damage+.000001:
					print("%d,%.2f,%d,%.4f,%.2f,%.3f"%[bits,hp,count,i/60.,shot.damage,f.gear.rate/f.gear.PERIOD])
					break
				foe.invulnerable = 0.
				f.mix.apply_hit(f,foe,shot)
	quit()
