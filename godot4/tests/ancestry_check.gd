extends RefCounted

static func run(scene, suite):
	var step := 1./60.
	scene.restart(0)
	suite.press(scene,KEY_F4)
	suite.press(scene,KEY_V)
	var view = scene.preview
	for j in 11:
		view.advance(step)
		suite.check(view.partner.race==view.rig.race and view.partner.kind!=view.rig.kind and view.partner.position.x>0 and view.rig.position.x<0,"paired "+view.rig.race)
		suite.press(scene,KEY_RIGHT)
	suite.press(scene,KEY_G)
	var pick = view.rig.kind
	suite.press(scene,KEY_ENTER)
	suite.check(not scene.preview and scene.hero.rig.kind==pick and not scene.fight.started,"choose left and return")
	for form in scene.hero.rig.HEROES:
		scene.restart(1)
		var h = scene.hero
		var fight = scene.fight
		var p = fight.power
		h.rig.setup(form)
		h.set_style(scene.drawn)
		fight.flight.select(scene)
		h.hp = 4
		var target = fight.foes[2]
		target.position = h.position+Vector3.RIGHT*1.1
		target.hp = 2
		var fly = fight.foes[1]
		fly.position = h.position+Vector3.LEFT*1.1
		if h.rig.race=="Goblin":
			fight.shoot(fly,Vector3.RIGHT)
			fight.shoot(h,Vector3.RIGHT)
			fight.web(h.position)
		suite.press(scene,KEY_P)
		suite.press(scene,KEY_Q)
		suite.check(p.recovery==0 and not fight.started,form+" paused")
		suite.press(scene,KEY_P)
		suite.press(scene,KEY_Q)
		if h.rig.race=="Aether":
			suite.check(p.recovery==0 and fight.flight.airborne,form+" passive")
			continue
		suite.check(fight.started and p.recovery>0 and not p.use(fight),form+" cooldown")
		for i in ceili(p.WIND[h.rig.race]*60.):
			p.tick(h,step)
		match h.rig.race:
			"Rogue":
				suite.check(fight.shots.is_empty() and p.diverted(target) and p.decoy_hp==4,form+" decoy")
			"Elf":
				suite.check(fight.shots.size()==14 and fight.shots[0].vel.dot(fight.shots[7].vel)<0,form+" radial")
			"Orc":
				fight.shoot(h,Vector3.RIGHT)
				suite.check(fight.shots.back().damage==2,form+" double stones")
			"Undead":
				suite.check(not fight.strike(h,1,Vector3.RIGHT) and h.hp==4,form+" incorporeal")
			"Goblin":
				suite.check(fight.shots.size()==1 and fight.shots[0].kind=="Rogue" and fight.patches.is_empty(),form+" disarm")
			"Tauren":
				suite.check(fight.kills==1 and fly.hp==4 and target.recoil.length()>8,form+" ground shock")
			"Troll":
				suite.check(h.hp==5,form+" first pulse")
				p.tick(h,2.1)
				suite.check(h.hp==6,form+" second pulse")
			"Demon":
				suite.press(scene,KEY_Q)
				suite.check(fight.kills==0 and fly.hp==4 and fight.flight.airborne,form+" wings only")
			"Stag":
				fight.web(h.position)
				fight.tick(step,Vector3.BACK,Vector3.ZERO,false)
				suite.check(h.slow<=0 and h.velocity.length()>7,form+" forest path")
			"Shark":
				for i in 33:
					p.tick(h,step)
				suite.check(h.hp==5 and fight.kills==1 and fly.hp==2,form+" capped drain")
		var timer: float = p.recovery
		suite.press(scene,KEY_G)
		suite.press(scene,KEY_F6)
		suite.check(p.recovery==timer and not p.use(fight),form+" no recharge on sex or graphics")
		suite.press(scene,KEY_F2)
		suite.check(p.recovery==timer and p.duration==0.,form+" no transfer on race change")
		p.tick(h,15.)
		suite.check(p.recovery==0,form+" recovery ends")
		await scene.get_tree().physics_frame
