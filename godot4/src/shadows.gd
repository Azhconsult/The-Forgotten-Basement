extends Node2D
var scene

func _draw():
	if scene.preview:
		shadow(scene.CENTER,scene.preview.ACTORS[scene.preview.index][4])
		return
	for patch in scene.fight.patches:
		draw_set_transform(scene.screen(patch.pos),0,Vector2(1,0.755))
		var silk := Color(0.84,0.88,1.0,minf(0.67,patch.life))
		for j in 10:
			var a := Vector2.RIGHT.rotated(j*TAU/10)
			draw_line(Vector2.ZERO,a*42,silk,1.4,true)
			for r in [12,24,36]:
				draw_line(a*r,a.rotated(TAU/10)*r,silk,1.2,true)
	for prop in scene.props:
		shadow(scene.screen(prop[0]),prop[1]*25)
	for actor in scene.get_children():
		if actor is CharacterBody3D:
			var point: Vector2 = scene.screen(scene.stage.interpolate(actor) if scene.stage else actor.position)
			if not Rect2(-130,-130,1220,800).has_point(point): continue
			shadow(point,actor.radius*48*actor.rig.size_ratio*(1.0+.19*actor.rig.lift))
			if actor.rig.race=="Shark":
				var skin: Skeleton3D = actor.rig.skeleton
				for j in range(1,8):
					var joint := skin.find_bone("Wave"+str(j))
					var spot := skin.to_global(skin.get_bone_global_pose(joint).origin)
					spot.y = 0.
					shadow(scene.screen(spot),(11.-j*.84)*actor.rig.size_ratio)
			if actor==scene.hero and actor.rig.lift>0:
				draw_set_transform(point,0,Vector2(1,.54))
				var color := Color("87deff") if scene.fight.flight.mode==2 else Color("ffb260")
				color.a = .76*actor.rig.lift
				for i in 3:
					var t: float = actor.age*1.6+i*TAU/3
					draw_arc(Vector2.ZERO,20.0*actor.rig.size_ratio,t,t+1.4,14,color,2,true)

func shadow(pos: Vector2, width: float):
	draw_set_transform(pos,0,Vector2(1,0.5))
	for i in range(7):
		draw_circle(Vector2.ZERO,width*(1.6-i*0.16),Color(0.06,0.02,0.09,0.088))
