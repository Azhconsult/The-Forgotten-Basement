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
var scenery := []
var descent
const ORIGINAL := [["stone",215,165,61],["urn",301,174,103],["crystals",382,167,63],["jar",578,402,83],["stone",745,399,62]]

func clear_props():
	for node in scenery:
		node.free()
	scenery.clear()
	props.clear()

func original_room():
	clear_props()
	backdrop.modulate = Color.WHITE
	for p in ORIGINAL:
		add_prop(p[0],p[1],p[2],p[3])

func start_descent(number := -1,hard := false):
	descent = null
	restart(1)
	descent = preload("res://src/descent.gd").new()
	descent.hard = hard
	descent.begin(self,randi_range(1000,9999) if number<0 else number)

func end_descent():
	descent = null
	original_room()
	restart(0)

const EXIT := Vector2(480,134)
var stage
var meter=preload("res://render/meter.gd").new()
var actors := SubViewport.new()

func resize_actors():
	actors.size = get_viewport().get_texture().get_size()

var elapsed := 0.0
var fight := preload("res://src/fight.gd").new()
var sets := preload("res://src/sets.gd").new()
var slow_motion := false
var paused := false
var mixing := false
var inventory := false
var slot := 0
var recipe := 0
var drawn := true

func toggle_style():
	drawn = not drawn
	hero.set_style(drawn)
	for enemy in fight.foes:
		enemy.set_style(drawn)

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
	if layer==8:
		scenery.append(obstacle)

func add_prop(key: String,x: int,y: int,width: int):
	var pos := world(Vector2(x,y))
	var size := width/UNIT
	var footprint := 0.41 if key=="urn" else 0.72 if key=="jar" else 0.8
	var extent := Vector3(size*footprint,2,size*footprint*0.78)
	solid(pos,extent,8)
	props.append([pos,size*footprint*0.69,extent*0.5])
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
	scenery.append(sprite)

func spawn(kind, point, life, pace, radius) -> Body:
	var body := Body.new()
	add_child(body)
	body.position = world(point)
	body.setup(kind,life,pace,radius)
	body.set_style(drawn)
	return body

func _ready():
	meter.scene=self
	add_child(meter)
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
	# Keep the arena on its own canvas even if no light-receiving 3D
	# surfaces remain after the last kill. Share the original physics world.
	get_viewport().disable_3d = true
	actors.transparent_bg = true
	actors.msaa_3d = Viewport.MSAA_2X
	actors.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(actors)
	resize_actors()
	get_viewport().size_changed.connect(resize_actors)
	actors.add_child(camera)
	var composite := TextureRect.new()
	composite.texture = actors.get_texture()
	composite.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	composite.size = Vector2(1280,720)
	composite.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(composite)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 540.0/UNIT
	camera.rotation.x = -asin(PITCH)
	camera.position = camera.basis.z * 28
	camera.make_current()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color.TRANSPARENT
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
	for x in [365, 595, 480]:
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
	original_room()
	hero = spawn("Rogue",Vector2(550,278),7,5.6,0.36)
	fight.setup(self)
	var hud := preload("res://src/hud.gd").new()
	hud.scene = self
	hud.scale = backdrop.scale
	var interface := CanvasLayer.new()
	interface.layer = 2
	add_child(interface)
	interface.add_child(hud)
	if DisplayServer.get_name()!="headless" and not "--legacy" in OS.get_cmdline_user_args() and not "--check" in OS.get_cmdline_user_args():
		stage=preload("res://render/stage.gd").new()
		stage.bind(self,composite)
	if "--descent" in OS.get_cmdline_user_args():
		await preload("res://tests/descent_demo.gd").run(self)
		return
	if "--relics" in OS.get_cmdline_user_args():
		await preload("res://tests/relic_demo.gd").run(self)
		return
	if "--elements" in OS.get_cmdline_user_args():
		await preload("res://tests/infusion_demo.gd").run(self)
		return
	if "--reel" in OS.get_cmdline_user_args():
		await preload("res://tests/reel.gd").run(self)
		return
	if "--lineup" in OS.get_cmdline_user_args():
		await preload("res://tests/lineup.gd").run(self)
		return
	if "--comparison" in OS.get_cmdline_user_args():
		await preload("res://tests/comparison.gd").run(self)
		return
	if "--flight" in OS.get_cmdline_user_args():
		await preload("res://tests/flight_demo.gd").run(self)
		return
	if "--chase" in OS.get_cmdline_user_args():
		await preload("res://tests/chase.gd").capture(self)
		return
	if "--bench" in OS.get_cmdline_user_args():
		var bench = preload("res://tests/bench.gd").new()
		await bench.run(self)
		return
	if "--check" in OS.get_cmdline_user_args() and not has_method("draw_world"):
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
		preview.select(Inspection.Rig.HEROES.find(hero.rig.kind))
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
	if paused or mixing or (descent and not descent.choices.is_empty()):
		return
	elapsed += dt
	var move := keyboard(KEY_A,KEY_D,KEY_W,KEY_S)
	var aim := keyboard(KEY_LEFT,KEY_RIGHT,KEY_UP,KEY_DOWN)
	if Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		var mouse := get_viewport().get_mouse_position()/backdrop.scale
		aim = hero.position.direction_to(world(mouse+Vector2(0,16)))
	if descent:
		descent.before(fight,dt)
	fight.tick(dt,move,aim,dash_requested)
	if descent:
		descent.after(self)
	dash_requested = false
	lights[2].position = hero.position + Vector3(-1,1.9,0.5)
	for i in range(3):
		lights[i].light_energy = (0.85 if i == 2 else 3.0) + 0.13*sin(elapsed*11+i)

