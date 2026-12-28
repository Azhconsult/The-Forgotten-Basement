extends Node2D
var scene

func _draw():
	for prop in scene.props:
		shadow(scene.screen(prop[0]),prop[1]*25)
	for actor in scene.get_children():
		if actor is CharacterBody3D:
			shadow(scene.screen(actor.position),actor.radius*48)

func shadow(pos: Vector2, width: float):
	draw_set_transform(pos,0,Vector2(1,0.5))
	for i in range(7):
		draw_circle(Vector2.ZERO,width*(1.6-i*0.16),Color(0.06,0.02,0.09,0.088))
