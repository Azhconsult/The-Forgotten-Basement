extends Node3D
const Rig = preload("res://src/rig.gd")
# model, display name, elevation of focus, magnification, shadow radius
const ACTORS = [
	["Rogue", "Разбойник", 1.05, 4.1, 19],
	["Weaver", "Ткач", 0.62, 3.8, 29],
	["BlueFly", "Синяя мушка", 0.88, 4.6, 15],
	["Grub", "Землерой", 0.43, 4.5, 20]
]
var index := 0
var moving := true
var rig: Rig
var lamp_position: Vector3

func select(step: int):
	if rig:
		rig.free()
	index = posmod(index+step,ACTORS.size())
	var actor: Array = ACTORS[index]
	rig = Rig.new()
	add_child(rig)
	rig.setup(actor[0])
	rig.rotation.y = -0.38
	get_parent().focus_on(Vector3.UP*actor[2],actor[3])

func advance(dt: float):
	var turn := int(Input.is_physical_key_pressed(KEY_D))-int(Input.is_physical_key_pressed(KEY_A))
	rig.rotation.y += turn*dt*2.6
	if moving:
		var speed := 3.2 if index==0 else 1.5
		rig.pose(dt*speed,dt)
