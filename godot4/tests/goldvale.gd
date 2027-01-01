extends RefCounted
const Journal=preload("res://kingdom/journal.gd")
const Suite=preload("res://tests/kingdom.gd")
const Keys=preload("res://tests/check.gd")
var keys=Keys.new()
var checks=0
var errors=0
var w
var r
var d


func check(ok,label):
	checks+=1
	if not ok:
		errors+=1
		print("FAIL ",label)

func migration():
	for mask in 16:
		var j=Journal.new()
		j.path="user://h8-migrate-%d.test"%mask
		var old=j.data.duplicate(true)
		for k in ["engineering","open_prison","bombs","learned","tools","pick_progress"]: old.erase(k)
		old.version=1
		old.coins=21
		old.parts=mask
		old.wear=mask
		old.scrap=3
		old.quest={"cache5":true}
		old.nodes={"stone":87.}
		old.dead={"2/3/18":73.}
		old.store=10
		if mask&1: old.quest.prison=true
		if mask&2: old.quest.boss=true
		if mask&4:
			old.items=["IT-016"]
			old.worn=old.items.duplicate()
		if mask&8: old.area=11
		var file=FileAccess.open(j.path,FileAccess.WRITE)
		file.store_var(old)
		file.close()
		check(j.read_save() and j.data.version==3,"read mask %d"%mask)
		for k in old:
			if k in ["area","point","version"]: continue
			check(j.data[k]==old[k],"migration %d %s"%[mask,k])
		check(j.data.open_prison==bool(mask&5),"legacy passage")
		check(j.data.area!=11 or j.data.open_prison,"safe location")
		check(FileAccess.file_exists(j.path+".v1"),"retained H7")
		check(j.save(),"rewrite v3")
		j.data.coins=22
		check(j.save(),"rotate")
		file=FileAccess.open(j.path,FileAccess.WRITE)
		file.store_32(0)
		file.close()
		var restored=Journal.new()
		restored.path=j.path
		check(restored.read_save() and restored.data.coins==21 and restored.save(),"backup fallback")
		check(restored.read_save() and restored.data.parts==mask,"recovered")

func scripts():
	for line in Journal.Signals.MESSAGES.values()+["Ёж. А я?"]:
		var decoded=""
		for block in Journal.Signals.encode(line).split(" "):
			if block.length()==6: decoded+=Journal.Signals.LETTERS[block.bin_to_int()-1]
			else: decoded+=" " if block=="/" else block
		check(decoded==line.to_lower(),"signal "+line)
	for order in [["smith","bench"],["bench","smith"]]:
		var j=Journal.new()
		j.interact("garden",4)
		check(j.data.quest.has("garden") and not j.data.quest.has("latch"),"early gate")
		j.interact("gardener",3)
		j.interact("garden",4)
		check(j.data.quest.has("latch") and not j.data.parts,"gate independent")
		j.data.bag[0]=4
		for i in 2: j.interact("forge",20)
		j.interact("bench",20)
		check(j.data.bars==2 and j.data.parts==0,"no missing part charge")
		j.interact("coil",6)
		for key in order:
			for count in 2: j.interact(key,20)
			if key==order[0]: check(j.data.bars==1 and j.data.parts==(1 if key=="bench" else 2),"first craft")
		check(j.data.parts==3 and j.data.bars==0 and j.data.engineering==1 and j.data.work==[0,2,1],"free order")
		j.data.quest.scythe=true
		j.interact("mill",7)
		j.interact("farmer",4)
		j.interact("farmer",4)
		check(j.data.parts==7 and j.data.scrap==1,"retro repair")

func use(key):
	for o in w.district.things:
		if o.key==key:
			w.hero.position=w.district.place(o.p)
			w.last_ground=o.p
			check(w.nearest()==o,"available "+key)
			keys.press(w,KEY_F)
			if w.pages=="trade": keys.press(w,KEY_ENTER)
			if w.pages=="trade": keys.press(w,KEY_ESCAPE)
			return
	check(false,"missing "+key)

