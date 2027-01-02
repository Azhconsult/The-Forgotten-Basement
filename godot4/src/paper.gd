extends Node3D
# Each character is a stack of camera-parallel cutouts anchored to its
# CharacterBody3D. Coordinates below are in the source artwork (Y down).
var canvas
var origin=Vector2.ZERO
var pieces: Array[Sprite3D] = []
var used := 0
var ink := Color.WHITE
var unit := 1.0/40.0

func _ready():
	rotation.x = -asin(.755)

func paint(actor):
	used = 0
	ink = Color(1.7,1.35,1.05) if actor.hurt>0 else Color.WHITE
	pose(actor)
	for i in range(used,pieces.size()):
		pieces[i].hide()

func advance(_actor, _distance: float, _dt: float):
	pass

func pose(_actor):
	pass

func stamp(atlas: Texture2D, area: Rect2, pivot: Vector2, at: Vector2, angle:=0., stretch:=Vector2.ONE):
	if canvas:
		var ratio=scale.x
		canvas.draw_set_transform(origin+at*ratio,angle,stretch*ratio)
		canvas.draw_texture_rect_region(atlas,Rect2(-pivot,area.size),area,ink)
		return
	if used==pieces.size():
		var piece := Sprite3D.new()
		piece.region_enabled = true
		piece.shaded = false
		piece.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		piece.alpha_scissor_threshold = .42
		piece.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		piece.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(piece)
		pieces.append(piece)
	var s := pieces[used]
	used += 1
	s.show()
	if s.texture != atlas:
		s.texture = atlas
	if s.region_rect != area:
		s.region_rect = area
	s.modulate = ink
	s.pixel_size = unit
	s.offset = (area.size*.5-pivot)*Vector2(signf(stretch.x),-1)
	s.flip_h = stretch.x<0
	s.transform = Transform3D(Basis(Vector3.BACK,-angle).scaled_local(Vector3(absf(stretch.x),stretch.y,1)),
		Vector3(at.x*unit,-at.y*unit,used*.003))
