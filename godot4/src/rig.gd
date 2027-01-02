extends Node3D
# In-place Blender cycles. CharacterBody3D drives actual travel.
const HEROES := ["Rogue", "RogueF", "Undead", "UndeadF", "Elf", "ElfF", "Orc", "OrcF", "Goblin", "GoblinF", "Tauren", "TaurenF", "Troll", "TrollF", "Demon", "DemonF", "Stag", "StagF", "Shark", "SharkF", "Aether", "AetherF"]
var lift := 0.0
var lean := Vector3.ZERO
var player: AnimationPlayer
var skeleton: Skeleton3D
var model: Node3D
var anchor: int
var clock := 0.0
var phase := 0.0
var stride := 0.0
const Gait = preload("res://src/gait.gd")
var kind: String
var race := ""
var wake := 0.

# Room scale uses the same torso landmark as wardrobe.bind. Keep the
# authored variants intact for inspection and never scale CharacterBody3D.
const BASE_SCALE := .84
var size_ratio := 1.
var throw_time := 1.
var throw_side := 1
func setup(actor: String, gallery := false):
	fast=false
	if model:
		model.free()
	kind = actor
	throw_time = 1.
	action = 100.
	flinch = 0.
	wake = 0.
	race = actor.trim_suffix("F")
	model = load("res://assets/" + kind + ".glb").instantiate()
	add_child(model)
	player = model.find_child("AnimationPlayer", true, false)
	skeleton = model.find_children("*", "Skeleton3D", true, false)[0]
	var pigment := ShaderMaterial.new()
	if actor in HEROES:
		size_ratio = 1.
		if not gallery and race!="Goblin":
			var waist := skeleton.get_bone_global_rest(skeleton.find_bone("Tunic")).origin.y
			var target := 1.14*.79*(.946 if actor.ends_with("F") else 1.)
			size_ratio = minf(1.,target/waist)
		scale = Vector3.ONE*(BASE_SCALE*size_ratio)
		pigment.shader = preload("res://src/hero.gdshader")
		pigment.set_shader_parameter("arcane",actor.begins_with("Aether"))
		pigment.set_shader_parameter("trim_light",true)
		var line := ShaderMaterial.new()
		line.shader = preload("res://src/line.gdshader")
		pigment.next_pass = line
		enamel = pigment
		wardrobe.bind(self)
	else:
		pigment.shader = preload("res://src/pigment.gdshader")
		pigment.set_shader_parameter("luminous",true)
	model.find_children("*","MeshInstance3D",true,false)[0].material_override = pigment
	anchor = skeleton.find_bone("Root")
	player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	player.play(kind + "_Locomotion")
	pose(0.0, 0.0)

var fast=false
var skipped=false
func advance_phase(distance: float, dt: float):
	clock += dt
	if kind in HEROES:
		stride = move_toward(stride,1.0 if distance>0.0001 else 0.0,dt*9.0)
		phase = fposmod(phase+distance/Gait.METRES[race],1.0)
	else:
		phase = fposmod(phase+(dt*1.65 if kind=="BlueFly" else distance/1.9),1.0)

