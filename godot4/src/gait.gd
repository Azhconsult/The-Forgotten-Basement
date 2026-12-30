extends RefCounted
# Per-cycle ground distance in metres. Only the animation samples change.
const METRES := {"Rogue":2.42,"Undead":2.01,"Elf":2.75,"Orc":2.94,"Goblin":1.64,"Tauren":3.15,
	"Troll":2.84,"Demon":2.54,"Stag":3.37,"Shark":3.54,"Aether":3.8}

static func turn(s: Skeleton3D, name: String, axis: Vector3, angle: float):
	var i := s.find_bone(name)
	s.set_bone_pose_rotation(i,s.get_bone_pose_rotation(i)*Quaternion(axis,angle))

static func damp(s: Skeleton3D, name: String, amount: float):
	var i := s.find_bone(name)
	var rest := s.get_bone_rest(i)
	s.set_bone_pose_rotation(i,rest.basis.get_rotation_quaternion().slerp(s.get_bone_pose_rotation(i),amount))
	s.set_bone_pose_position(i,rest.origin.lerp(s.get_bone_pose_position(i),amount))

static func shape(rig):
	var s: Skeleton3D = rig.skeleton
	var t: float = rig.phase*TAU
	var w: float = rig.stride*(1.-rig.lift)
	var roll := sin(t)*w
	var rise := sin(t)*sin(t)*w
	var pitch := 0.
	var bank := 0.
	var bounce := 0.
	# Imported Blender bones have +Z up and -Y forward in local space.
	match rig.race:
		"Undead":
			# One stiff knee, one arm reaching forward, head lagging the hip.
			damp(s,"Boot-1",.43)
			damp(s,"Arm1",.19)
			turn(s,"Arm1",Vector3.RIGHT,-.94-.16*w)
			turn(s,"Head",Vector3.UP,.23+sin(t-.84)*.09*w)
			pitch = .17+.14*w
			bank = -.084+.096*roll
		"Elf":
			damp(s,"Arm-1",.56)
			damp(s,"Arm1",.56)
			bounce = .039*rise
			bank = -.053*roll
		"Orc":
			turn(s,"Arm-1",Vector3.UP,-.13)
			turn(s,"Arm1",Vector3.UP,.13)
			turn(s,"Tunic",Vector3.BACK,.2*roll)
			pitch = .11+.09*w
			bank = .103*roll
		"Goblin":
			pitch = .11+.155*w
			bounce = .101*rise
			bank = -.124*roll
		"Tauren":
			bank = .133*roll
			pitch = .08+.136*rise
			turn(s,"Head",Vector3.RIGHT,.106*sin(2*t-.4)*w)
			for k in [-1,1]:
				damp(s,"Arm"+str(k),.62)
		"Troll":
			pitch = .24+.128*w
			bank = -.161*roll
			for k in [-1,1]:
				turn(s,"Arm"+str(k),Vector3.RIGHT,-.21-.21*k*roll)
				turn(s,"Arm"+str(k),Vector3.UP,.15*k)
		"Demon":
			pitch = .11*w
			bounce = .065*rise
			for k in [-1,1]:
				turn(s,"Wing"+str(k),Vector3.UP,k*.225*rise)
		"Stag":
			bounce = .205*rise
			pitch = .11*sin(2*t)*w
			turn(s,"Head",Vector3.RIGHT,-pitch)
		"Shark":
			# Keep the belly planted even when the shoulders turn to attack.
			turn(s,"Head",Vector3.UP,.087*roll)
	if rig.race in ["Aether","Shark"]:
		return
	rig.model.position.y = bounce
	for name in ["Tunic","Scarf","Head","Arm1","Arm-1","Tails","Pony"]:
		var id := s.find_bone(name)
		if id<0:
			continue
		var point := s.get_bone_pose_position(id)
		var lean := pitch*(.64 if name=="Head" else 1.)
		var h := maxf(0.,s.get_bone_rest(id).origin.z-.91)
		s.set_bone_pose_position(id,point+Vector3(h*sin(bank),-h*sin(pitch),h*(cos(pitch)-1.)))
		turn(s,name,Vector3.RIGHT,lean)
		turn(s,name,Vector3.UP,bank)
