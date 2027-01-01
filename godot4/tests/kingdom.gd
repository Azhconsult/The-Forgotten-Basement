extends SceneTree
# Campaign acceptance probes. No writes to the user's slot, no workshop commands.
const A=preload("res://kingdom/atlas.gd")
const Journal=preload("res://kingdom/journal.gd")
const Keys=preload("res://tests/check.gd")
var keys=Keys.new()
var checks=0
var failed=0
var w
var kinds={}
var dt=1./60.

var avoid=0
var links=0

func _initialize():
	call_deferred("run")

func expect(condition,label):
	checks+=1
	if not condition:
		print("FAIL ",label)
		failed+=1

func grid(z,avoid_mobs):
	var g=AStarGrid2D.new()
	g.region=Rect2i(-Vector2i(z.bounds)*2,Vector2i(z.bounds)*4+Vector2i.ONE)
	g.diagonal_mode=AStarGrid2D.DIAGONAL_MODE_NEVER
	g.update()
	for b in z.blocks:
		var r=b[0].grow(.38)
		g.fill_solid_region(Rect2i(Vector2i((r.position*2).ceil()),Vector2i((r.end*2).floor()-(r.position*2).ceil())+Vector2i.ONE).intersection(g.region))
	if avoid_mobs:
		for m in w.fight.foes:
			if not m.species: continue
			var home=Vector2(m.home.x,m.home.z)*2
			var radius=2*(m.aggro_radius+(.65 if m.species!=21 else 1.65))
			var span=ceili(radius)
			for i in range(-span,span+1):
				for j in range(-span,span+1):
					var p=Vector2i(home.round())+Vector2i(i,j)
					if g.region.has_point(p) and Vector2(p).distance_to(home)<radius: g.set_point_solid(p)
	return g

func survey(id):
	var z=w.district
	var g=grid(z,false)
	var passive=grid(z,true)
	var origin=Vector2i(z.doors.values()[0]*2)
	for obj in z.things:
		var point=Vector2i((obj.p*2).round())
		var ok=false
		for delta in [Vector2i.ZERO,Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT,Vector2i.RIGHT]:
			if not g.is_point_solid(point+delta) and not g.get_id_path(origin,point+delta).is_empty():
				ok=true
				break
		expect(ok,"footpath %d %s %s"%[id,obj.label,obj.p])
		if obj.key in ["coil","sprout","bloom","thorn","garden","satchel","paw","silk","detour","tools","tracks","manifest","cart","keepsake","scout","farmer","miner","rune"]:
			expect(not passive.get_id_path(origin,point).is_empty(),"safe approach "+obj.key)
		if obj.key=="door":
			if point!=origin:
				links+=1
				if not passive.get_id_path(origin,point).is_empty(): avoid+=1
			expect(z.clear(obj.p),"door clearance %d %s"%[id,obj.label])
	for m in w.fight.foes:
		var p=Vector2(m.home.x,m.home.z)
		expect(z.clear(p,m.radius),"spawn obstacle %d/%d"%[id,m.species])
		for obj in z.things:
			expect(p.distance_to(obj.p)>(m.aggro_radius+.2 if obj.key=="door" else .85),"spawn separation %d/%d %s"%[id,m.species,obj.label])
		if m.species:
			kinds[m.species]=true
			expect(m.aggro_radius>m.attack_range and m.leash_radius>m.aggro_radius and m.deaggro_delay>0,"ranges")
			m.lock=Vector3.RIGHT
			m.enter("wind",m.spec[8])
			m.timer=.001
			w.hero.position=m.position+Vector3.RIGHT
			w.fight.enemy_step(m,dt)
			expect(m.state=="attack","active %s"%m.species)
			for frac in [.1,.45,.8]:
				m.timer=m.total*(1-frac)
				w.fight.enemy_step(m,dt)
				m.paper.paint(m)
			m.timer=0.
			w.fight.enemy_step(m,dt)
			expect(m.state=="recover","rest %s"%m.species)
	w.hero.hp=7

func press(k):
	keys.press(w,k)

