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
			shadow(scene.screen(actor.position),actor.radius*48)

func shadow(pos: Vector2, width: float):
	draw_set_transform(pos,0,Vector2(1,0.5))
	for i in range(7):
		draw_circle(Vector2.ZERO,width*(1.6-i*0.16),Color(0.06,0.02,0.09,0.088))
