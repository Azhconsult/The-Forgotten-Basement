extends SceneTree
func _initialize():
	call_deferred("run")

func run():
	var scene = load("res://room.tscn").instantiate()
	root.add_child(scene)
	scene.set_physics_process(false)
	var driver = load("res://tests/pilot.gd")
	var failed := 0
	print("difficulty,gear,elements,outcome,kills,hearts,battle_s,reactions,secondary")
	for hard in [false,true]:
		for bits in [0,17,34,4,8,64,128,255,256,512,1024,2048,3840,4095]:
			for elements in [0,31]:
				scene.restart(0,false,hard)
				var f = scene.fight
				f.mix.selected = elements
				f.gear.set_items(bits,scene.hero)
				await physics_frame
				for i in 4200:
					driver.tick(scene,1./60)
					await physics_frame
					if f.outcome!="":
						break
				if f.kills!=21 or f.outcome!="won":
					failed += 1
				print("%s,%d,%d,%s,%d,%d,%.3f,%d,%.2f"%["veteran" if hard else "classic",bits,elements,f.outcome,f.kills,scene.hero.hp,f.time,f.mix.triggers,f.mix.extra_damage])
	print("INCOMPLETE ",failed)
	quit(failed)