func pose(distance: float,dt: float):
	advance_phase(distance,dt)
	skipped=fast and dt>0 and not wardrobe.form and action>=4.6 and throw_time>=.21 and (not lift or race=="Aether") and (stride==0 or stride>=.999) and not get_parent().get_parent().get("harvest")
	if skipped: return
	var sample := phase
	if race=="Undead":
		sample += sin(phase*TAU)*.091
	elif race=="Tauren":
		sample -= sin(phase*TAU*2.)*.031
	player.seek(sample * player.current_animation_length, true)
	player.advance(0)
	# Blend into the planted bind stance independently of gait phase.
	if kind in HEROES and stride<1.0:
		for i in skeleton.get_bone_count():
			if i==anchor or skeleton.get_bone_name(i)=="Tails":
				continue
			var rest := skeleton.get_bone_rest(i)
			skeleton.set_bone_pose_position(i,rest.origin.lerp(skeleton.get_bone_pose_position(i),stride))
			skeleton.set_bone_pose_rotation(i,rest.basis.get_rotation_quaternion().slerp(skeleton.get_bone_pose_rotation(i),stride))
			var bone := skeleton.get_bone_name(i)
			if bone in ["Wing1","Wing-1","Fin","Mist"]:
				var sign_x := -1.0 if bone == "Wing-1" else 1.0
				var wave := sin(clock * (4.6 if bone.begins_with("Wing") else 3.2))
				var sway := Quaternion(Vector3.UP,sign_x*wave*0.18*(1.0-stride))
				skeleton.set_bone_pose_rotation(i,sway*skeleton.get_bone_pose_rotation(i))
	if kind in HEROES and race!="Rogue":
		Gait.shape(self)
	if lift>0 and kind.begins_with("Demon"):
		for side in [-1,1]:
			var wing := skeleton.find_bone("Wing"+str(side))
			var boot := skeleton.find_bone("Boot"+str(side))
			var beat := clock*9.5
			var turn := Quaternion(Vector3.UP,side*(.29+.48*sin(beat)))
			var flap := Quaternion(Vector3.FORWARD,side*(.16+.38*cos(beat)))
			air_pose(wing,turn*flap)
			air_pose(boot,Quaternion(Vector3.RIGHT,.65+.12*side+.05*sin(beat)))
			var base := skeleton.get_bone_rest(boot).origin
			skeleton.set_bone_pose_position(boot,skeleton.get_bone_pose_position(boot).lerp(base,lift))
	if kind.begins_with("Aether"):
		model.position.y = 0.086+0.058*sin(clock*3.0)
		var mist := skeleton.find_bone("Mist")
		var crown := skeleton.find_bone("Crown")
		var spin := Quaternion(Vector3.UP,clock*1.65)
		skeleton.set_bone_pose_rotation(mist,spin*skeleton.get_bone_rest(mist).basis.get_rotation_quaternion())
		var pivot := skeleton.get_bone_rest(crown).origin
		skeleton.set_bone_pose_position(crown,pivot+Vector3(0,.045*sin(clock*3.8),0))
		skeleton.set_bone_pose_rotation(crown,Quaternion(Vector3.UP,-clock*.86)*skeleton.get_bone_rest(crown).basis.get_rotation_quaternion())
	model.position.z = -skeleton.get_bone_global_pose(anchor).origin.z
	if kind in HEROES:
		if action<4.6 or race=="Aether":
			perform()
		if throw_time<.21:
			throw_time += dt
			# Fast release, slower return. Never defer the first projectile.
			var reach := smoothstep(0.,.042,throw_time)*(1.-smoothstep(.055,.21,throw_time))
			if action>.85 and not (race=="Troll" and action<2.48):
				Gait.turn(skeleton,"Arm"+str(throw_side),Vector3.RIGHT,-1.23*reach)
				Gait.turn(skeleton,"Arm"+str(-throw_side),Vector3.RIGHT,.32*reach)
		wardrobe.advance(self,dt)

func air_pose(index: int, rotation: Quaternion):
	var current := skeleton.get_bone_pose_rotation(index)
	var rest := skeleton.get_bone_rest(index).basis.get_rotation_quaternion()
	skeleton.set_bone_pose_rotation(index,current.slerp(rotation*rest,lift))

# Trail sampled at fixed ground distance. Bend each of the five Grub rings
# around the path, retaining the longitudinal compression from the GLB.
var trail: Array[Vector3] = []
func follow_path(only_trail=false):
	var at := global_position
	if trail.is_empty() or at.distance_squared_to(trail[0]) > 0.0036:
		trail.push_front(at)
		if trail.size() > 15:
			trail.pop_back()
	if only_trail or trail.size() < 3:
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

# Actual displacement drives the lean. Aim and collision stay independent.
func tilt(travel: Vector3, dt: float):
	if race=="Shark":
		# The torso aims freely. The weighted spine stays behind actual motion.
		var local_travel := global_basis.inverse()*travel
		var goal := atan2(local_travel.x,local_travel.z) if travel.length()>.08 else 0.
		wake = lerp_angle(wake,goal,1.-exp(-dt*12.))
		for j in range(1,8):
			var i := skeleton.find_bone("Wave"+str(j))
			var bend := Quaternion(Vector3.BACK,wake)
			skeleton.set_bone_pose_position(i,bend*skeleton.get_bone_pose_position(i))
			skeleton.set_bone_pose_rotation(i,bend*skeleton.get_bone_pose_rotation(i))
		lean = Vector3.ZERO
		return
	var target := travel.limit_length(1.0)*deg_to_rad(6.5)
	lean = lean.lerp(target,1.0-exp(-15*dt))
	if lean.length_squared()<0.000001:
		lean = Vector3.ZERO
		model.quaternion = Quaternion.IDENTITY
	else:
		var local := global_basis.orthonormalized().inverse()*lean
		model.quaternion = Quaternion(Vector3.UP.cross(local).normalized(),lean.length())

