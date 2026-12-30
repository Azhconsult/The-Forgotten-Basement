extends Node3D
const Rig = preload("res://src/rig.gd")
# model, display name, elevation of focus, magnification, shadow radius
const HERO_COUNT := 22
const ACTORS = [
	["Rogue", "Человек   ·   М", 1.13, 4, 20],
	["RogueF", "Человек   ·   Ж", 1.13, 4, 20],
	["Undead", "Нежить   ·   М", 1.13, 4, 20],
	["UndeadF", "Нежить   ·   Ж", 1.13, 4, 20],
	["Elf", "Эльф   ·   М", 1.14, 4, 18],
	["ElfF", "Эльф   ·   Ж", 1.14, 4, 18],
	["Orc", "Орк   ·   М", 1.2, 3.8, 24],
	["OrcF", "Орк   ·   Ж", 1.2, 3.8, 24],
	["Goblin", "Гоблин   ·   М", 0.96, 4.55, 17],
	["GoblinF", "Гоблин   ·   Ж", 0.96, 4.55, 17],
	["Tauren", "Таурен   ·   М", 1.32, 3.34, 26],
	["TaurenF", "Таурен   ·   Ж", 1.32, 3.34, 26],
	["Troll", "Тролль   ·   М", 1.34, 3.37, 21],
	["TrollF", "Тролль   ·   Ж", 1.34, 3.37, 21],
	["Demon", "Крылатый демон   ·   М", 1.27, 3.52, 20],
	["DemonF", "Крылатый демон   ·   Ж", 1.27, 3.52, 20],
	["Stag", "Оленелюд   ·   М", 1.37, 3.2, 20],
	["StagF", "Оленелюд   ·   Ж", 1.37, 3.2, 20],
	["Shark", "Акулолюд   ·   М", 1.2, 3.39, 24],
	["SharkF", "Акулолюд   ·   Ж", 1.2, 3.39, 24],
	["Aether", "Эфирид   ·   М", 1.25, 3.6, 17],
	["AetherF", "Эфирид   ·   Ж", 1.25, 3.6, 17],
	["Weaver", "Ткач", 0.62, 3.8, 29],
	["BlueFly", "Синяя мушка", 0.88, 4.6, 15],
	["Grub", "Землерой", 0.43, 4.5, 20]
]
var index := 0
var moving := true
var soaring := false
var rig: Rig
var partner: Rig
var paired := false
var lamp_position: Vector3
var elevation := 16.0
var backdrop := MeshInstance3D.new()
var studio := ShaderMaterial.new()

func _ready():
	studio.shader = preload("res://src/studio.gdshader")
	backdrop.mesh = QuadMesh.new()
	backdrop.material_override = studio
	backdrop.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(backdrop)

func select(step: int):
	var angle := -0.38
	var phase := 0.0
	var stride := 1.0
	if rig:
		angle = rig.rotation.y
		phase = rig.phase
		stride = rig.stride
		rig.free()
	age = 100.
	index = posmod(index+step,ACTORS.size())
	var actor: Array = ACTORS[index]
	rig = Rig.new()
	add_child(rig)
	rig.phase = phase
	rig.stride = stride
	rig.setup(actor[0],true)
	soaring = rig.kind.begins_with("Aether")
	rig.rotation.y = angle
	setup_pair()

func setup_pair():
	if partner:
		partner.free()
		partner = null
	rig.position.x = 0.
	if paired and index<HERO_COUNT:
		partner = Rig.new()
		add_child(partner)
		partner.phase = rig.phase
		partner.stride = rig.stride
		partner.lift = rig.lift
		partner.clock = rig.clock
		partner.setup(ACTORS[index^1][0],true)
		partner.rotation.y = rig.rotation.y+(-.85 if rig.race=="Shark" else .85)
		partner.position.y = rig.position.y
	transform_to(form,false)
	for unit in [rig,partner]:
		if unit and unit.kind in Rig.HEROES:
			unit.enamel.set_shader_parameter("trim_light",get_parent().drawn)
	frame()

func frame():
	var actor: Array = ACTORS[index]
	var room = get_parent()
	room.camera.rotation.x = -deg_to_rad(elevation) if index<HERO_COUNT else -asin(room.PITCH)
	var lift := rig.lift
	var zoom: float = actor[3]*(1.0-.12*lift)
	var focus: float = actor[2]+.32*lift+.085
	if partner:
		zoom *= .79
		var half := 208./(40.*zoom)
		rig.position.x = -half
		partner.position.x = half
		focus += .07
	room.focus_on(Vector3.UP*focus,zoom)
	backdrop.visible = index<HERO_COUNT
	if backdrop.visible:
		var camera: Camera3D = room.camera
		backdrop.transform = camera.transform.translated(-camera.basis.z*40.0)
		backdrop.mesh.size = Vector2(16.0/9,1)*camera.size
		studio.set_shader_parameter("foot_y",0.5+camera.basis.z.z*focus/camera.size)
		studio.set_shader_parameter("tilt",camera.basis.z.y)
		studio.set_shader_parameter("pair_offset",208./960. if partner else 0.)

func advance(dt: float):
	var turn := int(Input.is_physical_key_pressed(KEY_D))-int(Input.is_physical_key_pressed(KEY_A))
	rig.rotation.y += turn*dt*2.6
	if partner:
		partner.rotation.y = rig.rotation.y+(-.85 if rig.race=="Shark" else .85)
	if index<HERO_COUNT:
		var change := int(Input.is_physical_key_pressed(KEY_W))-int(Input.is_physical_key_pressed(KEY_S))
		if change:
			elevation = clampf(elevation+change*dt*40,6,55)
			frame()
	if moving:
		age += dt
		if rig.race=="Demon":
			soaring = age>=.14 and age<4.14
		rig.action = age
		if partner:
			partner.action = age
		var old := rig.lift
		rig.lift = move_toward(old,1.0 if soaring else 0.0,dt*3.4)
		rig.position.y = rig.lift*(.49+.08*sin(rig.clock*9.5))
		if rig.lift!=old:
			frame()
		var speed := 2.85 if index<HERO_COUNT else 1.5
		rig.pose(dt*speed*(1.0-rig.lift),dt)
		if index<HERO_COUNT:
			rig.tilt(rig.global_basis.z.normalized(),dt)
		if partner:
			partner.lift = rig.lift
			partner.position.y = rig.position.y
			partner.pose(dt*speed*(1.0-rig.lift),dt)
			partner.tilt(partner.global_basis.z.normalized(),dt)

var form := 0
var age := 100.
func transform_to(value: int,animate:=true):
	form = posmod(value,10)
	for unit in [rig,partner]:
		if unit:
			unit.dress(form,animate)

func play():
	if index<HERO_COUNT and rig.race!="Aether":
		moving = true
		age = 0.
		for unit in [rig,partner]:
			if unit:
				unit.bearing = unit.rotation.y