func restart(selected: int,practice := false,veteran := false):
	mixing = false
	recipe = 0
	var form := hero.rig.kind
	sets = preload("res://src/sets.gd").new()
	for foe in fight.foes:
		foe.free()
	hero.free()
	hero = spawn("Rogue",Vector2(550,278),7,5.6,0.36)
	if form!="Rogue":
		hero.rig.setup(form)
		hero.set_style(drawn)
	backdrop.cleared = false
	backdrop.queue_redraw()
	dash_requested = false
	paused = false
	fight = preload("res://src/fight.gd").new()
	fight.setup(self,selected,practice,veteran)

func _unhandled_key_input(event):
	if not event.pressed or event.echo:
		return
	var key = event.physical_keycode
	if descent and descent.input(self,key):
		return
	if not descent and not preview and not mixing and key==KEY_F5:
		start_descent(-1,fight.veteran)
		return
	if not preview and key in [KEY_B,KEY_N]:
		if mixing and inventory!=(key==KEY_N):
			inventory = not inventory
			return
		inventory = key==KEY_N
		mixing = not mixing
		recipe = 0
		dash_requested = false
		return
	if mixing:
		if key==KEY_TAB:
			inventory = not inventory
			return
		if inventory and key not in [KEY_F8,KEY_F7,KEY_ESCAPE,KEY_ENTER]:
			match key:
				KEY_RIGHT,KEY_LEFT,KEY_UP,KEY_DOWN:
					var delta: int = {KEY_RIGHT:1,KEY_LEFT:-1,KEY_UP:-4,KEY_DOWN:4}[key]
					slot = posmod(slot+delta,12)
				KEY_SPACE:
					fight.gear.set_items(fight.gear.mask ^ (1<<slot),hero)
				KEY_0:
					fight.gear.set_items(0,hero)
				KEY_1,KEY_2,KEY_3,KEY_4,KEY_5,KEY_6,KEY_7,KEY_8,KEY_9,KEY_Q,KEY_W,KEY_E:
					slot = [KEY_1,KEY_2,KEY_3,KEY_4,KEY_5,KEY_6,KEY_7,KEY_8,KEY_9,KEY_Q,KEY_W,KEY_E].find(key)
					fight.gear.set_items(fight.gear.mask ^ (1<<slot),hero)
			return
		match key:
			KEY_ESCAPE,KEY_ENTER:
				mixing = false
			KEY_1,KEY_2,KEY_3,KEY_4,KEY_5:
				fight.mix.selected ^= 1<<(key-KEY_1)
				recipe = 0
			KEY_0:
				fight.mix.selected = 0
				recipe = 0
			KEY_LEFT,KEY_RIGHT:
				recipe += 1 if key==KEY_RIGHT else -1
			KEY_F8:
				toggle_range()
			KEY_F7:
				toggle_veteran()
		return
	if not preview and key==KEY_F7 and (not fight.started or paused or fight.outcome!="" or backdrop.cleared):
		toggle_veteran()
		return
	if not preview and key==KEY_F8:
		toggle_range()
		return
	var equip: bool = key == KEY_ENTER and preview != null and preview.index < Inspection.HERO_COUNT
	if key in [KEY_F2, KEY_G] or equip:
		var current := Inspection.Rig.HEROES.find(hero.rig.kind)
		if preview and preview.index<Inspection.HERO_COUNT:
			current = preview.index
		var next := current
		if key == KEY_F2:
			next = (current+2)%Inspection.HERO_COUNT
		elif key == KEY_G:
			next = current ^ 1
		var form: String = Inspection.Rig.HEROES[next]
		hero.rig.setup(form)
		hero.rig.dress(sets.active,false)
		hero.set_style(drawn)
		fight.flight.select(self)
		fight.power.switched(hero)
		if hero.hurt>0:
			hero.rig.model.find_children("*","MeshInstance3D",true,false)[0].material_overlay = hero.flash
		if equip:
			toggle_preview()
		elif preview:
			preview.select(next-preview.index)
		return
	if key == KEY_F4 and not event.alt_pressed:
		toggle_preview()
		return
	if key==KEY_Z:
		slow_motion = not slow_motion
		Engine.time_scale = .35 if slow_motion else 1.
		return
	if key==KEY_F6:
		toggle_style()
		if preview:
			for unit in [preview.rig,preview.partner]:
				if unit and unit.kind in Inspection.Rig.HEROES:
					unit.enamel.set_shader_parameter("trim_light",drawn)
		return
	if preview and key not in [KEY_F10, KEY_F11]:
		match key:
			KEY_ESCAPE:
				toggle_preview()
			KEY_V:
				if preview.index<Inspection.HERO_COUNT:
					preview.paired = not preview.paired
					preview.setup_pair()
			KEY_RIGHT,KEY_TAB:
				preview.select(posmod(preview.index+2,Inspection.HERO_COUNT)-preview.index if preview.partner else 1)
			KEY_LEFT:
				preview.select(posmod(preview.index-2,Inspection.HERO_COUNT)-preview.index if preview.partner else -1)
			KEY_Q:
				preview.play()
			KEY_E,KEY_T,KEY_C:
				if preview.index<Inspection.HERO_COUNT:
					preview.moving = true
					preview.transform_to(preview.form+1 if key==KEY_E else (0 if key==KEY_C else maxi(1,preview.form)))
			KEY_SPACE:
				preview.moving = not preview.moving
		return
	match key:
		KEY_L:
			if fight.practice and not paused and fight.foes.size()==3 and fight.shots.is_empty():
				var line: bool = fight.foes[1].position.z!=fight.foes[0].position.z
				fight.foes[1].position = world(Vector2(323,278) if line else Vector2(364,232))
				fight.foes[2].position = world(Vector2(235,278) if line else Vector2(364,324))
		KEY_Q:
			if not paused:
				fight.power.use(fight)
		KEY_E,KEY_I,KEY_T:
			if paused or fight.outcome!="":
				return
			var before: int = sets.active
			if key==KEY_E:
				sets.cursor = sets.cursor%9+1 if sets.enabled else 1
				sets.enabled = true
			elif sets.enabled and key==KEY_I:
				var previous := sets.last_equipped
				sets.grant()
				if previous!=sets.last_equipped:
					fight.mix.equip(sets.last_equipped)
					fight.gear.equip(sets.last_equipped,hero)
			elif sets.enabled and key==KEY_T:
				sets.select(sets.cursor,not fight.started or backdrop.cleared)
			if sets.active!=before:
				hero.rig.dress(sets.active)
		KEY_F3:
			show_fps = not show_fps
		KEY_F10,KEY_F11:
			get_window().mode = Window.MODE_FULLSCREEN if get_window().mode != Window.MODE_FULLSCREEN else Window.MODE_WINDOWED
		KEY_R:
			restart(fight.mode,fight.practice,fight.veteran)
		KEY_0,KEY_1,KEY_2,KEY_3:
			if not fight.started or paused or fight.outcome!="" or backdrop.cleared:
				restart(key-KEY_0,false,fight.veteran)
		KEY_P,KEY_ESCAPE:
			paused = not paused
		KEY_SHIFT,KEY_SPACE:
			dash_requested = not paused

func toggle_veteran():
	var bits := fight.mix.selected
	var loadout := fight.gear.mask
	restart(fight.mode,false,not fight.veteran)
	fight.mix.selected = bits
	fight.gear.set_items(loadout,hero)

func toggle_range():
	var bits := fight.mix.selected
	var loadout := fight.gear.mask
	restart(fight.mode,not fight.practice)
	fight.mix.selected = bits
	fight.gear.set_items(loadout,hero)
