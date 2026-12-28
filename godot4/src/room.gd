extends Node3D
const Body = preload("res://src/body.gd")
const Masonry = preload("res://src/masonry.gd")
const PITCH := 0.755
const UNIT := 40.0
const CENTER := Vector2(480,270)
const Inspection = preload("res://src/inspect.gd")
var preview: Inspection
var hero: Body
var camera := Camera3D.new()
var backdrop := Masonry.new()
var lights := []
var props := []
var elapsed := 0.0
var fight := preload("res://src/fight.gd").new()
var paused := false
var show_fps := false
var dash_requested := false

func world(point: Vector2) -> Vector3:
	var d := (point-CENTER)/UNIT
	return Vector3(d.x,0,d.y/PITCH)

func screen(pos: Vector3) -> Vector2:
	return CENTER + Vector2(pos.x,pos.z*PITCH-pos.y*sqrt(1.0-PITCH*PITCH))*UNIT

func solid(at: Vector3, extent: Vector3, layer: int):
	var obstacle := StaticBody3D.new()
	var shape := CollisionShape3D.new()
	shape.shape = BoxShape3D.new()
	shape.shape.size = extent
	obstacle.collision_layer = layer
	obstacle.add_child(shape)
	add_child(obstacle)
	obstacle.position = at

func add_prop(key: String,x: int,y: int,width: int):
	var pos := world(Vector2(x,y))
	var size := width/UNIT
	solid(pos,Vector3(size*0.8,2,size*0.68),8)
	props.append([pos,size*0.55])
	var sprite := Sprite3D.new()
	sprite.texture = load("res://assets/"+key+".png")
	sprite.pixel_size = size/sprite.texture.get_width()
	sprite.position = pos + Vector3.UP*0.02
	sprite.offset.y = sprite.texture.get_height()*0.30
	sprite.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sprite.shaded = false
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.alpha_scissor_threshold = 0.35
	add_child(sprite)

func spawn(kind, point, life, pace, radius) -> Body:
	var body := Body.new()
	add_child(body)
	body.position = world(point)
	body.setup(kind,life,pace,radius)
	return body

func _ready():
	var layer := CanvasLayer.new()
	layer.layer = -2
	add_child(layer)
	layer.add_child(backdrop)
	backdrop.scale = Vector2.ONE*1280.0/960.0
	var shadows = preload("res://src/shadows.gd").new()
	shadows.scene = self
	shadows.scale = backdrop.scale
	layer.add_child(shadows)
	get_tree().process_frame.connect(shadows.queue_redraw)
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 540.0/UNIT
	camera.rotation.x = -asin(PITCH)
	camera.position = camera.basis.z * 28
	camera.make_current()
	var env := Environment.new()
	env.background_mode = Environment.BG_CANVAS
	env.background_canvas_max_layer = -1
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("dfdaff")
	env.ambient_light_energy = 0.65
	var atmosphere := WorldEnvironment.new()
	atmosphere.environment = env
	add_child(atmosphere)
	var sun := DirectionalLight3D.new()
	add_child(sun)
	sun.rotation_degrees = Vector3(-48,-35,0)
	sun.light_color = Color("ffedcf")
	sun.light_energy = 1.25
	for x in [404, 556, 480]:
		var lamp := OmniLight3D.new()
		lamp.light_color = Color("ffad54")
		lamp.position = world(Vector2(x,137))+Vector3.UP*1.9
		lamp.omni_range = 5.5
		add_child(lamp)
		lights.append(lamp)
	for x in [46,914]:
		solid(world(Vector2(x,270)),Vector3(1,3,20),1)
	for y in [101,489]:
		solid(world(Vector2(480,y)),Vector3(26,3,1),1)
	solid(world(Vector2(79,281)),Vector3(1.25,3,4.6),1)
	add_prop("stone",215,165,61)
	add_prop("urn",295,157,44)
	add_prop("crystals",382,167,63)
	add_prop("jar",578,398,49)
	add_prop("stone",745,399,62)
	hero = spawn("Rogue",Vector2(550,278),7,5.6,0.36)
	fight.setup(self)
	var hud := preload("res://src/hud.gd").new()
	hud.scene = self
	hud.scale = backdrop.scale
	var interface := CanvasLayer.new()
	interface.layer = 2
	add_child(interface)
	interface.add_child(hud)
	if "--bench" in OS.get_cmdline_user_args():
		var bench = preload("res://tests/bench.gd").new()
		await bench.run(self)
		return
	if "--check" in OS.get_cmdline_user_args():
		var suite = preload("res://tests/check.gd").new()
		await suite.run(self)
		return
	if "--shot" in OS.get_cmdline_user_args() or "--film" in OS.get_cmdline_user_args():
		await preload("res://tests/capture.gd").new().run(self,"--film" in OS.get_cmdline_user_args())

