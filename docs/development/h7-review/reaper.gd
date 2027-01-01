extends SceneTree
# World-boss tests in an isolated profile. No Godot editor or workshop grants.
func _initialize():
	call_deferred("run")
func run():
	var passed=0
	for mask in [7,15]:
		var w=load("res://kingdom/world.gd").new()
		w.record=load("res://kingdom/journal.gd").new()
		w.record.path="user://reaper-test.save"
		var d=w.record.data
		d.seed=713
		d.area=10
		d.point=Vector2(12,-6)
		d.parts=mask
		d.wear=mask
		d.hp=8.
		root.add_child(w)
		w.set_physics_process(false)
		await physics_frame
		var f=w.fight
		var m=f.foes.back()
		var t=0
		while t<2400 and w.hero.hp>0 and not d.quest.has("boss"):
			var direction=w.hero.position.direction_to(m.position)
			var move=Vector3.ZERO
			if mask==15:
				var distance=w.hero.position.distance_to(m.position)
				# Keep moving across the locked axis. Leave the arena limits intact.
				move=direction.rotated(Vector3.UP,PI*.5)+direction*clampf((distance-5.)*.9,-.85,.85)
			f.tick(1./60,move.normalized(),direction,false)
			t+=1
			await physics_frame
		var ok=d.quest.has("seal") and w.hero.hp>0 if mask==15 else w.hero.hp==0 and m.hp==m.life_cap
		print("REAPER worn=",mask," HP=",w.hero.hp," seconds=",t/60.," kills=",f.kills," seal=",d.quest.has("seal")," pass=",ok)
		if ok: passed+=1
		w.free()
	quit(0 if passed==2 else 1)
