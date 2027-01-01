extends RefCounted

var failures := 0

func check(ok, description):
	if not ok:
		push_error(description)
		failures += 1
	else:
		print("OK ",description)

func press(scene, key):
	var event := InputEventKey.new()
	event.physical_keycode = key
	event.pressed = true
	scene._unhandled_key_input(event)

func run(scene):
	scene.set_physics_process(false)
	var tree = scene.get_tree()
	press(scene,KEY_1)
	var hero = scene.hero
	var fight = scene.fight
	var step := 1.0/60
	await tree.physics_frame
	await tree.physics_frame
	check(fight.foes.size()==4 and hero.rig.skeleton.get_bone_count()==9,"encounter and hero")
	for f in fight.foes:
		var joints = {"Grub":6,"Weaver":12,"BlueFly":5}[f.kind]
		check(f.rig.skeleton.get_bone_count()==joints and f.rig.player.current_animation_length>0.9,f.kind+" rig")
		for i in 25:
			f.rig.pose(0.13,step)
			var k = f.rig.skeleton.get_bone_global_pose(f.rig.anchor)
			check_anchor(k.origin.z + f.rig.model.position.z)
	var origin = hero.position
	var size = scene.camera.size
	var pitch = scene.camera.rotation.x
	press(scene, KEY_F2)
	check(hero.rig.kind=="Undead" and hero.kind=="Rogue" and hero.rig.skeleton.get_bone_count()==9 and hero.rig.player.current_animation=="Undead_Locomotion","undead render, rogue logic")
	press(scene, KEY_F4)
	check(scene.preview.HERO_COUNT==22 and scene.preview.HERO_COUNT==hero.rig.HEROES.size() and scene.preview.index==2,"inspect current look")
	press(scene,KEY_G)
	check(hero.rig.kind=="UndeadF" and scene.preview.index==3,"switch sex")
	press(scene,KEY_RIGHT)
	press(scene,KEY_ENTER)
	check(not scene.preview and hero.rig.kind=="Elf","equip inspected hero")
	hero.rig.setup("Undead")
	press(scene,KEY_F4)
	for index in range(4,scene.preview.HERO_COUNT+1,2):
		var form = hero.rig.HEROES[index%scene.preview.HERO_COUNT]
		press(scene,KEY_F2)
		check(hero.rig.kind==form and scene.preview.rig.kind==form,"cycle "+form)
	check(scene.preview.index==0 and hero.rig.kind=="Rogue","return to human")
	var keys := []
	keys.resize(scene.preview.ACTORS.size())
	keys.fill(KEY_LEFT)
	keys.append_array([KEY_SPACE,KEY_ESCAPE])
	for key in keys:
		press(scene,key)
		if scene.preview:
			scene._physics_process(step)
			var view = scene.preview
			var surfaces = view.rig.model.find_children("*","MeshInstance3D",true,false)
			if view.index<view.HERO_COUNT:
				check(view.rig.kind==hero.rig.HEROES[view.index],"roster "+view.rig.kind)
			check(not hero.visible and surfaces.filter(func(m):return m.mesh!=null).size()==1 and surfaces[0].mesh.get_surface_count()==1 and view.rig.phase>0,view.rig.kind+" preview")
			if key==KEY_SPACE:
				var phase = view.rig.phase
				scene._physics_process(step)
				check(view.rig.phase==phase,"freeze pose")
	check(scene.preview==null and not scene.dash_requested and hero.visible and hero.position==origin and scene.camera.size==size and is_equal_approx(scene.camera.rotation.x,pitch) and not fight.started,"resume room")
	for form in hero.rig.HEROES:
		hero.rig.setup(form)
		var bones: Skeleton3D = hero.rig.skeleton
		var arm := bones.find_bone("Arm1")
		var boot := bones.find_bone("Boot1")
		hero.rig.phase = 0.0
		hero.rig.pose(0.605,0.2)
		if form.begins_with("Aether"):
			var initial_y = hero.rig.model.position.y
			hero.rig.pose(0.0,0.2)
			check(boot==-1 and arm>=0 and bones.find_bone("Mist")>=0 and not is_equal_approx(initial_y,hero.rig.model.position.y),form+" hovering")
			continue
		if form.begins_with("Shark"):
			var tip := bones.find_bone("Wave7")
			check(boot==-1 and tip>=0 and bones.find_bone("Boot-1")==-1,form+" tail instead of boots")
			var before := bones.get_bone_pose_position(tip)
			hero.rig.pose(.91,.18)
			check(before.distance_to(bones.get_bone_pose_position(tip))>.1,form+" travelling tail")
			continue
		var swing := bones.get_bone_pose_rotation(arm)*Vector3.DOWN
		var step_dir := bones.get_bone_pose_rotation(boot)*Vector3.DOWN
		check(swing.z*step_dir.z<0,form+" opposite swing")
		for i in 10:
			hero.rig.pose(0.0,step)
		check(hero.rig.stride==0 and bones.get_bone_pose_position(boot).is_equal_approx(bones.get_bone_rest(boot).origin),form+" planted stance")
	hero.rig.setup("Rogue")
	for i in 12:
		hero.walk(step,Vector3.RIGHT*hero.speed,Vector3.LEFT)
		await tree.physics_frame
	check(hero.rig.lean.x>0.08 and hero.facing==Vector3.LEFT,"lean follows travel while aiming back")
	for i in 24:
		hero.walk(step,Vector3.ZERO,Vector3.LEFT)
		await tree.physics_frame
	check(hero.rig.lean.is_zero_approx(),"lean settles")
	hero.position = scene.world(Vector2(801,263))
	for i in 40:
		hero.walk(step,Vector3.RIGHT*6,Vector3.RIGHT)
		await tree.physics_frame
	check(scene.screen(hero.position).x < 882 and scene.screen(hero.position).x>835,"east collision")
	hero.position = origin
	fight.web(origin)
	fight.tick(step,Vector3.RIGHT,Vector3.ZERO,false)
	check(hero.slow>0,"web slows")
	fight.tick(step,Vector3.RIGHT,Vector3.ZERO,true)
	var phase_before = hero.rig.phase
	var dash_before = hero.dash
	press(scene, KEY_F2)
	check(hero.rig.kind=="Undead" and is_equal_approx(hero.rig.phase,phase_before) and hero.dash==dash_before,"switch during dash")
	check(hero.slow<=0 and hero.dash>0 and not hero.hit(1,Vector3.ZERO),"dash and immunity")
	for i in 24:
		fight.tick(step,Vector3.LEFT,Vector3.ZERO,false)
		await tree.physics_frame
	check(hero.dash<=0 and hero.dash_cd>0,"dash cooldown")
	for i in 1800:
		if fight.outcome != "":
			break
		var aim := Vector3.ZERO
		var move := Vector3.ZERO
		if fight.foes.is_empty():
			move = hero.position.direction_to(scene.world(scene.EXIT))
		else:
			var best := INF
			for foe in fight.foes:
				var dist: float = hero.position.distance_to(foe.position)
				if dist < best:
					best = dist
					aim = hero.position.direction_to(foe.position+foe.velocity*dist/15.5)
		fight.tick(step,move,aim,false)
		await tree.physics_frame
	print("simulation ",fight.time," hp ",hero.hp," kills ",fight.kills)
	check(fight.kills==4 and scene.backdrop.cleared,"combat and unlock")
	check(fight.outcome=="won","exit")
	fight.outcome = ""
	hero.invulnerable = 0
	hero.hit(99,Vector3.ZERO)
	fight.tick(step,Vector3.ZERO,Vector3.ZERO,false)
	check(fight.outcome=="lost","defeat takes precedence")
	press(scene,KEY_2)
	check(scene.fight.mode==2 and scene.fight.foes.size()==9 and scene.hero.rig.kind=="Undead","select brood and keep form")
	press(scene,KEY_3)
	check(scene.fight.mode==3 and scene.fight.foes.size()==8,"select swarm")
	press(scene,KEY_0)
	fight = scene.fight
	var seen := -1
	for i in 3600:
		if fight.wave!=seen:
			seen = fight.wave
			print("wave ",seen+1," hp ",scene.hero.hp," kills ",fight.kills)
			check(fight.foes.size()==fight.Waves.COUNTS[seen] and not scene.backdrop.cleared,"wave size and lock")
			if seen>0:
				for f in fight.foes:
					check(f.position.distance_to(scene.hero.position)>=3.49,"spawn safe")
		if fight.outcome!="":
			break
		preload("res://tests/pilot.gd").tick(scene,step)
		await tree.physics_frame
	print("marathon ",fight.outcome," hp ",scene.hero.hp," time ",fight.time," kills ",fight.kills)
	check(fight.kills==21 and fight.outcome=="won","three waves and north exit")
	await preload("res://tests/chase.gd").run(scene,self)
	await preload("res://tests/flight_check.gd").run(scene,self)
	await preload("res://tests/hybrid_check.gd").run(scene,self)
	await preload("res://tests/ancestry_check.gd").run(scene,self)
	await preload("res://tests/h3.gd").run(scene,self)
	await preload("res://tests/infusion_check.gd").run(scene,self)
	await preload("res://tests/relic_check.gd").run(scene,self)
	await preload("res://tests/descent_check.gd").run(scene,self)
	print("H6_TESTS ",failures)
	print("H5_TESTS ",failures)
	print("H4_TESTS ",failures)
	print("H3_TESTS ",failures)
	print("ENGINE003_TESTS ",failures)
	print("ENGINE002_TESTS ",failures)
	var region=load("res://tests/goldvale.gd").new()
	failures+=await region.run(tree)
	tree.quit(1 if failures>0 else 0)

func check_anchor(offset):
	if not is_finite(offset) or abs(offset)>0.015:
		failures += 1
		push_error("root displacement")