func toggle_preview():
	var entering := preview == null
	for child in get_children():
		if child is CharacterBody3D or child is Sprite3D:
			child.visible = not entering
	if entering:
		preview = Inspection.new()
		add_child(preview)
		preview.lamp_position = lights[2].position
		lights[2].position = Vector3(-1,1.9,0.5)
		preview.select(int(hero.rig.kind == "Undead"))
	else:
		lights[2].position = preview.lamp_position
		preview.free()
		preview = null
		camera.rotation.x = -asin(PITCH)
		focus_on(Vector3.ZERO,1.0)

func focus_on(focus: Vector3, zoom: float):
	camera.size = (540.0/UNIT)/zoom
	camera.position = camera.basis.z*28 + focus
	var layer := backdrop.get_parent() as CanvasLayer
	layer.scale = Vector2.ONE*zoom
	var projected := CENTER + Vector2(focus.x,camera.basis.z.y*focus.z-camera.basis.z.z*focus.y)*UNIT
	layer.offset = (CENTER - projected*zoom)*backdrop.scale

func keyboard(left,right,up,down) -> Vector3:
	return Vector3(int(Input.is_physical_key_pressed(right))-int(Input.is_physical_key_pressed(left)),0,int(Input.is_physical_key_pressed(down))-int(Input.is_physical_key_pressed(up))).normalized()

func _physics_process(dt):
	if preview:
		preview.advance(dt)
		return
	if paused:
		return
	elapsed += dt
	var move := keyboard(KEY_A,KEY_D,KEY_W,KEY_S)
	var aim := keyboard(KEY_LEFT,KEY_RIGHT,KEY_UP,KEY_DOWN)
	if Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		var mouse := get_viewport().get_mouse_position()/backdrop.scale
		aim = hero.position.direction_to(world(mouse+Vector2(0,16)))
	fight.tick(dt,move,aim,dash_requested)
	dash_requested = false
	lights[2].position = hero.position + Vector3(-1,1.9,0.5)
	for i in range(3):
		lights[i].light_energy = (0.85 if i == 2 else 3.0) + 0.13*sin(elapsed*11+i)

func _unhandled_key_input(event):
	if not event.pressed or event.echo:
		return
	var key = event.physical_keycode
	if key == KEY_F2:
		var form := "Undead" if hero.rig.kind=="Rogue" else "Rogue"
		if preview and preview.index<2:
			form = "Undead" if preview.index==0 else "Rogue"
		hero.rig.setup(form)
		if hero.hurt>0:
			hero.rig.model.find_children("*","MeshInstance3D",true,false)[0].material_overlay = hero.flash
		if preview:
			preview.select(int(form=="Undead")-preview.index)
		return
	if key == KEY_F4 and not event.alt_pressed:
		toggle_preview()
		return
	if preview and key not in [KEY_F10, KEY_F11]:
		match key:
			KEY_ESCAPE:
				toggle_preview()
			KEY_RIGHT,KEY_TAB:
				preview.select(1)
			KEY_LEFT:
				preview.select(-1)
			KEY_SPACE:
				preview.moving = not preview.moving
		return
	match key:
		KEY_F3:
			show_fps = not show_fps
		KEY_F10,KEY_F11:
			get_window().mode = Window.MODE_FULLSCREEN if get_window().mode != Window.MODE_FULLSCREEN else Window.MODE_WINDOWED
		KEY_R:
			get_tree().reload_current_scene()
		KEY_P,KEY_ESCAPE:
			paused = not paused
		KEY_SHIFT,KEY_SPACE:
			dash_requested = not paused
