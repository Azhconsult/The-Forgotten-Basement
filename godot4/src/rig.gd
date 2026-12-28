extends Node3D
# In-place Blender cycles. CharacterBody3D drives actual travel.
var player: AnimationPlayer
var skeleton: Skeleton3D
var model: Node3D
var anchor: int
var phase := 0.0
var kind: String

func setup(actor: String):
	if model:
		model.free()
	kind = actor
	model = load("res://assets/" + kind + ".glb").instantiate()
	add_child(model)
	player = model.find_child("AnimationPlayer", true, false)
	skeleton = model.find_children("*", "Skeleton3D", true, false)[0]
	var pigment := ShaderMaterial.new()
	if actor in ["Rogue","Undead"]:
		scale = Vector3.ONE*0.84
		pigment.shader = preload("res://src/hero.gdshader")
		var line := ShaderMaterial.new()
		line.shader = preload("res://src/line.gdshader")
		pigment.next_pass = line
	else:
		pigment.shader = preload("res://src/pigment.gdshader")
		pigment.set_shader_parameter("luminous",true)
	model.find_children("*","MeshInstance3D",true,false)[0].material_override = pigment
	anchor = skeleton.find_bone("Root")
	player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	player.play(kind + "_Locomotion")
	pose(0.0, 0.0)

func pose(distance: float, dt: float):
	phase = fposmod(phase + (dt * 1.65 if kind == "BlueFly" else distance / (2.84 if kind in ["Rogue","Undead"] else 1.9)), 1.0)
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
		var bone := skeleton.find_bone("Ring"+str(ring))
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
		var base := skeleton.get_bone_pose_position(bone)
		skeleton.set_bone_pose_position(bone,base+root_inverse*Vector3.RIGHT*offset)