func goto_key(key):
	for obj in w.district.things:
		if obj.key==key:
			w.hero.position=w.district.place(obj.p)
			w.last_ground=obj.p
			press(KEY_F)
			if w.pages=="trade": press(KEY_ENTER)
			if w.pages=="trade": press(KEY_ESCAPE)
			return
	expect(false,"missing "+key)

func run():
	var host=load("res://kingdom/main.gd").new()
	# Tests also use the real host and portal. Test slot injected before the first visit.
	host.record=Journal.new()
	host.record.path="user://kingdom-test.save"
	host.record.data.seed=701
	root.add_child(host)
	host.set_process(false)
	w=host.level
	w.set_physics_process(false)
	await physics_frame
	var record=host.record
	var d=record.data
	expect(not w.record.data.open_prison,"closed")
	w.visit(3,Vector2.ZERO)
	expect(not w.district.doors.has(11),"unmarked gate")
	w.visit(11,Vector2.ZERO)
	expect(w.area==3,"no visit")
	host.descend()
	expect(not host.run,"no descent")
	d.open_prison=true # Legacy geometry and H6 regression below.
	for id in range(1,12)+range(20,27):
		w.visit(id,Vector2.ZERO)
		await physics_frame
		survey(id)
		for page in ["map","log","bag","pause",""]:
			w.pages=page
			await process_frame
	print("WALK exits beyond first ",links," passive routes ",avoid," species ",kinds.size())
	expect(kinds.size()==26 and avoid==links,"roster, majority passable")
	for id in range(1,12)+range(20,27):
		w.visit(id,Vector2.ZERO)
		for dest in w.district.doors.keys():
			var p=w.district.doors[dest]
			w.hero.position=w.district.place(p)
			press(KEY_F)
			expect(w.area==dest,"out %d/%d"%[id,dest])
			press(KEY_F)
			expect(w.area==id and w.at().distance_to(p)<1.,"back %d/%d"%[id,dest])
	w.visit(1,Vector2(-8,1))
	goto_key("mentor")
	expect(d.quest.has("letter"),"letter")
	goto_key("lesson")
	expect(w.lesson,"tutorial")
	var dummy=w.fight.foes[0]
	for i in 12: w.fight.strike(dummy,9999,Vector3.ZERO)
	expect(dummy.hp==999 and w.fight.kills==0 and d.items.is_empty(),"no farm")
	press(KEY_Q)
	expect(w.fight.power.pending,"yard power")
	w.fight.shoot(w.hero,Vector3.RIGHT)
	w.hero.position=Vector3.ZERO
	w.fight.tick(dt,Vector3.ZERO,Vector3.RIGHT,false)
	expect(w.fight.shots.is_empty() and not w.fight.power.pending,"exit courtyard")
	for id in [1,3,20,26]:
		w.visit(id,Vector2.ZERO)
		press(KEY_Q)
		w.fight.tick(dt,Vector3.ZERO,Vector3.RIGHT,false)
		expect(not w.fight.power.pending and w.fight.shots.is_empty(),"safe %d"%id)
	w.visit(23,Vector2.ZERO)
	goto_key("captain")
	goto_key("captain")
	expect(d.quest.has("captain") and d.coins==2,"no duplicate letter")
	w.visit(6,Vector2.ZERO)
	for obj in w.district.things:
		if obj.key!="gather" or obj.slot!=0: continue
		w.hero.position=w.district.place(obj.p)
		press(KEY_F)
		w.gather(1.)
		expect(not obj.sprite.visible,"spent")
		if d.bag[0]==6: break
	expect(d.bag[0]==6,"ore")
	goto_key("coil")
	w.visit(7,Vector2.ZERO)
	record.interact("farmer",4)
	goto_key("mill")
	expect(not d.scrap,"guarded mechanism")
	for m in w.fight.foes.duplicate():
		if m.species==22: w.fight.strike(m,100,Vector3.ZERO)
	goto_key("mill")
	expect(d.scrap==1,"mill plate")
	w.visit(4,Vector2.ZERO)
	goto_key("farmer")
	goto_key("farmer")
	expect(d.parts==4 and d.scrap==1,"farmer reward")
	w.visit(20,Vector2.ZERO)
	for station in ["bench","smith"]:
		goto_key("forge")
		goto_key(station)
		goto_key(station)
	for i in 3:
		record.toggle(i,w.fight)
	expect(d.parts==7 and d.wear==7 and d.bars==0 and d.bag[0]==2 and d.engineering==1,"two crafts and one reward")
	w.visit(10,Vector2.ZERO)
	var f=w.fight
	var boss=f.foes.back()
	f.strike(boss,1000,Vector3.ZERO)
	f.secondary(boss,1000)
	expect(boss.hp==boss.life_cap,"immunity")
	w.hero.invulnerable=0.
	f.hurt_by(boss)
	expect(w.hero.hp==0,"one hit")
	w._physics_process(dt)
	expect(w.area==3 and d.wear==7,"respawn")
	w.visit(4,Vector2.ZERO)
	goto_key("garden")
	expect(d.quest.has("garden") and d.parts==7,"garden locked")
	record.discover([Journal.CROWN])
	record.toggle(3,w.fight)
	w.visit(10,Vector2.ZERO)
	f=w.fight
	boss=f.foes.back()
	w.hero.invulnerable=0.
	f.hurt_by(boss,2)
	expect(w.hero.hp==0,"legacy 4/5 cannot unlock fight")
	f.strike(boss,1000,Vector3.ZERO)
	expect(not d.quest.has("boss") and boss.hp==boss.life_cap,"no early victory")
	w.hero.hp=7
	w.visit(10,Vector2.ZERO)
	f=w.fight
	var drone=f.foes.filter(func(x):return x.species==25)[0]
	var machine=f.foes[3]
	machine.hp=1
	for i in 4: f.release(drone)
	expect(drone.repairs==0 and machine.hp==5,"finite repairs")
	w.visit(2,Vector2.ZERO)
	f=w.fight
	var rat=f.foes[0]
	w.hero.position=rat.home+Vector3.RIGHT*(rat.aggro_radius+1)
	f.enemy_step(rat,dt)
	expect(rat.state=="patrol","bypass")
	w.hero.position=rat.home+Vector3.RIGHT*2
	f.enemy_step(rat,dt)
	expect(rat.state=="alert","alert")
	rat.position+=Vector3.RIGHT*1.5
	w.hero.position=Vector3.ZERO
	for i in 200:
		f.enemy_step(rat,dt)
	expect(rat.state=="patrol" and rat.position.distance_to(rat.home)<1.,"leash")
	f.strike(rat,.2,Vector3.ZERO)
	expect(rat.state=="alert","response to hit")
	f.web(w.hero.position)
	f.tick(dt,Vector3.RIGHT,Vector3.ZERO,false)
	f.tick(dt,Vector3.RIGHT,Vector3.ZERO,false)
	expect(w.hero.slow>0 and w.hero.velocity.length()<3,"web slows")
	f.tick(dt,Vector3.RIGHT,Vector3.ZERO,true)
	expect(w.hero.slow<=0,"dash out")
	f.shoot(w.hero,Vector3.RIGHT)
	w.visit(3,Vector2.ZERO)
	expect(w.fight.shots.is_empty() and w.fight.patches.is_empty(),"clear projectiles")
	w.visit(4,Vector2.ZERO)
	f=w.fight
	for m in f.foes:
		if m.species==21:
			m.lock=Vector3.RIGHT
			m.enter("attack",.74)
			m.timer=.5
			w.hero.position=m.position+Vector3.BACK*2
			w.hero.invulnerable=0.
			var hp=w.hero.hp
			f.enemy_step(m,dt)
			expect(m.roll>0 and m.position.x>m.home.x and w.hero.hp==hp,"fixed roll and dodge")
			w.hero.position=m.position+Vector3.RIGHT*.7
			f.enemy_step(m,dt)
			expect(w.hero.hp<hp,"wheel hit")
		if m.species==22:
			m.lock=Vector3.BACK
			for i in 2:
				m.enter("attack",1.04)
				m.timer=m.total*(.78-i*.58)
				var axis=m.blade_dir(1 if i==0 else -1)
				w.hero.invulnerable=0.
				var hp=w.hero.hp
				f.attack(m,-axis*2,dt)
				expect(w.hero.hp==hp,"outside blade")
				f.attack(m,axis*2,dt)
				expect(w.hero.hp<hp and m.hits==1<<i,"sickle %d"%i)
	# Separate day: no character in a city can fire even with a full elemental build.
	var bag=d.items.duplicate()
	record.discover(record.Mix.ITEMS+record.Gear.IDS+["IT-016"])
	d.worn=d.items.duplicate()
	w.visit(3,Vector2.ZERO)
	expect(w.fight.gear.mask==4095 and w.fight.mix.selected==31 and w.sets.stone_theme>0,"all world items")
	for race in w.hero.rig.HEROES:
		w.hero.rig.setup(race)
		press(KEY_Q)
		w.fight.tick(dt,Vector3.ZERO,Vector3.RIGHT,false)
		expect(w.fight.shots.is_empty() and not w.fight.power.pending and not w.fight.power.source,"peace "+race)
	w.hero.rig.setup("Rogue")
	d.items=bag
	d.worn=[]
	w.visit(11,Vector2.ZERO)
	goto_key("prison")
	await process_frame
	await process_frame
	expect(host.run and host.level.descent!=null,"H6 entered")
	var run_scene=host.level
	run_scene.set_physics_process(false)
	run_scene.descent.offer()
	run_scene.descent.choose(run_scene,0)
	var loot=run_scene.descent.owned[0]
	host.bank()
	host.leave()
	w=host.level
	w.set_physics_process(false)
	expect(w.area==3 and loot in d.items and d.worn.is_empty() and w.fight.mix.selected==0 and w.fight.gear.mask==0,"exit and unlock")
	record.toggle(4,w.fight)
	w.checkpoint()
	var copy=Journal.new()
	copy.path=record.path
	expect(copy.read_save() and copy.data.worn==[loot] and copy.data.area==3 and copy.data.nodes==d.nodes and copy.data.quest==d.quest,"restart")
	# Play through the actual road along its centreline, including both banks.
	w.visit(2,Vector2(-48,0))
	await physics_frame
	for i in 1060:
		w.fight.tick(dt,Vector3.RIGHT,Vector3.ZERO,false)
		if i%12==0: await physics_frame
		if w.at().x>=47: break
	expect(w.at().x>=47 and w.hero.hp>0,"crossing on foot")
	press(KEY_F)
	expect(w.area==3,"road arrives")
	w.visit(2,Vector2.ZERO)
	var path_mob=w.fight.foes[0]
	path_mob.position=Vector3(3,0,5)
	w.district.steering(path_mob,Vector3(11,0,5),dt)
	expect(not path_mob.route.is_empty(),"ground detour around stream")
	w.visit(1,Vector2(-8,1))
	for name in w.hero.rig.HEROES:
		w.hero.rig.setup(name)
		var herb=w.district.things.filter(func(x):return x.key=="gather")[0]
		w.hero.position=w.district.place(herb.p+Vector2.RIGHT)
		w.harvest=herb
		w.anchor=w.at()
		w.pick_time=.85
		for i in 6:
			w.hero.rig.pose(0.,dt)
			w.gather(.12)
		w.hero.position.x+=.35
		w.gather(dt)
		expect(not w.harvest and herb.sprite.visible,"cancel harvest "+name)
	w.hero.rig.setup("Rogue")
	for id in [3,4,5,10]:
		w.visit(id,Vector2.ZERO)
		await physics_frame
		var samples=[]
		for i in 180:
			w._physics_process(dt)
			samples.append(w.frame_ms)
			if i%6==0: await physics_frame
		samples.sort()
		print("HEADLESS S",id," median_ms=",samples[90]," p95_ms=",samples[171]," transition_ms=",w.transit," memory=",OS.get_static_memory_usage())
	var region=load("res://tests/goldvale.gd").new()
	failed+=await region.run(self)
	print("H7_TESTS ",failed," checks=",checks," peak_bytes=",OS.get_static_memory_peak_usage())
	quit(1 if failed else 0)
