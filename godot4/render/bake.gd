extends SceneTree
# B1 projection, but the assembly is sampled in game metres with authored lean.
const Rig=preload("res://src/rig.gd")
const PITCH=.755
var v=SubViewport.new()
var cam=Camera3D.new()
var out=ProjectSettings.globalize_path("res://frames/")
var db={"schema":1,"engine":"4.8","pitch":PITCH,"light":"hero.gdshader + line.gdshader, trim_light","yaw_step":PI/4,"samples":{},"source":{}}
func _initialize(): call_deferred("run")
func run():
	v.own_world_3d=true
	v.transparent_bg=true
	v.msaa_3d=Viewport.MSAA_2X
	root.add_child(v)
	cam.projection=Camera3D.PROJECTION_ORTHOGONAL
	cam.rotation.x=-asin(PITCH)
	v.add_child(cam)
	cam.position=cam.basis.z*50.
	for f in ["rig.gd","gait.gd","hero.gdshader","line.gdshader"]:
		db.source[f]=FileAccess.get_sha256("res://src/"+f)
	if "--variants" in OS.get_cmdline_user_args():
		out=OS.get_environment("OUT")+"/"
		for px in [168,256,336]:
			for n in [8,16,24]: await bake("Stag",px,n)
	else:
		for name in Rig.HEROES: await bake(name,256,16)
		var file=FileAccess.open(out+"book.json",FileAccess.WRITE)
		file.store_string(JSON.stringify(db,"\t"))
		file.close()
	quit()
func bake(name,px,n):
	var start=Time.get_ticks_usec()
	var ppm=px/3.2
	if name.begins_with("Shark"): px=384
	var pivot=Vector2i(px/2,roundi(px*(.54 if name.begins_with("Shark") else .7)))
	var frames=[]
	var box=Rect2i()
	for first in range(0,n+1,6):
		var rows=mini(6,n+1-first)
		v.size=Vector2i(px*8,px*rows)
		cam.size=v.size.y/ppm
		var batch=[]
		for row in rows:
			for col in 8:
				var a=Rig.new()
				v.add_child(a)
				batch.append(a)
				a.setup(name)
				var k=row+first
				a.rotation.y=col*TAU/8.
				var at=Vector2(Vector2i(col,row)*px+pivot-v.size/2)/ppm
				a.position=Vector3(at.x,0,at.y/PITCH)
				a.phase=maxi(0,k-1)/float(n)
				a.clock=a.phase*a.Gait.METRES[a.race]/5.6
				a.stride=1. if k else 0.
				a.pose(0,0)
				if k: a.tilt(Vector3.BACK.rotated(Vector3.UP,a.rotation.y),1.)
		v.render_target_update_mode=SubViewport.UPDATE_ONCE
		await RenderingServer.frame_post_draw
		var image=v.get_texture().get_image()
		for a in batch: a.free()
		for i in rows*8:
			var cell=image.get_region(Rect2i((i%8)*px,(i/8)*px,px,px))
			var used=cell.get_used_rect()
			if not used.has_area() or not Rect2i(1,1,px-2,px-2).encloses(used):
				printerr("CLIP ",name," ",i," ",used)
				quit(2)
				return
			box=box.merge(used) if box.has_area() else used
			frames.append(cell)
	box=box.grow(3)
	var atlas=Image.create(box.size.x*8,box.size.y*(n+1),false,Image.FORMAT_RGBA8)
	for i in frames.size(): atlas.blit_rect(frames[i],box,Vector2i(i%8,i/8)*box.size)
	atlas.fix_alpha_edges()
	var file=out+name+".png"
	if atlas.save_png(file)!=OK: quit(3)
	var p=pivot-box.position
	db.samples[name]={"sha256":FileAccess.get_sha256("res://models/"+name+".glb"),"px_m":ppm,"pivot":[p.x,p.y],"cell":[box.size.x,box.size.y],"steps":n,"metres":Rig.Gait.METRES[name.trim_suffix("F")],"rows":"idle, walk 0..steps-1. Distance clock. No gameplay events.","layer":"body","png":FileAccess.get_sha256(file)}
	print("ATLAS ",name," ",px," ",n," ",atlas.get_size()," ",atlas.get_data_size()," ",FileAccess.open(file,FileAccess.READ).get_length()," ",(Time.get_ticks_usec()-start)/1000)
