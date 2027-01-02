extends "res://tests/goldvale_walk.gd"
# Extra H8.1 audit. Reuse the production-movement driver, with no position or inventory writes.
class Selector extends "res://tests/check.gd":
	func press(scene,key):
		super.press(scene,key)
		if key!=KEY_F or scene.pages!="trade": return
		var choice={"bombshop":"blueprint","smith":"pick","bench":"pair"}.get(scene.site,scene.site)
		for i in scene.offers.size():
			if scene.offers[scene.selected]==choice: break
			super.press(scene,KEY_DOWN)
		print("SELECT ",choice)

func run():
	keys=Selector.new()
	controller=Suite.new()
	host=load("res://kingdom/main.gd").new()
	host.record=load("res://kingdom/journal.gd").new()
	host.record.path="user://goldvale-h81-tour.save"
	host.record.data.seed=713
	root.add_child(host)
	host.set_process(false)
	w=host.level
	controller.w=w
	w.set_physics_process(false)
	await physics_frame
	var tasks=["mentor","1/-11/5",2,9,5,"cache",3,23,"captain",3,24,"rest",3,25,"store",3,26,"archive",3,22,"lea",3,8,10,6,"6/-19/13","6/-16/16","6/-6/-12","6/-4/21","6/15/-39",3,21,"bombshop",3,20,"forge","smith","bench",3,4,"garden",7,4,3]
	var buildings={}
	var d=w.record.data
	for task in tasks:
		var goal=null
		for obj in w.district.things:
			if (task is int and task==obj.dest) or (task is String and task in [obj.key,obj.get("id","")]):
				goal=obj
				break
		if goal==null:
			print("UNKNOWN ",task," at ",w.area)
			failed=true
			break
		var point=goal.p
		var old=w.area
		await travel(goal)
		if old==3 and w.area>=20: buildings[w.area]=point
		if old>=20 and w.area==3 and (not buildings.has(old) or w.at().distance_to(buildings[old])>1.): failed=true
		if failed: break
	if buildings.size()!=7 or d.bombs!=2 or not "pick" in d.tools or not "pair" in d.learned or d.open_prison or d.hp<7:
		failed=true
	print("H81_TOUR failed=",failed," distance_m=",walked," buildings=",buildings.size()," areas=",d.visited.keys()," hp=",w.hero.hp)
	controller.free()
	quit(int(failed))
