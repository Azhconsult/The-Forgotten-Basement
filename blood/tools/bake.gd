extends SceneTree
# Run from the prepared H8.1 project. No scene or script is shipped with the game.
const A=preload("res://kingdom/atlas.gd")
const B=preload("res://kingdom/bestiary.gd")
const D=preload("res://src/descent.gd")
const Rig=preload("res://src/rig.gd")
const E=preload("res://kingdom/errands.gd")
const R=preload("res://src/relics.gd")
const I=preload("res://src/infusion.gd")
var record=preload("res://kingdom/journal.gd").new()
var fight=self
var area
var enemies=[]
var out=ProjectSettings.globalize_path("res://../blood/assets/")
var v
func add(id,p,k):
	enemies.append([id,p.x,p.z,k])
func _initialize():
	call_deferred("go")
func snap(name,png=false):
	v.render_target_update_mode=SubViewport.UPDATE_ONCE
	await RenderingServer.frame_post_draw
	var im=v.get_texture().get_image()
	if png: assert(im.save_png(out+name+".png")==OK)
	else: assert(im.save_webp(out+name+".webp",true,.925)==OK)
	print(name)
func go():
	v=SubViewport.new()
	v.own_world_3d=true
	v.transparent_bg=true
	root.add_child(v)
	var db={"zones":{},"types":B.TYPES,"jobs":E.JOBS,"facts":E.FIND,"frames":preload("res://kingdom/frames.gd").CELLS,
		"rooms":D.ROOMS,"floors":D.FLOORS,"guards":D.GUARDS,"packs":D.PACKS,"layouts":D.LAYOUTS,"places":[],
		"names":R.NAMES+I.NAMES+["Наручи стража","Поножи жатвы","Наручи жатвы","Кираса жатвы"],
		"bonus":R.BONUS+I.HELP+["Третья часть Стража рубежей","+5% к шагу","+5% урона • перевод речи машин","+1 к макс. ОЗ"],
		"traits":preload("res://src/ancestry.gd").TRAITS.values(),"metres":preload("res://src/gait.gd").METRES.values(),"map":A.MAP}
	for p in D.PLACES: db.places.append([p.x,p.y])
	for id in range(1,12)+range(20,27):
		area=id
		enemies=[]
		var z=preload("res://kingdom/district.gd").new()
		z.build(self)
		var data={"title":A.title(id),"bounds":[z.bounds.x,z.bounds.y],"sprites":[],"blocks":[],"points":[],"enemies":enemies}
		var linked={}
		for o in z.things:
			if o.sprite: linked[o.sprite]=data.points.size()
			data.points.append([o.key,o.label,o.p.x,o.p.y,o.dest,o.get("slot",-1)])
		for b in z.blocks:
			var a=b[0]
			data.blocks.append([a.position.x,a.position.y,a.end.x,a.end.y,b[1]])
		for s in z.get_children():
			if s is Sprite3D:
				var r=s.region_rect
				data.sprites.append([s.texture.resource_path.get_file().get_basename(),r.position.x,r.position.y,r.size.x,r.size.y,s.position.x,s.position.z,r.size.x*s.pixel_size,linked.get(s,-1),s.position.y])
		db.zones[id]=data
		var t=preload("res://kingdom/terrain.gd").new()
		t.zone=z
		v.size=Vector2i(z.bounds*Vector2(80,60.4)+Vector2(160,160))
		t.position=Vector2(v.size)*.5
		v.add_child(t)
		await snap("land"+str(id))
		t.free()
		z.free()
	var f=FileAccess.open(out+"book.json",FileAccess.WRITE)
	f.store_string(JSON.stringify(db))
	f.close()
	var room=preload("res://src/masonry.gd").new()
	v.size=Vector2i(1440,810)
	room.scale=Vector2.ONE*1.5
	v.add_child(room)
	await snap("sealed")
	room.cleared=true
	room.queue_redraw()
	await snap("opened")
	room.free()
	var cam=Camera3D.new()
	cam.projection=Camera3D.PROJECTION_ORTHOGONAL
	cam.rotation.x=-asin(.755)
	var env=Environment.new()
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("dfdaff")
	env.ambient_light_energy=.65
	cam.environment=env
	v.add_child(cam)
	var sun=DirectionalLight3D.new()
	sun.rotation_degrees=Vector3(-48,-35,0)
	sun.light_color=Color("ffedcf")
	sun.light_energy=1.25
	v.add_child(sun)
	v.msaa_3d=Viewport.MSAA_2X
	v.size=Vector2i(8*168,12*168)
	cam.size=v.size.y/60.
	cam.position=cam.basis.z*45.
	for h in 22:
		for form in 2:
			for row in 12:
				for col in 8:
					var a=Rig.new()
					v.add_child(a)
					a.setup(Rig.HEROES[h])
					a.rotation.y=TAU*col/8.
					a.position=Vector3((col-3.5)*2.8,0,((row-5.5)*2.8+.59)/.755)
					if form: a.dress(1,false)
					if row in [9,10]: a.throw_time=.046 if row==9 else .125
					if row==11: a.action=.28
					a.phase=(row-1)/8. if row in range(1,9) else 0.
					a.stride=1. if row in range(1,9) else 0.
					a.clock=row*.08
					a.pose(.0002 if a.stride else 0.,0.)
			await snap("hero"+str(h+22*form),true)
			for a in v.get_children():
				if a is Rig: a.free()
	v.msaa_3d=Viewport.MSAA_DISABLED
	v.size=Vector2i(12*320,3*288)
	cam.size=v.size.y/60.
	for group in 9:
		for row in 3:
			for col in 12:
				var a=preload("res://kingdom/creature.gd").new()
				v.add_child(a)
				a.init(group*3+row,Vector3((col-5.5)*320./60.,0,((row-1)*288.+49.)/45.3),1)
				a.facing=Vector3.RIGHT
				a.velocity=Vector3.RIGHT*3
				a.age=col*.061
				a.step=TAU*col/8.
				a.rig.phase=col/8.
				a.roll=a.step
				if col>=8:
					a.enter("wind" if col==8 else "attack",1.)
					a.timer=[.23,.8,.5,.18][col-8]
				if a.species==12:
					a.rig.rotation.y=PI/2
					a.paper.amount=1.
					a.paper.cycle=col/8.
					a.paper.heading=Vector2.RIGHT
				a.paper.paint(a)
		await snap("mob"+str(group),true)
		for a in v.get_children():
			if a is CharacterBody3D: a.free()
	quit()
