extends RefCounted
const M = preload("res://src/infusion.gd")
const Art = preload("res://src/element_art.gd")
const STEP := 1./60.
const STILL := Vector3.ZERO

static func hit(f,mask: int,victim=null):
	var target = f.foes[0] if victim==null else victim
	target.invulnerable = 0.
	f.mix.selected = mask
	f.shoot(f.hero,Vector3.LEFT)
	f.mix.apply_hit(f,target,f.shots.pop_back())

static func run(scene,suite):
	scene.restart(1)
	suite.press(scene,KEY_B)
	suite.press(scene,KEY_1)
	suite.press(scene,KEY_2)
	scene._physics_process(.5)
	suite.check(scene.mixing and not scene.fight.started and scene.fight.mix.clock==0. and scene.fight.mix.selected==3,"B isolates number keys and clocks")
	suite.press(scene,KEY_F8)
	var f = scene.fight
	suite.check(f.practice and f.mix.selected==3 and f.foes.size()==3 and not scene.mixing,"range carries recipe")
	await scene.get_tree().physics_frame
	for j in 24:
		f.tick(STEP,STILL,Vector3.LEFT if j==0 else STILL,false)
		if j==1:
			f.mix.selected = 0
		await scene.get_tree().physics_frame
	suite.check(is_equal_approx(f.foes[0].hp,28.65) and f.mix.last==0,"real cast and collision retain launch recipe")
	var when: float = f.mix.clock
	suite.press(scene,KEY_B)
	scene._physics_process(2.)
	suite.check(f.mix.clock==when,"mixing pauses all status time")
	suite.press(scene,KEY_ESCAPE)
	suite.press(scene,KEY_F8)
	suite.check(not scene.fight.practice and scene.fight.foes.size()==4 and scene.fight.mix.events.is_empty(),"return to live encounter")
	suite.press(scene,KEY_E)
	suite.press(scene,KEY_E)
	suite.press(scene,KEY_I)
	suite.check(scene.fight.mix.selected==M.FIRE,"IT-002 adds burn")
	suite.press(scene,KEY_E)
	suite.press(scene,KEY_I)
	suite.check(scene.fight.mix.selected==3 and scene.sets.active==0,"IT-001 combines independently of form")
	suite.press(scene,KEY_R)
	suite.check(scene.fight.mix.selected==0 and not scene.sets.enabled,"R clears items")
	for mask in 32:
		scene.restart(1,true)
		f = scene.fight
		for col in Art.bits(mask):
			f.mix.equip(M.ITEMS[col])
		suite.check(mask==f.mix.selected,"item mask "+str(mask))
		var shot_mask := 0
		for j in 5:
			if mask & (1<<(4-j)):
				shot_mask |= 1<<(4-j)
		hit(f,shot_mask)
		var expected := -1
		for j in 8:
			if (mask & M.PAIRS[j]) == M.PAIRS[j]:
				expected = j
				break
		suite.check(f.mix.last==expected and f.mix.triggers==int(expected!=-1),"one priority reaction "+str(mask))
		var first: int = f.mix.triggers
		hit(f,mask)
		suite.check(f.mix.triggers==first,"same timestamp lock "+str(mask))
		f.mix.tick(f,5.)
		suite.check(f.mix.triggers==first and f.mix.events.size()<=48,"no proc recursion "+str(mask))
		await scene.get_tree().physics_frame
	for k in 10:
		scene.restart(1,true)
		f = scene.fight
		var target = f.foes[0]
		var other = f.foes[1]
		hit(f,M.PAIRS[k])
		var alive: int = target.marks.mask(0.)
		match k:
			0: suite.check(alive==M.FIRE and is_equal_approx(target.hp,28.65),"RX01 consumes chill")
			1: suite.check(alive==M.FIRE and other.hp==29.75 and f.foes[2].hp==29.75,"RX02 two neighbors")
			2:
				suite.check(alive==0 and f.mix.movement(target)==0.,"RX07 root")
				f.mix.tick(f,1.)
				suite.check(f.mix.movement(target)==1.,"root expires")
			3: suite.check(alive==M.FIRE and is_equal_approx(target.hp,28.7),"RX08 spends curse")
			4,5,6,7:
				suite.check(is_equal_approx(other.hp,29.62 if k==6 else 29.70) and other.marks.mask(0.)==(M.PAIRS[k]^M.BOMB),"blast transfers "+str(k))
			8,9: suite.check(alive==M.PAIRS[k] and f.mix.last==-1,"coexist without proc "+str(k))
	for order in [[1,2],[2,1]]:
		scene.restart(1,true)
		f = scene.fight
		hit(f,order[0])
		f.mix.tick(f,.3)
		hit(f,order[1])
		suite.check(f.mix.last==0,"symmetric fire-ice "+str(order))
		f.mix.tick(f,1.99)
		hit(f,3)
		suite.check(f.mix.triggers==1,"reaction shared lock")
		f.mix.tick(f,.51)
		hit(f,3)
		suite.check(f.mix.triggers==2,"reaction rearmed")
	for hz in [30,60,120]:
		scene.restart(1,true)
		f = scene.fight
		hit(f,M.FIRE)
		for j in hz*3:
			f.mix.tick(f,1./hz)
		suite.check(is_equal_approx(f.foes[0].hp,28.70) and f.foes[0].marks.mask(f.mix.clock)==0,"final fire tick "+str(hz))
		hit(f,M.VENOM)
		for j in hz*4:
			f.mix.tick(f,1./hz)
		suite.check(is_equal_approx(f.foes[0].hp,27.50) and f.foes[0].marks.doses.is_empty(),"final poison tick "+str(hz))
	scene.restart(1,true)
	f = scene.fight
	hit(f,1)
	f.mix.tick(f,.6)
	hit(f,1)
	f.mix.tick(f,.4)
	suite.check(is_equal_approx(f.foes[0].hp,27.9),"refresh preserves tick")
	hit(f,M.ICE,f.foes[1])
	suite.check(f.mix.movement(f.foes[1])==.8 and f.mix.movement(f.foes[0])==1.,"movement per enemy")
	hit(f,M.HEX,f.foes[2])
	hit(f,0,f.foes[2])
	suite.check(is_equal_approx(f.foes[2].hp,27.92),"curse only boosts following stone")
	scene.restart(1,true)
	f = scene.fight
	for i in 4:
		hit(f,M.VENOM)
		hit(f,M.VENOM)
		f.mix.tick(f,1.)
	suite.check(f.foes[0].marks.doses.size()==3,"poison cap and ICD")
	scene.restart(1,true)
	f = scene.fight
	f.foes[1].position = f.foes[0].position+Vector3.LEFT*2.61
	f.foes[2].position = f.foes[0].position+Vector3.RIGHT*2.6
	hit(f,M.BOMB)
	hit(f,M.BOMB)
	suite.check(f.foes[1].hp==30 and is_equal_approx(f.foes[2].hp,29.70),"blast radius and cooldown")
	f.mix.tick(f,1.25)
	hit(f,M.BOMB)
	suite.check(is_equal_approx(f.foes[2].hp,29.4),"blast rearmed")
	f.foes[2].position += Vector3.RIGHT
	hit(f,M.FIRE|M.VENOM)
	suite.check(f.mix.last==-1 and f.foes[0].marks.doses.size()==1,"spores retain dose without neighbors")
	scene.restart(1,true)
	f = scene.fight
	f.foes[0].hp = 1.1
	hit(f,M.FIRE)
	f.mix.tick(f,4.)
	suite.check(f.kills==1 and f.wave_kills==1 and f.foes.size()==2,"DoT credits exactly one kill")
	f.foes[0].hp = 1.
	hit(f,3)
	suite.check(f.kills==2 and f.mix.triggers==0,"lethal impact skips reaction")
	f.mix.selected = 31
	f.shoot(f.hero,Vector3.LEFT,true)
	f.shoot(f.foes[0],Vector3.RIGHT)
	suite.check(f.shots.all(func(s):return not s.has("mods")),"no inheritance by skill or hostile")
	scene.restart(1)
	suite.press(scene,KEY_B)
	suite.press(scene,KEY_4)
	suite.press(scene,KEY_5)
	suite.press(scene,KEY_F7)
	f = scene.fight
	suite.check(f.veteran and not f.practice and f.mix.selected==24 and not scene.mixing,"F7 keeps selection")
	suite.check(is_equal_approx(f.foes[0].hp,18.2) and is_equal_approx(f.foes[1].life_cap,10.1),"veteran full HP at spawn")
	suite.press(scene,KEY_3)
	f = scene.fight
	suite.check(f.veteran and f.foes.size()==8 and is_equal_approx(f.foes[0].hp,5.05),"veteran swarm")
	suite.press(scene,KEY_F7)
	suite.check(not scene.fight.veteran and scene.fight.foes[0].hp==2,"classic restored")
	scene.restart(1,true)
	f = scene.fight
	hit(f,M.ALL)
	suite.check(f.mix.triggers==1 and f.mix.last==0 and f.foes[1].marks==null,"primary pair blocks competing blast transfer")
	var base: float = f.foes[0].hp
	f.mix.tick(f,.4)
	f.mix.apply_hit(f,f.foes[0],{"mods":M.ALL,"damage":1,"vel":Vector3.RIGHT})
	suite.check(f.foes[0].hp==base and f.mix.triggers==1,"rejected hit cannot proc")
	scene.restart(1,true)
	f = scene.fight
	hit(f,M.VENOM)
	f.mix.tick(f,.9)
	hit(f,M.VENOM)
	suite.check(f.foes[0].marks.doses.size()==1,"poison minimum interval")
	f.mix.tick(f,.1)
	hit(f,M.VENOM)
	f.mix.tick(f,3.)
	suite.check(f.foes[0].marks.doses.size()==1,"independent dose expiry")
	f.mix.tick(f,1.)
	suite.check(f.foes[0].marks.doses.is_empty() and is_equal_approx(f.foes[0].hp,26.6),"poison total over two staggered doses")
	scene.restart(1)
	f = scene.fight
	var trials := 2000
	var count := 0
	f.foes[0].hp = 10000
	for i in trials:
		hit(f,M.VENOM)
		if not f.foes[0].marks.doses.is_empty():
			count += 1
		f.mix.tick(f,4.01)
	suite.check(count>330 and count<470,"seeded ordinary poison %d/2000"%count)
	scene.restart(1)
	var enemy = scene.fight.foes[1]
	enemy.hp = 10.
	hit(scene.fight,M.BOMB,enemy)
	suite.check(enemy.hp<9 and scene.fight.mix.events.size()>0,"flying enemy status FX")
	suite.press(scene,KEY_F6)
	suite.check(scene.fight.mix.events.size()>0,"F6 preserves status timeline")
	scene.restart(0)
