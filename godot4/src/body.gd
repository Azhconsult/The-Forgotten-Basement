extends CharacterBody3D
const Rig = preload("res://src/rig.gd")
var rig := Rig.new()
const Paper = preload("res://src/paper.gd")
var paper: Paper

func set_style(drawn: bool):
	if kind=="Rogue":
		rig.enamel.set_shader_parameter("trim_light",drawn)
		rig.visible = true
		return
	if not paper:
		paper = preload("res://src/bestiary_paper.gd").new()
		add_child(paper)
	var show_paper := drawn and rig.kind in ["Weaver","BlueFly","Grub"]
	rig.visible = not show_paper
	if paper:
		paper.visible = show_paper
		if show_paper:
			paper.paint(self)

var previous=Vector3.ZERO
var kind: String
var radius: float
var route: Array[Vector3] = []
var repath := 0.0
var steering := Vector3.ZERO
var facing := Vector3.BACK
var speed := 0.0
var hp := 0.0
var marks
var serial := 0
var max_hp := 0
var life_cap := 0.
var cooldown := 0.0
var invulnerable := 0.0
var recoil := Vector3.ZERO
var age := 0.0
var dash := 0.0
var dash_cd := 0.0
var slow := 0.0
var hurt := 0.0
var flash := StandardMaterial3D.new()

func setup(actor: String, life: int, pace: float, size: float):
	kind = actor
	hp = life
	max_hp = life
	life_cap = life
	speed = pace
	radius = size
	motion_mode = MOTION_MODE_FLOATING
	axis_lock_linear_y = true
	collision_layer = 2 if kind == "Rogue" else 4
	collision_mask = 1 if kind == "BlueFly" else 9
	var shape := CollisionShape3D.new()
	shape.shape = SphereShape3D.new()
	shape.shape.radius = radius
	add_child(shape)
	add_child(rig)
	rig.setup(kind)
	flash.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	flash.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	flash.albedo_color = Color(1,0.68,0.39,0.7)

func hit(amount, impulse):
	if invulnerable > 0 or hp <= 0:
		return false
	hp = maxf(0.,snappedf(hp-amount,.0001))
	recoil = impulse
	invulnerable = 0.92 if kind == "Rogue" else 0.075
	hurt = 0.085
	for mesh in rig.find_children("*","MeshInstance3D",true,false):
		mesh.material_overlay = flash
	return true

func _process(_dt):
	if paper and paper.is_visible_in_tree() and (not get_parent().get("stage") or not get_parent().drawn):
		paper.paint(self)

func walk(dt: float, movement: Vector3, aim: Vector3):
	previous=position
	age += dt
	cooldown -= dt
	invulnerable -= dt
	slow -= dt
	dash_cd -= dt
	dash -= dt
	if hurt > 0:
		hurt -= dt
		if hurt <= 0:
			for mesh in rig.find_children("*","MeshInstance3D",true,false):
				mesh.material_overlay = null
	if aim.length_squared() > 0.001:
		facing = aim.normalized()
	rig.rotation.y = lerp_angle(rig.rotation.y,atan2(facing.x,facing.z),minf(1,dt*19))
	velocity = movement * (0.45 if slow > 0 else 1.0) + recoil
	recoil = recoil.move_toward(Vector3.ZERO,dt*32)
	var from := position
	move_and_slide()
	var flat=kind!="Rogue" and not rig.visible and get_parent().get("stage")
	if flat:
		rig.advance_phase(position.distance_to(from),dt)
	else:
		rig.pose(position.distance_to(from),dt)
	if kind == "Rogue":
		rig.tilt((position-from)/(speed*dt) if dash<=0 else Vector3.ZERO,dt)
	if kind == "Grub":
		rig.follow_path(flat)
		paper.advance(self,position.distance_to(from),dt)
	if kind == "BlueFly":
		rig.position.y = 0.11*sin(age*7.0)
	rig.rotation.x = 0.35 if dash > 0 else 0.0
