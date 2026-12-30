extends RefCounted

const STEP := 1.0/60
static func run(scene, suite):
	scene.restart(1)
	var h = scene.hero
	var fight = scene.fight
	var fly = fight.flight
	var jar: Vector3 = scene.props[3][0]
	var tree = scene.get_tree()
	h.rig.setup("Demon")
	fly.select(scene)
	h.position = jar+Vector3.LEFT*1.6
	await tree.physics_frame
	for i in 28:
		fight.control(STEP,Vector3.RIGHT,Vector3.ZERO,false)
	suite.check(h.position.x<jar.x-.95 and not fly.airborne,"folded wings respect pottery")
	suite.press(scene,KEY_F4)
	suite.press(scene,KEY_Q)
	for i in 30:
		scene._physics_process(STEP)
	suite.check(scene.preview.rig.lift==1 and not fly.airborne and fly.cooldown==0,"preview flight uses no ability")
	suite.press(scene,KEY_ESCAPE)
	suite.press(scene,KEY_Q)
	for j in 9:
		fight.control(STEP,Vector3.ZERO,Vector3.ZERO,false)
	suite.check(fly.airborne and h.collision_mask==1,"lift off")
	suite.press(scene,KEY_P)
	scene._physics_process(.3)
	suite.check(fly.remaining==4,"freeze flight on pause")
	suite.press(scene,KEY_P)
	fight.web(h.position)
	fight.tick(STEP,Vector3.RIGHT,Vector3.ZERO,false)
	suite.check(h.slow<=0,"cross floor web")
	for i in 31:
		fight.control(STEP,Vector3.RIGHT,Vector3.ZERO,false)
	suite.check(h.position.x>jar.x+1.05 and h.rig.position.y>.8,"cross pottery on wings")
	var left = fly.remaining
	suite.press(scene,KEY_G)
	suite.press(scene,KEY_Q)
	suite.check(h.rig.kind=="DemonF" and fly.remaining==left,"cannot refresh by toggling or spamming Q")
	h.position = jar
	for i in 207:
		fight.control(STEP,Vector3.ZERO,Vector3.ZERO,false)
	suite.check(fly.airborne,"still airborne just before timeout")
	fight.control(STEP,Vector3.ZERO,Vector3.ZERO,false)
	suite.check(not fly.airborne and fly.clear_floor(scene,h.position) and h.position.distance_to(jar)<1.2 and h.collision_mask==9,"land beside jar after four seconds")
	suite.press(scene,KEY_Q)
	suite.check(not fly.airborne and fly.cooldown==10,"recovery lock")
	for i in 599:
		fight.control(STEP,Vector3.ZERO,Vector3.ZERO,false)
	suite.press(scene,KEY_Q)
	suite.check(not fight.power.pending and fly.cooldown>0,"last tick of wings lock")
	fight.control(STEP,Vector3.ZERO,Vector3.ZERO,false)
	suite.press(scene,KEY_Q)
	for j in 9:
		fight.control(STEP,Vector3.ZERO,Vector3.ZERO,false)
	suite.check(fly.airborne,"wings ready after ten seconds")
	for prop in scene.props:
		h.position = prop[0]
		var point: Vector3 = fly.floor_point(scene,h.position)
		suite.check(fly.clear_floor(scene,point) and point.distance_to(h.position)<1.23,"safe landing near "+str(h.position))
	h.position = jar
	suite.press(scene,KEY_F2)
	suite.check(h.rig.kind=="StagF" and not fly.airborne and fly.clear_floor(scene,h.position),"changing to walker lands safely")
	suite.press(scene,KEY_F2)
	suite.press(scene,KEY_F2)
	suite.check(h.rig.kind=="AetherF" and fly.airborne,"passive without input")
	h.position = jar
	await tree.physics_frame
	fight.shoot(h,Vector3.RIGHT)
	fight.advance_shots(STEP)
	suite.check(fight.shots.size()==1,"stone clears jar from above")
	fight.shots.clear()
	fight.shots.append({"pos":jar+Vector3.LEFT*.55,"vel":Vector3.RIGHT*16,"kind":"BlueFly","life":1.0})
	fight.advance_shots(STEP)
	suite.check(h.hp==6,"vulnerable to aimed shots over jar")
	for i in 560:
		fight.control(STEP,Vector3.RIGHT,Vector3.ZERO,false)
	suite.check(fly.airborne and scene.screen(h.position).x>870 and scene.screen(h.position).x<882,"permanent flight stops at room wall")
	suite.press(scene,KEY_G)
	scene.restart(2)
	suite.check(scene.hero.rig.kind=="Aether" and scene.fight.flight.airborne,"passive survives restart")
	suite.press(scene,KEY_F2)
	suite.check(scene.hero.rig.kind=="Rogue" and not scene.fight.flight.airborne and scene.hero.collision_mask==9,"ground restored")
