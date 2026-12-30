extends RefCounted

static func run(scene,suite):
	var book := preload("res://src/sets.gd").new()
	suite.check(not book.receive("IT-011","equip"),"no economy outside sandbox")
	book.enabled = true
	for op in ["start","offer","discard"]:
		suite.check(not book.receive("IT-011",op),"exclude "+op)
	suite.check(not book.receive("IT-999","equip"),"exclude foreign item")
	for index in range(1,10):
		var ids = book.MEMBERS[index]
		for j in 4:
			suite.check(book.receive(ids[j],"extract" if j==1 else "equip") and book.count(index)==j+1,"distinct %d/%d"%[index,j+1])
			suite.check(not book.receive(ids[j],"equip"),"duplicate "+ids[j])
			suite.check(book.active==(0 if j<2 and index==1 else 1),"first auto only")
	suite.check(not book.select(2,false) and book.select(2,true),"safe changes only")
	var copy := book.snapshot()
	book.restore(copy)
	suite.check(book.snapshot()==copy and book.count(1)==4,"roundtrip preserves resonances")
	scene.restart(0)
	suite.press(scene,KEY_F4)
	suite.press(scene,KEY_V)
	var view = scene.preview
	for i in 11:
		view.select(i*2-view.index)
		for j in range(1,10):
			view.transform_to(j)
			view.advance(.04)
			for unit in [view.rig,view.partner]:
				suite.check(unit.wardrobe.pieces.all(func(m):return not m.visible),"staged "+unit.kind+str(j))
			for k in 8:
				view.rig.rotation.y = TAU*k/8.
				view.advance(.135)
			for unit in [view.rig,view.partner]:
				var w = unit.wardrobe
				suite.check(w.form==j and w.pieces.size()==5 and w.pieces.all(func(m):return m.mesh!=null and m.visible and m.transform.is_finite() and m.transform.basis.determinant()>.001),"fit "+unit.kind+" set "+str(j))
				suite.check(w.pieces[4].mesh==w.cache["S%d_Head"%j] and unit.skeleton.get_child_count()<9,"no stale gear "+unit.kind)
		suite.press(scene,KEY_C)
		suite.press(scene,KEY_Q)
		suite.press(scene,KEY_Z)
		scene._physics_process(.1*Engine.time_scale)
		suite.check(view.rig.wardrobe.form==0 and (view.rig.race=="Aether" or absf(view.age-.035)<.001),"slow preview "+view.rig.race)
		suite.press(scene,KEY_Z)
		suite.press(scene,KEY_F6)
		for j in 5:
			view.advance(.11)
			await scene.get_tree().physics_frame
	suite.press(scene,KEY_ESCAPE)
	if not scene.drawn:
		scene.toggle_style()
	scene.hero.rig.setup("Rogue")
	scene.restart(1)
	var h = scene.hero
	var f = scene.fight
	var p = f.power
	suite.press(scene,KEY_E)
	for i in 3:
		suite.press(scene,KEY_I)
	suite.check(scene.sets.active==1 and h.rig.wardrobe.form==1 and h.hp==7 and not f.started,"demo unlock")
	var prey = f.foes[2]
	prey.position = h.position+Vector3.BACK*2.
	suite.press(scene,KEY_Q)
	suite.check(p.pending and not p.diverted(prey),"before placement")
	p.tick(h,.24)
	suite.check(p.diverted(prey) and f.flight.clear_floor(scene,p.center),"lure live")
	var cd: float = p.recovery
	suite.press(scene,KEY_E)
	for i in 3:
		suite.press(scene,KEY_I)
	suite.press(scene,KEY_T)
	suite.check(h.rig.wardrobe.form==1 and p.recovery==cd and h.hp==7,"no swap or recharge in combat")
	for j in 4:
		p.absorb(f)
		p.tick(h,.33)
	suite.check(not p.diverted(prey) and p.decoy_hp==0,"destroyed decoy")
	p.tick(h,11.)
	h.position = scene.world(Vector2(84,146))
	p.use(f)
	p.tick(h,.25)
	suite.check(f.flight.clear_floor(scene,p.center),"legal lure at wall")
	p.tick(h,4.1)
	suite.check(not p.diverted(prey) and p.decoy_hp==0,"expiry")
	for d in [3.34,3.36,4.74,4.75,4.76]:
		scene.restart(1)
		h = scene.hero
		h.rig.setup("Tauren")
		f = scene.fight
		p = f.power
		prey = f.foes[2]
		prey.position = h.position+Vector3.LEFT*d
		prey.hp = 5
		p.use(f)
		p.tick(h,.28)
		suite.check(prey.hp==5 and prey.recoil.is_zero_approx(),"no early stomp")
		p.tick(h,.02)
		suite.check(prey.hp==(3 if d<=3.35 else 5) and (prey.recoil.length()>8)==(d<=4.75),"shock %.2f"%d)
	scene.restart(1)
	h = scene.hero
	h.rig.setup("SharkF")
	f = scene.fight
	p = f.power
	prey = f.foes[2]
	prey.hp = 8
	prey.position = h.position+Vector3.LEFT
	h.hp = 3
	p.use(f)
	p.tick(h,.31)
	suite.check(prey.hp==8,"sector not reached")
	for i in 60:
		p.tick(h,1./60)
		prey.invulnerable = 0.
	suite.check(prey.hp==6 and h.hp==4,"one sector one heal")
	h.rig.setup("Undead")
	p.tick(h,12.)
	p.use(f)
	p.tick(h,.14)
	suite.check(not f.strike(h,1,Vector3.ZERO) and p.flinch>0,"shield response")
	p.tick(h,2.)
	suite.check(f.strike(h,1,Vector3.ZERO),"shield expires")
	h.hp = 0
	f.tick(.016,Vector3.ZERO,Vector3.ZERO,false)
	suite.check(f.outcome=="lost" and p.source=="" and h.rig.wardrobe.form==0,"death cleanup")
	# Real controller, active sets, all eight grounded/airborne directions.
	scene.restart(1)
	h = scene.hero
	for form in h.rig.HEROES:
		h.rig.setup(form)
		scene.fight.flight.select(scene)
		h.set_style(scene.drawn)
		for index in range(1,10):
			h.rig.dress(index,false)
			for k in 8:
				h.position = Vector3.ZERO
				var direction := Vector3.BACK.rotated(Vector3.UP,k*PI/4.)
				h.walk(1./60,direction*4.,direction)
				var intact: bool = h.rig.wardrobe.pieces.all(func(m):return m.visible and m.global_transform.is_finite())
				suite.check(intact and h.position.dot(direction)>.02 and h.radius==.36 and h.collision_mask==(1 if form.begins_with("Aether") else 9),"direction "+form+" %d/%d"%[index,k])
		await scene.get_tree().physics_frame
	h.rig.setup("Rogue")
	scene.restart(1)
	f = scene.fight
	h = scene.hero
	p = f.power
	p.use(f)
	p.tick(h,.25)
	var ranged = f.foes[1]
	ranged.position = p.center+Vector3.RIGHT*2.
	ranged.cooldown = 0.
	f.enemy_step(ranged,.016)
	suite.check(f.shots.back().vel.normalized().dot(Vector3.LEFT)>.99,"fly aims at decoy")
	p.tick(h,4.2)
	ranged.cooldown = 0.
	var aim: Vector3 = ranged.position.direction_to(h.position)
	f.enemy_step(ranged,.016)
	suite.check(f.shots.back().vel.normalized().dot(aim)>.99,"fly retargets hero")
	p.tick(h,12.)
	p.use(f)
	suite.press(scene,KEY_F2)
	p.tick(h,.4)
	suite.check(p.decoy_hp==0 and p.recovery>0,"cancel before placement")
	h.rig.setup("Demon")
	scene.restart(1)
	suite.press(scene,KEY_E)
	suite.check(not scene.fight.flight.airborne and not scene.fight.power.pending,"E cannot fly")
	suite.press(scene,KEY_Q)
	for j in 10:
		scene.fight.control(1./60,Vector3.ZERO,Vector3.ZERO,false)
	var left: float = scene.fight.flight.remaining
	for j in 3:
		suite.press(scene,KEY_I)
	suite.check(scene.hero.rig.wardrobe.form==1 and scene.fight.flight.remaining==left and scene.hero.collision_mask==1,"first set in flight")
	scene.restart(1)
	suite.check(not scene.sets.enabled and scene.sets.acquired.is_empty() and not scene.hero.rig.wardrobe.form,"restart clears demo")
