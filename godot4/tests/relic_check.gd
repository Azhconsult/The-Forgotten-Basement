extends RefCounted
const R = preload("res://src/relics.gd")
const M = preload("res://src/infusion.gd")
const DT := 1./60.

static func run(room,suite):
	room.restart(0)
	var tree = room.get_tree()
	suite.press(room,KEY_N)
	for key in [KEY_1,KEY_2,KEY_3,KEY_4,KEY_5,KEY_6,KEY_7,KEY_8,KEY_9,KEY_Q,KEY_W,KEY_E]:
		suite.press(room,key)
	var f = room.fight
	room._physics_process(2.)
	suite.check(room.inventory and room.mixing and f.gear.mask==4095 and not f.started and not room.sets.enabled,"N isolates controls and set progress")
	suite.check(room.hero.hp==7 and room.hero.max_hp==8,"IT-012 empty heart")
	suite.press(room,KEY_TAB)
	suite.press(room,KEY_1)
	suite.press(room,KEY_F8)
	f = room.fight
	suite.check(f.practice and f.mix.selected==1 and f.gear.mask==4095 and room.hero.hp==7,"F8 restores gear without free healing")
	var g = f.gear
	var h = room.hero
	h.hp = 8
	g.set_items(0,h)
	g.equip("IT-012",h)
	g.equip("IT-012",h)
	suite.check(h.hp==7 and h.max_hp==8,"vest cannot bank extra health")
	var valid := true
	for bits in 4096:
		g.set_items(bits,h)
		valid = valid and is_equal_approx(g.damage,1.+.05*((bits&1)+((bits>>4)&1)))
		valid = valid and is_equal_approx(g.rate,1.+.05*((bits>>1)&1)+.06*((bits>>5)&1))
		valid = valid and h.max_hp==7+((bits>>3)&1) and is_equal_approx(g.stride,1.+.05*((bits>>2)&1))
		valid = valid and is_equal_approx(g.speed,R.SPEED*(1.+.08*((bits>>6)&1))) and is_equal_approx(g.reach,R.REACH*(1.+.08*((bits>>7)&1)))
	suite.check(valid,"4096 gear masks independently resolved")
	for race in 22:
		if race>0:
			suite.press(room,KEY_G if race%2 else KEY_F2)
		f.shoot(h,Vector3.LEFT)
		var s = f.shots.pop_back()
		suite.check(s.path==3840 and s.mods==1 and is_equal_approx(s.damage,1.1) and is_equal_approx(s.vel.length()*s.life,41.85),"snapshot "+h.rig.kind)
	f.shoot(h,Vector3.LEFT,true)
	suite.check(f.shots.pop_back().damage==1 and h.cooldown==.21,"no changes to moon")
	f.shoot(f.foes[0],Vector3.RIGHT)
	suite.check(f.shots.pop_back().vel.length()==6.25,"no hostile bonuses")
	suite.press(room,KEY_R)
	suite.check(room.fight.gear.mask==0 and room.hero.max_hp==7,"reset clears gear")
	suite.press(room,KEY_E)
	suite.press(room,KEY_I)
	suite.press(room,KEY_I)
	suite.check(room.fight.gear.mask==12 and room.sets.count(1)==2,"real set grants carry boots and vest")
	for hz in [30,60,120]:
		room.restart(1,true)
		f = room.fight
		f.gear.set_items(R.SPLIT|R.PIERCE|17,room.hero)
		f.mix.selected = 3
		var a = f.foes[0]
		var b = f.foes[1]
		var c = f.foes[2]
		b.position = a.position+Vector3.LEFT*2.
		c.position = a.position+Vector3.LEFT*4.
		await tree.physics_frame
		f.shoot(room.hero,Vector3.LEFT)
		f.gear.set_items(0,room.hero)
		var shards := 0
		for i in hz:
			f.advance_shots(1./hz)
			a.invulnerable = 0.
			b.invulnerable = 0.
			for s in f.shots:
				if s.has("shard") and not s.has("seen"):
					s.seen = true
					shards += 1
					suite.check(s.path==0 and s.mods==3 and is_equal_approx(s.damage,.22) and s.excluded.has(a.get_rid()),"split budget and exclusion")
		suite.check(shards==2 and f.mix.triggers==2 and is_equal_approx(a.hp,28.55) and is_equal_approx(b.hp,28.55) and c.hp==30,"pierce exactly two, split once "+str(hz))
		room.restart(1,true)
		f = room.fight
		f.gear.set_items(R.BOUNCE|R.PIERCE,room.hero)
		await tree.physics_frame
		f.shoot(room.hero,Vector3.LEFT)
		for i in int(hz*2.4):
			f.advance_shots(1./hz)
			if i==hz:
				suite.check(f.shots.size()==1 and f.shots[0].vel.x>0 and f.shots[0].path==0 and f.shots[0].life<1.51,"reflected at wall without reset")
			f.foes[0].invulnerable = 0.
		suite.check(f.foes[0].hp==29 and f.shots.is_empty(),"one wall bounce, cannot hit again "+str(hz))
	room.restart(1,true)
	f = room.fight
	f.gear.set_items(R.SEEK,room.hero)
	await tree.physics_frame
	f.shoot(room.hero,Vector3.LEFT.rotated(Vector3.UP,.35))
	var shot = f.shots[0]
	var start: Vector3 = shot.vel
	f.advance_shots(DT)
	suite.check(is_equal_approx(start.angle_to(shot.vel),PI/120.),"bounded homing")
	f.shots.clear()
	f.shoot(room.hero,Vector3.RIGHT)
	f.advance_shots(DT)
	suite.check(f.shots[0].vel.is_equal_approx(Vector3.RIGHT*15.5),"no reverse acquisition")
	f.shots.clear()
	f.gear.set_items(R.SPLIT,room.hero)
	f.mix.selected = M.ALL
	f.shoot(room.hero,Vector3.LEFT)
	for i in 13:
		f.advance_shots(DT)
	suite.check(f.shots.size()==2 and f.shots.all(func(s):return s.mods==3 and s.path==0),"shards only carry burn and chill")
	if not f.shots.is_empty():
		f.mix.apply_hit(f,f.foes[1],f.shots[0])
		suite.check(f.mix.triggers==1 and f.foes[1].marks.mask(0.)==3,"no child reactions")
	room.restart(1,true)
	f = room.fight
	preload("res://tests/infusion_check.gd").hit(f,M.VENOM)
	suite.check(is_equal_approx(f.foes[0].hp,28.92),"venom initial dose")
	f.mix.tick(f,4.)
	suite.check(is_equal_approx(f.foes[0].hp,28.80),"same venom budget")
	for bits in [0,2,32,34]:
		room.restart(1,true)
		f = room.fight
		f.gear.set_items(bits,room.hero)
		for i in 600:
			f.control(DT,Vector3.ZERO,Vector3.LEFT,false)
		var expected: int = [47,50,51,53][[0,2,32,34].find(bits)]
		suite.check(absi(f.shots.size()-expected)<=1,"throws 10s "+str(bits)+" = "+str(f.shots.size()))
