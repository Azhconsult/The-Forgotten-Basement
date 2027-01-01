extends SceneTree
# Drive the actual CharacterBody3D using the same analogue direction and F as a human.
# The path planner runs only here. No position writes after profile creation.
const Suite=preload("res://tests/kingdom.gd")
const Keys=preload("res://tests/check.gd")
var keys=Keys.new()
var host
var w
var ticks=0
var walked=0.
var failed=false
var controller
var dt=1./60.
func _initialize():
	call_deferred("run")

func travel(obj):
	var target=obj.p
	var origin=w.at()
	var g=controller.grid(w.district,obj.key!="mill")
	var a=Vector2i((origin*2.).round())
	var b=Vector2i((target*2.).round())
	var route=g.get_id_path(a,b)
	if route.is_empty():
		for delta in [Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT,Vector2i.RIGHT,Vector2i.DOWN*2]:
			route=g.get_id_path(a,b+delta)
			if not route.is_empty(): break
	if route.is_empty():
		print("NO PATH ",w.area," ",obj.label," ",origin," ",target)
		failed=true
		return
	var index=0
	var limit=3900
	while limit>0 and w.at().distance_to(obj.p)>.71:
		while index+1<route.size() and w.at().distance_to(Vector2(route[index])*.5)<.225:
			index+=1
		var point=Vector2(route[index])*.5 if index+1<route.size() else obj.p
		var old=w.at()
		var move=w.district.place(old.direction_to(point))
		var aim=Vector3.ZERO
		if obj.key=="mill":
			for foe in w.fight.foes:
				if foe.key=="7/22/-14" and foe.position.distance_to(w.hero.position)<12:
					aim=w.hero.position.direction_to(foe.position)
					move=Vector3.ZERO
		w.fight.tick(dt,move,aim,false)
		w.record.data.clock+=dt
		walked+=w.at().distance_to(old)
		w.last_ground=w.at()
		w.district.animate(dt,w.at())
		w.track()
		ticks+=1
		limit-=1
		if ticks%10==0: await physics_frame
		if w.hero.hp<=0: break
	if w.nearest()!=obj or w.hero.hp<=0:
		print("BLOCK ",w.area," ",obj.label," ",w.at()," target ",obj.p," hp ",w.hero.hp)
		failed=true
		return
	var id=w.area
	keys.press(w,KEY_F)
	if w.pages=="trade": keys.press(w,KEY_ENTER)
	if w.pages=="trade": keys.press(w,KEY_ESCAPE)
	await physics_frame
	if obj.key=="gather":
		for i in 55: w.gather(dt)
		if obj.sprite.visible: failed=true
	print("VISIT ",id," ",obj.label," -> ",w.area," hp ",w.hero.hp," tick ",ticks)
	if obj.key=="door" and w.area!=obj.dest: failed=true

func run():
	controller=Suite.new()
	host=load("res://kingdom/main.gd").new()
	host.record=load("res://kingdom/journal.gd").new()
	host.record.path="user://goldvale-h8-walk.save"
	host.record.data.seed=713
	root.add_child(host)
	host.set_process(false)
	w=host.level
	controller.w=w
	w.set_physics_process(false)
	await physics_frame
	var tasks=["mentor",2,"cart",3,23,"captain",3,"gardener",22,"lea",3,21,"buy",3,6,"miner","coil","ore1","ore2","ore3",3,20,"forge","forge","smith","bench","test",3,4,"sprout","farmer","bloom","thorn","garden",7,"mill",4,"farmer",3,22,"lea"]
	if "--mine" in OS.get_cmdline_user_args():
		tasks=["mentor",2,3,4,"garden",7,"mill",4,"farmer",3,6,"ore1","ore2","ore3","ore4","coil",3,20,"forge","bench","forge","smith",3,23,"captain",3,"gardener",4,"sprout","bloom","thorn","garden",3,22,"lea"]
	for task in tasks:
		var goal=null
		for obj in w.district.things:
			if task is String and task.begins_with("ore") and obj.key=="gather" and obj.slot==0:
				if obj.id in ["6/-19/13","6/-16/16","6/-12/14","6/22/-25"] and obj.sprite.visible:
					goal=obj
					break
			if (task is String and obj.key==task) or (task is int and obj.dest==task):
				goal=obj
				break
		if goal==null:
			print("UNKNOWN ",task," at ",w.area)
			failed=true
			break
		await travel(goal)
		if failed: break
	var d=host.record.data
	if d.parts!=7 or not d.quest.has_all(["captain","mill","reward_mill","latch","lea_done"]) or d.open_prison:
		print("MISSING ",d.quest," parts=",d.parts," ore=",d.bag," bars=",d.bars)
		failed=true
	print("H8_WALK failed=",failed," distance_m=",walked," seconds=",ticks*dt," hp=",w.hero.hp," parts=",d.parts)
	controller.free()
	quit(int(failed))
