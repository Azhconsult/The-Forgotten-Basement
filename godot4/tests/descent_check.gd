extends RefCounted
const D = preload("res://src/descent.gd")
const Flight = preload("res://src/flight.gd")
const DT := 1./60.

static func run(scene,suite):
	scene.restart(0)
	suite.press(scene,KEY_F5)
	suite.check(scene.descent!=null and scene.descent.index==0 and scene.fight.foes.size()==4,"F5 enters a clean run")
	var original: String = scene.hero.rig.kind
	for k in [KEY_E,KEY_I,KEY_F2,KEY_G,KEY_F7,KEY_2,KEY_F8]:
		suite.press(scene,k)
	suite.check(scene.hero.rig.kind==original and scene.descent.owned.is_empty() and scene.sets.acquired.is_empty(),"no loadout or room cheats")
	suite.press(scene,KEY_N)
	scene._physics_process(.5)
	suite.check(scene.paused and scene.descent.screen_time==0.,"N pauses run")
	suite.press(scene,KEY_F8)
	suite.check(not scene.descent and scene.props.size()==5 and scene.fight.mode==0,"restore practice geometry")
	var tested := {}
	for number in [1532,1890]:
		scene.start_descent(number,number==1890)
		var f = scene.fight
		var d = scene.descent
		var seen := {}
		for i in 9:
			await scene.get_tree().physics_frame
			suite.check(d.index==i and scene.scenery.size()==2*scene.props.size() and not scene.backdrop.cleared,"chamber setup "+str(i))
			for enemy in f.foes:
				var clear: bool = enemy.position.distance_to(scene.hero.position)>3.
				for p in scene.props:
					var offset: Vector3 = (enemy.position-p[0]).abs()-p[2]
					if Vector2(maxf(offset.x,0.),maxf(offset.z,0.)).length()<enemy.radius:
						clear = false
				suite.check(clear,"spawn clear "+str(i)+" "+str(enemy.serial))
			suite.check(Flight.clear_floor(scene,scene.hero.position),"safe room entry")
			f.started = true
			if i%3==2:
				d.before(f,3.51)
				suite.check(d.alive() and f.shots.size()==5+2*d.depth(),"guardian volley")
			for actor in f.foes.duplicate():
				f.secondary(actor,150.)
			f.tick(DT,Vector3.ZERO,Vector3.ZERO,false)
			d.after(scene)
			if i<8:
				suite.check(d.choices.size()==3 and d.choices[0]!=d.choices[1] and d.choices[2] not in d.choices.slice(0,2),"three distinct choices")
				for id in d.choices:
					suite.check(not seen.has(id),"not yet owned "+id)
				var time: float = f.mix.clock
				scene._physics_process(.3)
				suite.check(f.mix.clock==time and f.outcome=="","reward pauses exit")
				var choice: String = d.choices[0]
				seen[choice] = true
				suite.press(scene,KEY_1)
				suite.press(scene,KEY_2)
				suite.check(d.owned.size()==i+1 and d.owned.back()==choice,"one reward")
			scene.hero.hp = 3
			f.power.recovery = 4.
			scene.hero.position = scene.world(scene.EXIT)
			scene._physics_process(DT)
			if i<8:
				var heal := (2 if d.hard else 4) if i%3==2 else (0 if d.hard else 1)
				suite.check(scene.hero.hp==3+heal and f.power.recovery>3.9,"healing schedule and recovery persist")
		suite.check(f.outcome=="won" and f.kills==52 and scene.sets.active==1 and d.owned.size()==8,"complete three floors with Guardian")
		suite.press(scene,KEY_R)
		suite.check(scene.descent.seed_value==number and scene.descent.owned.is_empty() and scene.hero.hp==7,"replay seed with empty pack")
		scene.hero.hp=0
		scene.fight.started = true
		scene._physics_process(DT)
		suite.check(scene.fight.outcome=="lost","death ends attempt")
		suite.press(scene,KEY_F8)
	for id in D.Gear.IDS+D.Mix.ITEMS+[D.BRACERS]:
		scene.start_descent(82)
		scene.descent.choices = [id]
		scene.descent.choose(scene,0)
		tested[id] = true
		suite.check(scene.fight.gear.mask!=0 or scene.fight.mix.selected!=0 or scene.fight.gear.damage>1.,"reward applied "+id)
	suite.check(tested.size()==18,"catalog count")
	scene.end_descent()
