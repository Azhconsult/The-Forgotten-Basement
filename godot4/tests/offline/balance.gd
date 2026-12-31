extends SceneTree
# Matched controller, 32 masks, encounter and high-health practice dummy.
func _initialize():
	call_deferred("run")

func run():
	var scene = load("res://room.tscn").instantiate()
	root.add_child(scene)
	scene.set_physics_process(false)
	var driver = load("res://tests/pilot.gd")
	var failed := 0
	print("mask,items,outcome,kills,hearts,battle_s,reactions,secondary,shots_30hp,seconds_30hp")
	for mask in 32:
		scene.restart(0,false,"--veteran" in OS.get_cmdline_user_args())
		scene.fight.mix.selected = mask
		await physics_frame
		for i in 3000:
			driver.tick(scene,1./60)
			await physics_frame
			if scene.fight.outcome!="":
				break
		var f = scene.fight
		if f.kills!=21 or f.outcome!="won":
			failed += 1
		var names := []
		for i in 5:
			if mask & (1<<i):
				names.append(f.mix.ITEMS[i])
		var row := "%d,%s,%s,%d,%d,%.3f,%d,%.2f"%[mask,"+".join(names),f.outcome,f.kills,scene.hero.hp,f.time,f.mix.triggers,f.mix.extra_damage]
		scene.restart(1,true)
		f = scene.fight
		f.mix.selected = mask
		# Use normal poison chance and normal direct attack cadence.
		f.practice = false
		var target = f.foes[0]
		var shots := 0
		var seconds := 0.
		for j in 1200:
			f.mix.tick(f,1./60)
			if not f.foes.has(target):
				break
			if j%13==0:
				target.invulnerable = 0.
				f.shoot(f.hero,Vector3.LEFT)
				f.mix.apply_hit(f,target,f.shots.pop_back())
				shots += 1
			if not f.foes.has(target):
				break
			seconds += 1./60
		print(row+",%d,%.3f"%[shots,seconds])
	print("BALANCE incomplete=",failed)
	quit()
