extends Node2D
# Project the existing physics scene into one canvas. Depth remains in metres.
# Only the active actor can own the small live portrait viewport.
var scene
var composite
var world
var focus=Camera3D.new()
var book={}
var body
var clip
var model_id=0
var kind=""
var decor=[]
var zone_id=0
var items=[]
var live=false
var pan=Vector2.ZERO
var visible_count=0

var alpha=1.
var ground
var sheet_ms=0.



func bind(room,output):
	scene=room
	composite=output
	world=room.has_method("track")
	book=JSON.parse_string(FileAccess.get_file_as_string("res://frames/book.json")).samples
	scale=room.backdrop.scale
	texture_filter=CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	room.add_child(self)
	room.actors.add_child(focus)
	focus.projection=Camera3D.PROJECTION_ORTHOGONAL
	focus.rotation.x=-asin(.755)
	focus.cull_mask=2
	process_priority=5
	ground=preload("res://render/ground.gd").new()
	ground.scene=room
	room.backdrop.get_parent().add_child(ground)
	ground.get_parent().move_child(ground,0)

func select(r):
	if model_id==r.model.get_instance_id(): return
	model_id=r.model.get_instance_id()
	kind=r.kind
	clip=book[kind]
	var path="res://frames/"+kind+".png"
	body=null
	# While the resource is in flight, keep the original rig visible.
	if ResourceLoader.load_threaded_request(path)!=OK: body=load(path)
	for mesh in r.model.find_children("*","MeshInstance3D",true,false):
		mesh.layers=2
	for mesh in r.wardrobe.pieces: mesh.layers=2

func depth(a,b):
	return a[0]<b[0] or (a[0]==b[0] and a[1]<b[1])

func project(p):
	return scene.CENTER+Vector2(p.x*40,p.z*30.2-p.y*26.229)-pan

func interpolate(actor):
	return actor.previous.lerp(actor.position,alpha) if actor.previous.distance_squared_to(actor.position)<1. else actor.position

func _process(_dt):
	var r=scene.hero.rig
	var original=scene.preview!=null or not scene.drawn or (scene.has_method("scenario") and scene.mode==7)
	composite.visible=original
	visible=not original
	var vp=scene.actors
	if original:
		scene.camera.make_current()
		scene.resize_actors()
		vp.render_target_update_mode=SubViewport.UPDATE_ALWAYS
		ground.restore()
		r.fast=false
		return
	select(r)
	if not body:
		var path="res://frames/"+kind+".png"
		if ResourceLoader.load_threaded_get_status(path)==ResourceLoader.THREAD_LOAD_LOADED:
			var begin=Time.get_ticks_usec()
			body=ResourceLoader.load_threaded_get(path)
			sheet_ms=(Time.get_ticks_usec()-begin)*.001
	var yaw=roundi(r.rotation.y*4/PI)
	# Do not quantise turning, independent aim, contact poses or transformed bodies.
	live=not body or r.wardrobe.form!=0 or r.action<4.6 or r.throw_time<.21 or scene.hero.hurt>0 or scene.hero.dash>0 or absf(r.rotation.x)>.001 or (world and scene.harvest!=null) or (r.lift>0 and r.race=="Demon") or (r.stride>0 and r.stride<.999) or absf(r.rotation.y-yaw*PI/4.)>.045 or (r.stride==0 and (r.lean.length()>.005 or r.race in ["Aether","Demon","Shark"])) or (r.race=="Shark" and absf(r.wake)>.04)
	r.fast=not live
	if live:
		if r.skipped: r.pose(0,0)
		var side=clampi(roundi(get_viewport().get_texture().get_size().y*.4),256,1024)
		vp.size=Vector2i(side,side)
		focus.size=5.4
		focus.position=r.global_position+focus.basis.z*28.+focus.basis.y*.6
		focus.make_current()
		vp.render_target_update_mode=SubViewport.UPDATE_ALWAYS
	else:
		vp.render_target_update_mode=SubViewport.UPDATE_DISABLED
	alpha=clampf(Engine.get_physics_interpolation_fraction(),0.,1.) if scene.is_physics_processing() and not scene.paused and (not world or scene.pages=="") else 1.
	if world:
		if zone_id!=scene.district.get_instance_id():
			zone_id=scene.district.get_instance_id()
			decor.clear()
			for s in scene.district.get_children():
				if s is Sprite3D: decor.append(s)
		pan=scene.old_pan.lerp(scene.pan,alpha)
		if scene.district.entrance: scene.district.entrance.project(scene,pan)
	ground.update_view(pan,zone_id)
	queue_redraw()

func enqueue(s,p,margin):
	var pos=project(p)
	if pos.x< -margin or pos.x>960+margin or pos.y< -margin or pos.y>540+margin: return
	items.append([p.z*.65572+p.y*.755,items.size(),s,pos])

func _draw():
	if not clip or not scene.hero or scene.preview: return
	items.clear()
	for s in (decor if world else scene.scenery):
		if is_instance_valid(s) and s is Sprite3D and s.visible:
			var extent=s.region_rect.size if s.region_enabled else s.texture.get_size()
			enqueue(s,s.position,maxf(extent.x,extent.y)*s.pixel_size*42)
	for m in scene.fight.foes:
		if m.visible: enqueue(m,interpolate(m),180)
	enqueue(scene.hero,interpolate(scene.hero),180)
	items.sort_custom(depth)
	visible_count=items.size()
	for row in items:
		var actor=row[2]
		var at=row[3]
		if actor is Sprite3D:
			var rect=actor.region_rect if actor.region_enabled else Rect2(Vector2.ZERO,actor.texture.get_size())
			var factor=actor.pixel_size*40
			draw_set_transform(at,-actor.rotation.z,Vector2(-factor if actor.flip_h else factor,factor))
			draw_texture_rect_region(actor.texture,Rect2(-rect.size*.5+actor.offset*Vector2(1,-1),rect.size),rect,actor.modulate)
		elif actor==scene.hero:
			draw_hero(at)
		elif actor.paper:
			actor.paper.canvas=self
			actor.paper.origin=at
			actor.paper.paint(actor)
			actor.paper.canvas=null
	draw_set_transform(Vector2.ZERO)

func draw_hero(at):
	var r=scene.hero.rig
	at+=project(r.position)-scene.CENTER+pan
	draw_set_transform(at)
	if live:
		draw_texture_rect(scene.actors.get_texture(),Rect2(-108,-132,216,216),false)
		return
	var col=posmod(roundi(r.rotation.y*4/PI),8)
	var row=0 if r.stride==0 else 1+posmod(roundi(r.phase*clip.steps),int(clip.steps))
	var size=Vector2(clip.cell[0],clip.cell[1])
	var pivot=Vector2(clip.pivot[0],clip.pivot[1])
	var f=40./clip.px_m
	draw_texture_rect_region(body,Rect2(-pivot*f,size*f),Rect2(Vector2(col,row)*size,size))
