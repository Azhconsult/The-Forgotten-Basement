extends Node3D
# Blender bakes travel into every rigid joint. Follow the centre joint so that
# CharacterBody3D remains the only source of displacement, including at loops.
var player: AnimationPlayer
var skeleton: Skeleton3D
var model: Node3D
var anchor: int
var phase := 0.0
var kind: String

func setup(actor: String):
	kind = actor
	model = load("res://assets/" + kind + ".glb").instantiate()
	add_child(model)
	player = model.find_child("AnimationPlayer", true, false)
	skeleton = model.find_children("*", "Skeleton3D", true, false)[0]
	if actor=="Rogue":
		var pigment := ShaderMaterial.new()
		pigment.shader = preload("res://src/pigment.gdshader")
		pigment.set_shader_parameter("luminous",actor!="Rogue")
		model.find_children("*","MeshInstance3D",true,false)[0].material_override= pigment
	elif not OS.get_cmdline_user_args().has("--unbatched"):
		preload("res://src/batch.gd").combine(skeleton,kind)
	anchor = 0 if kind == "Rogue" else (15 if kind == "Grub" else 1)
	player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	player.play(kind + "_Locomotion")
	pose(0.0, 0.0)

func pose(distance: float, dt: float):
	phase = fposmod(phase + (dt * 1.65 if kind == "BlueFly" else distance / (2.84 if kind == "Rogue" else 1.9)), 1.0)
	player.seek(phase * player.current_animation_length, true)
	player.advance(0)
	model.position.z = -skeleton.get_bone_global_pose(anchor).origin.z

# Trail sampled at fixed ground distance. Bend each of the five Grub rings
# around the path, retaining the longitudinal compression from the GLB.
var trail: Array[Vector3] = []
func follow_path():
	var at := global_position
	if trail.is_empty() or at.distance_squared_to(trail[0]) > 0.0036:
		trail.push_front(at)
		if trail.size() > 15:
			trail.pop_back()
	if trail.size() < 3:
		return
	var root_inverse := skeleton.get_bone_global_pose(0).basis.inverse()
	var local_axis := global_basis.inverse()
	var centre := skeleton.get_bone_global_pose(anchor).origin.z
	for ring in range(2):
		var bone := 1+ring*7
		var distance := centre - skeleton.get_bone_global_pose(bone).origin.z
		var point := at
		for past in trail:
			var segment := point.distance_to(past)
			if distance <= segment:
				point = point.move_toward(past,distance)
				break
			distance -= segment
			point = past
		var offset := clampf((local_axis*(point-at)).x,-0.25,0.25)
		for index in range(bone,bone+7):
			var base := skeleton.get_bone_pose_position(index)
			skeleton.set_bone_pose_position(index,base+root_inverse*Vector3.RIGHT*offset)
