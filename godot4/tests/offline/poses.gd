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
	if not legacy and "--changes" not in args:
		fx = load("res://src/effects.gd")
	if "--changes" in args:
		changes(room)
		return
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
	if not legacy and "--changes" not in args:
		for unit in [view.rig,view.partner]:
			output.store_32(4)
			vec(cam.global_transform.affine_inverse()*unit.global_position)
			fx.draw(self,unit,Vector2(.98,0),true)
	output.store_32(5)

func stroke(code,a,b,col,width):
	if "--changes" in args:
		a /= 40.
		b /= 40.
		width /= 40.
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

# Both rigs use the same camera and gait phase. Substitute only the earlier
# mesh and authored scale for the left side. No CP39 files in the exported game.
func changes(room):
	var keys = load("res://tests/check.gd").new()
	keys.press(room,KEY_F4)
	keys.press(room,KEY_V)
	var view = room.preview
	var camera = room.camera
	camera.rotation.x = -deg_to_rad(26.)
	for index in view.HERO_COUNT:
		var name: String = view.ACTORS[index][0]
		var path := "res://assets/"+name+".glb"
		var current = load(path)
		var old = load("res://assets/compare_cp39/"+name+".glb")
		old.take_over_path(path)
		view.rig.setup(name,true)
		current.take_over_path(path)
		view.partner.setup(name)
		room.focus_on(Vector3.UP*1.04,3.83)
		for unit in [view.rig,view.partner]:
			unit.position = Vector3.RIGHT*(-1.41 if unit==view.rig else 1.41)
			unit.phase = 0.
			unit.stride = 1.
			unit.clock = 0.
		for frame in 42:
			for unit in [view.rig,view.partner]:
				unit.rotation.y = .79*sin(TAU*frame/42.-.7)
				unit.pose(.118,1./24.)
			render(room,view.ACTORS[index][1],"H3                                      H3.1")
	var h = room.hero
	h.rig.setup("Rogue")
	var stones = load("res://src/stones.gd")
	var combat = room.fight
	var book = room.sets
	book.enabled = true
	for theme in range(10):
		if theme:
			book.cursor = theme
			book.grant()
		combat.shoot(h,Vector3.RIGHT)
		var shot = combat.shots.pop_back()
		for frame in 36:
			output.store_32(3)
			output.store_float(2.85)
			output.store_pascal_string("Бросок камня   ·   замедлено")
			output.store_pascal_string("Без предметов" if not theme else book.NAMES[theme]+"    /    "+book.last_equipped)
			output.store_32(4)
			var age := float(frame)/35.*.23
			vec(Vector3(-1.78+age*shot.vel.x,.04,0.))
			stones.draw(self,Vector2.ZERO,Vector2.RIGHT,shot.life-age,shot.stone)
			output.store_32(5)
	finish()
	quit()

func draw_polyline(points,col,width,aa):
	for j in range(1,points.size()):
		draw_line(points[j-1],points[j],col,width,aa)

func draw_colored_polygon(points,col):
	output.store_32(10)
	output.store_32(points.size())
	for x in [col.r,col.g,col.b,col.a]:
		output.store_float(x)
	for v in points:
		output.store_float(v.x/40.)
		output.store_float(v.y/40.)
