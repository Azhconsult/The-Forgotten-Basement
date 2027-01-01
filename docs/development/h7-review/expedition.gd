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
	var g=controller.grid(w.district,true)
	var a=Vector2i((origin*2.).round())
	var b=Vector2i((target*2.).round())
	var route=g.get_id_path(a,b)
	if route.is_empty():
		print("NO PATH ",w.area," ",obj.label," ",origin," ",target)
		failed=true
		return
	var index=0
	var limit=2400
	while limit>0 and w.at().distance_to(obj.p)>1.05:
		while index+1<route.size() and w.at().distance_to(Vector2(route[index])*.5)<.225:
			index+=1
		var point=Vector2(route[index])*.5 if index+1<route.size() else obj.p
		var old=w.at()
		var move=w.district.place(old.direction_to(point))
		w.fight.tick(dt,move,Vector3.ZERO,false)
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
	await physics_frame
	if obj.key=="prison":
		print("PRISON   H6 active=",host.run)
		return
	print("VISIT ",id," ",obj.label," -> ",w.area," hp ",w.hero.hp," tick ",ticks)
	if obj.key=="door" and w.area!=obj.dest: failed=true

func run():
	controller=Suite.new()
	host=load("res://kingdom/main.gd").new()
	host.record=load("res://kingdom/journal.gd").new()
	host.record.path="user://expedition.save"
	host.record.data.seed=713
	root.add_child(host)
	host.set_process(false)
	w=host.level
	controller.w=w
	w.set_physics_process(false)
	await physics_frame
	for task in ["mentor",2,3,23,"captain",3,20,3,21,3,22,3,24,3,25,3,26,3,4,3,5,3,6,3,8,3,"guard",11,"prison"]:
		var goal=null
		for obj in w.district.things:
			if (task is String and obj.key==task) or (task is int and obj.dest==task):
				goal=obj
				break
		if goal==null:
			print("UNKNOWN ",task," at ",w.area)
			failed=true
			break
		await travel(goal)
		if failed: break
	if not failed:
		await process_frame
		if not host.run: failed=true
		else:
			host.level.set_physics_process(false)
			host.leave()
			w=host.level
			w.set_physics_process(false)
			if not host.record.data.quest.has("captain") or w.area!=3: failed=true
	print("EXPEDITION failed=",failed," distance_m=",walked," seconds=",ticks*dt)
	controller.free()
	quit(int(failed))
