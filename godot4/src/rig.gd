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
	anchor = 15 if kind == "Grub" else 1
	player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	player.play(kind + "_Locomotion")
	pose(0.0, 0.0)

func pose(distance: float, dt: float):
	phase = fposmod(phase + (dt * 1.65 if kind == "BlueFly" else distance / (2.84 if kind == "Rogue" else 1.9)), 1.0)
	player.seek(phase * player.current_animation_length, true)
	player.advance(0)
	model.position.z = -skeleton.get_bone_global_pose(anchor).origin.z
