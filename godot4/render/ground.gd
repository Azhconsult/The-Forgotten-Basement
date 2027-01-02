extends Node2D
# One bounded native-density tile. Only repaint after consuming the guard band.
var scene
var tile=SubViewport.new()
var painter
var key=[]
var center=Vector2.ZERO
var density=1.
func _ready():
	tile.disable_3d=true
	tile.render_target_update_mode=SubViewport.UPDATE_DISABLED
	add_child(tile)
func restore():
	hide()
	scene.backdrop.show()
func update_view(pan,id):
	var land=id!=0
	var src=scene.floor_art if land else scene.backdrop
	var dpi=scene.get_viewport().get_texture().get_size().y/540.
	var next=[id,dpi,scene.backdrop.cleared]
	if not painter:
		painter=src.get_script().new()
		tile.add_child(painter)
	src.hide()
	show()
	if next!=key or absf(pan.x-center.x)>138 or absf(pan.y-center.y)>96:
		key=next
		density=dpi
		var bounds=Vector2(1248,744) if land else Vector2(960,540)
		tile.size=Vector2i((bounds*dpi).round())
		center=(pan*dpi).round()/dpi
		painter.scale=Vector2.ONE*dpi
		if land:
			painter.zone=src.zone
			painter.position=Vector2(tile.size)*.5-center*dpi
		else:
			painter.cleared=src.cleared
		painter.queue_redraw()
		tile.render_target_update_mode=SubViewport.UPDATE_ONCE
		queue_redraw()
	modulate=src.modulate
	scale=src.scale/density
	position=(scene.CENTER+center-pan)*src.scale-Vector2(tile.size)*.5*scale
func _draw():
	draw_texture(tile.get_texture(),Vector2.ZERO)