var wardrobe := preload("res://src/wardrobe.gd").new()
var enamel: ShaderMaterial
var action := 100.
var bearing := 0.
var flinch := 0.

func dress(index: int,animate:=true):
	if kind in HEROES:
		wardrobe.equip(index,animate)
		wardrobe.advance(self,0.)

func perform():
	var a := action
	var wind: float = preload("res://src/ancestry.gd").WIND.get(race,0.)
	var prep := sin(PI*clampf(a/maxf(.001,wind),0.,1.))
	var pulse := sin(PI*clampf((a-wind)/.37,0.,1.))
	var lift_arm := 0.
	var spread := 0.
	var bow := 0.
	match race:
		"Rogue":
			lift_arm = prep*.81+pulse*1.22
			bow = .21*pulse
		"Undead":
			spread = prep*.58+.32*smoothstep(0.,.2,a)*(1.-smoothstep(2.,2.32,a))
			bow = -.24*flinch
		"Elf":
			spread = prep*.81+pulse*1.27
			Gait.turn(skeleton,"Tunic",Vector3.BACK,.41*(pulse-prep))
		"Orc":
			bow = prep*.3-.32*pulse
			spread = .38*pulse+.24*(1.-smoothstep(2.98,3.2,a))
		"Goblin":
			Gait.turn(skeleton,"Arm1",Vector3.RIGHT,prep*.73-pulse*1.67)
			bow = .22*pulse
		"Tauren":
			var raise := sin(PI*pow(clampf(a/.29,0.,1.),1.8))
			var hoof := skeleton.find_bone("Boot1")
			skeleton.set_bone_pose_position(hoof,skeleton.get_bone_pose_position(hoof)+Vector3.BACK*raise*.38)
			Gait.turn(skeleton,"Boot1",Vector3.RIGHT,-.65*raise)
			bow = .31*pulse-.2*raise
		"Troll":
			var breath := pulse+sin(PI*clampf((a-1.82)/.45,0.,1.))
			lift_arm = 1.18*breath
			bow = -.31*breath
		"Demon":
			for k in [-1,1]:
				Gait.turn(skeleton,"Wing"+str(k),Vector3.UP,k*(prep*.76-.46*pulse))
			bow = .24*prep
		"Stag":
			bow = .31*prep+.12*pulse
			model.position.y += .24*pulse
		"Shark":
			var u := clampf((a-wind)/.52,0.,1.)
			var twist := u*TAU+wrapf(bearing-rotation.y,-PI,PI)*smoothstep(0.,wind,a)*(1.-smoothstep(.68,.88,a))
			var gape := prep*.52+(.28+.31*absf(sin(u*TAU*2.)))*smoothstep(.08,.16,a)*(1.-smoothstep(.65,.82,a))
			for part in ["Head","Tunic","Scarf","Arm1","Arm-1","Jaw"]:
				var id := skeleton.find_bone(part)
				var q := Quaternion(Vector3.BACK,twist)
				skeleton.set_bone_pose_position(id,q*skeleton.get_bone_pose_position(id))
				skeleton.set_bone_pose_rotation(id,q*skeleton.get_bone_pose_rotation(id))
			Gait.turn(skeleton,"Jaw",Vector3.RIGHT,gape)
			for j in range(1,8):
				var i := skeleton.find_bone("Wave"+str(j))
				var angle := sin(u*PI)*sin(u*TAU-j*.36)*.65
				skeleton.set_bone_pose_position(i,Quaternion(Vector3.BACK,angle)*skeleton.get_bone_pose_position(i))
		"Aether":
			spread = .11+.08*sin(clock*3.)
	for k in [-1,1]:
		var arm := "Arm"+str(k)
		Gait.turn(skeleton,arm,Vector3.RIGHT,-lift_arm)
		Gait.turn(skeleton,arm,Vector3.UP,-k*spread)
	for part in ["Tunic","Head","Scarf"]:
		Gait.turn(skeleton,part,Vector3.RIGHT,bow)
