extends Node3D
const Rig = preload("res://src/rig.gd")
const PITCH := 0.755
var rigs := []

func _ready():
	var camera := Camera3D.new()
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 13.5
	camera.rotation.x = -asin(PITCH)
	camera.position = camera.basis.z * 28
	camera.make_current()
	var sun := DirectionalLight3D.new()
	add_child(sun)
	sun.rotation_degrees = Vector3(-48,-35,0)
	sun.light_energy = 1.8
	for kind in ["Rogue","BlueFly","Weaver","Grub"]:
		var rig := Rig.new()
		add_child(rig)
		rig.setup(kind)
		rig.position.x = (rigs.size()-1.5)*3
		rigs.append(rig)
		print(kind," joints=",rig.skeleton.get_bone_count())

func _process(dt):
	for rig in rigs:
		rig.pose(dt*2,dt)
