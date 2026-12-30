extends RefCounted

static func run(scene, suite):
	scene.restart(0)
	var hero = scene.hero
	var fight = scene.fight
	var step := 1./60.
	suite.check(scene.drawn and hero.rig.visible and hero.paper==null,"hybrid default")
	for actor in fight.foes:
		var pieces: int = {"BlueFly":3,"Grub":5,"Weaver":1}[actor.kind]
		suite.check(actor.paper.visible and actor.paper.used==pieces and not actor.rig.visible,"layers "+actor.kind)
	# Keep legacy C09 donor checks isolated from the H3 rig.
	var donor = load("res://src/rogue_paper.gd").new()
	hero.add_child(donor)
	donor.hide()
	for d in 8:
		hero.walk(step,Vector3.LEFT,Vector3(sin(d*PI/4.),0,cos(d*PI/4.)))
		donor.paint(hero)
		suite.check(donor.direction==d and donor.used>=17,"independent aim "+str(d))
	fight.tick(step,Vector3.RIGHT,Vector3.LEFT,false)
	donor.paint(hero)
	suite.check(donor.release>.95 and hero.rig.stride>0 and donor.direction==6,"throw while running")
	donor.free()
	var state := [hero.position,hero.hp,hero.cooldown,hero.rig.phase,fight.time,fight.shots.duplicate(true)]
	suite.press(scene,KEY_P)
	suite.press(scene,KEY_F6)
	suite.check(not scene.drawn and hero.rig.visible and hero.paper==null and scene.paused,"switch during pause")
	suite.check(fight.foes.all(func(a):return a.rig.visible and not a.paper.visible),"all enemies switched")
	suite.press(scene,KEY_F6)
	suite.check(state==[hero.position,hero.hp,hero.cooldown,hero.rig.phase,fight.time,fight.shots],"same runner and shots")
	suite.press(scene,KEY_G)
	suite.check(hero.rig.kind=="RogueF" and hero.rig.visible,"human female rig")
	suite.press(scene,KEY_F2)
	suite.check(hero.rig.kind=="UndeadF" and hero.rig.visible and hero.paper==null,"GLB fallback")
	suite.press(scene,KEY_F4)
	scene.preview.select(-scene.preview.index)
	suite.press(scene,KEY_ENTER)
	suite.check(hero.rig.kind=="Rogue" and hero.rig.visible and hero.paper==null,"gallery equips human")
	suite.press(scene,KEY_F6)
	scene.restart(2)
	suite.check(scene.fight.foes.all(func(a):return a.rig.visible and not a.paper.visible),"restart remembers GLB")
	suite.press(scene,KEY_F6)
	scene.restart(0)
	fight = scene.fight
	var switches := 0
	var seen := -1
	for tick in 2200:
		if fight.wave!=seen:
			seen = fight.wave
			suite.check(fight.foes.all(func(a):return a.paper.visible==scene.drawn and a.rig.visible!=scene.drawn),"wave inherits style")
		if tick%107==0:
			suite.press(scene,KEY_F6)
			switches += 1
		preload("res://tests/pilot.gd").tick(scene,step)
		await scene.get_tree().physics_frame
		if fight.outcome!="":
			break
	suite.check(fight.kills==21 and fight.outcome=="won" and switches>=6,"F6 throughout three waves")
	print("ENGINE003_PLAY ",fight.outcome," hp ",scene.hero.hp," kills ",fight.kills," toggles ",switches)