func run(tree):
	migration()
	scripts()
	r=Journal.new()
	r.path="user://goldvale-h8.test"
	d=r.data
	var host=load("res://kingdom/main.gd").new()
	host.record=r
	tree.root.add_child(host)
	host.set_process(false)
	w=host.level
	w.set_physics_process(false)
	await tree.physics_frame
	var controller=Suite.new()
	controller.w=w
	for seed_id in 12:
		d.seed=seed_id*73+1
		for area in [4,6]:
			w.visit(area,Vector2.ZERO)
			var g=controller.grid(w.district,true)
			var start=Vector2i(w.district.doors[3]*2)
			var ores=0
			for o in w.district.things:
				if o.key in ["sprout","bloom","thorn","garden","farmer","miner","coil","door","keepsake"] or (o.key=="gather" and o.slot==0):
					var to=Vector2i((o.p*2).round())
					var ok=not g.get_id_path(start,to).is_empty()
					if o.key=="gather": ores+=int(ok)
					else: check(ok,"passive %d %s"%[seed_id,o.key])
			if area==6: check(ores>=4,"four safe ores")
	controller.free()
	w.visit(20,Vector2.ZERO)
	d.parts=7
	for i in 3:
		r.toggle(i,w.fight)
		var g=w.fight.gear
		check(is_equal_approx(g.damage,1.05 if i==0 else 1.) and is_equal_approx(g.stride,1.05 if i==1 else 1.) and w.hero.max_hp==(8 if i==2 else 7),"solo %d"%i)
		var hp=w.hero.hp
		w.hero.cooldown=0
		w.fight.shoot(w.hero,Vector3.RIGHT)
		check(is_equal_approx(w.fight.shots.back().damage,g.damage),"actual shot")
		w.fight.shots.clear()
		check(w.hero.hp==hp,"no healing")
		r.toggle(i,w.fight)
		check(g.damage==1 and g.stride==1 and w.hero.max_hp==7,"no accumulation")
	use("test")
	check(not r.Signals.receive("test",d.wear).contains("Связь"),"bag is passive")
	r.toggle(0,w.fight)
	check(r.Signals.receive("border",d.wear).contains("Карантин") and r.Signals.receive("border",d.wear).contains("недоступен"),"one-way")
	d.worn=["IT-031","IT-011","IT-012","IT-002"]
	d.wear=7
	r.apply(w.fight)
	check(is_equal_approx(w.fight.gear.damage,1.1) and is_equal_approx(w.fight.gear.stride,1.1025) and w.hero.max_hp==9 and w.fight.mix.selected==1,"stack with relics")
	w.visit(21,Vector2.ZERO)
	use("bombshop")
	check(d.bombs==0,"no debt")
	d.coins=2
	use("bombshop")
	use("bombshop")
	keys.press(w,KEY_B)
	check(d.bombs==2 and not d.coins,"safe zone")
	w.visit(2,Vector2.ZERO)
	await tree.physics_frame
	keys.press(w,KEY_B)
	check(d.bombs==2,"no target")
	var enemy=w.fight.foes[0]
	w.hero.position=enemy.position
	keys.press(w,KEY_B)
	keys.press(w,KEY_B)
	check(d.bombs==1 and enemy.hp==1,"bomb hit and cooldown")
	w.visit(6,Vector2.ZERO)
	use("drill_bit")
	check(not d.quest.has("drill_bit"),"guard")
	for m in w.fight.foes.duplicate():
		if m.key=="6/24/15": w.fight.strike(m,100,Vector3.ZERO)
	check(not d.quest.has("drill_stopped"),"other drill")
	for m in w.fight.foes.duplicate():
		if m.key=="6/24/8": w.fight.strike(m,100,Vector3.ZERO)
	use("drill_bit")
	for a in [2,4,5,8,9]:
		w.visit(a,Vector2.ZERO)
		for o in w.district.things:
			if o.key in r.Errands.FIND: use(o.key)
	for pair in [[3,"family"],[5,"satchel"],[5,"trail"],[21,"cargo"],[26,"archive"],[22,"lea"],[20,"ratmir"]]:
		w.visit(pair[0],Vector2.ZERO)
		use(pair[1])
		if pair[1]=="family": check(w.district.box!=null,"heirloom visible")
		var coins=d.coins
		use(pair[1])
		check(d.coins==coins,"one claim")
	for id in r.Errands.JOBS: check(d.quest.get(id+"_done",false),"side "+id)
	check(d.coins==5 and d.journal.size()==2,"rewards")
	w.visit(4,Vector2.ZERO)
	use("garden")
	w.visit(3,Vector2.ZERO)
	use("gardener")
	w.visit(4,Vector2.ZERO)
	use("garden")
	var copy=Journal.new()
	copy.path=r.path
	check(copy.read_save() and copy.data.quest==d.quest and copy.data.quest.has("latch") and copy.data.bombs==1 and copy.data.wear==7 and not copy.data.open_prison,"reload")
	print("H8_TESTS ",errors," checks=",checks)
	errors+=load("res://tests/polish.gd").new().run(w,keys)
	host.free()
	return errors
