extends SceneTree
# Diagnostic exporter for machines with no window server. All poses and VFX
# come from the running game. Geometry is written only once per mesh.
var output: FileAccess
var shapes := {}
var args := OS.get_cmdline_user_args()
var legacy := "--legacy" in args
var fx
func _initialize():
	call_deferred("start")

func start():
	output = FileAccess.open(OS.get_environment("POSES"),FileAccess.WRITE)
	var room = load("res://room.tscn").instantiate()
	root.add_child(room)
	room.set_physics_process(false)
	if not legacy:
		fx = load("res://src/effects.gd")
	await load(OS.get_environment("REEL")).run(room,self)

func vec(v):
	for i in [v.x,v.y,v.z]:
		output.store_float(i)

func matrix(t):
	vec(t.basis.x)
	vec(t.basis.y)
	vec(t.basis.z)
	vec(t.origin)

func emit_mesh(m,s,camera):
	var a = m.mesh
	if not shapes.has(a):
		shapes[a] = shapes.size()+1
		output.store_32(1)
		output.store_32(shapes[a])
		var arrays = a.surface_get_arrays(0)
		var skin := arrays[10]!=null
		output.store_32(arrays[0].size())
		output.store_32(arrays[12].size())
		output.store_32(int(skin))
		for j in [0,1,3,10,11,12]:
			if arrays[j]!=null:
				output.store_buffer(arrays[j].to_byte_array())
	output.store_32(2)
	output.store_32(shapes[a])
	var t: Transform3D = camera.global_transform.affine_inverse()
	if m.skin:
		output.store_32(m.skin.get_bind_count())
		for j in m.skin.get_bind_count():
			var id = s.find_bone(m.skin.get_bind_name(j))
			matrix(t*s.global_transform*s.get_bone_global_pose(id)*m.skin.get_bind_pose(j))
	else:
		output.store_32(1)
		matrix(t*m.global_transform)

func render(room,title,sub):
	var view = room.preview
	var cam = room.camera
	output.store_32(3)
	output.store_float(cam.size)
	output.store_pascal_string(title)
	output.store_pascal_string(sub)
	for unit in [view.rig,view.partner]:
		for m in unit.model.find_children("*","MeshInstance3D",true,false):
			if m.visible and m.mesh:
				emit_mesh(m,unit.skeleton,cam)
	if not legacy:
		for unit in [view.rig,view.partner]:
			output.store_32(4)
			vec(cam.global_transform.affine_inverse()*unit.global_position)
			fx.draw(self,unit,Vector2(.98,0),true)
	output.store_32(5)

func stroke(code,a,b,col,width):
	output.store_32(code)
	for n in [a.x,a.y,b.x,b.y,col.r,col.g,col.b,col.a,width]:
		output.store_float(n)

func draw_line(a,b,hue,width,_aa):
	stroke(6,a,b,hue,width)
func draw_circle(a,r,hue):
	stroke(7,a,a,hue,r)
func draw_texture_rect(_tex,rect,_tile):
	stroke(8,rect.position,rect.size,Color.WHITE,0.)
func finish():
	output.store_32(0)
	output.close()

func draw_texture_rect_region(_tex,rect,region):
	stroke(9,rect.position,rect.size,Color.WHITE,region.position.x)
