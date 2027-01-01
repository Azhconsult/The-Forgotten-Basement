extends RefCounted
# ANIM-001 enter, reach, low hold and exit, applied on top of the selected rig.
# Same stance throughout. No swap to a pre-rendered human over another race.
const TIMES=[0.,.12,.24,.42,.60,.72,.85]
const WEIGHTS=[0.,.32,.68,1.,.72,.24,0.]
const Gait=preload("res://src/gait.gd")
static func pose(hero,remaining,angle):
	var elapsed=.85-remaining
	var t=0.
	for i in range(1,TIMES.size()):
		if elapsed<=TIMES[i]:
			t=lerpf(WEIGHTS[i-1],WEIGHTS[i],smoothstep(TIMES[i-1],TIMES[i],elapsed))
			break
	var rig=hero.rig
	rig.rotation.y=angle
	var s=rig.skeleton
	for bone in ["Tunic","Head","Arm1","Arm-1","Scarf","Pony","Tails"]:
		var id=s.find_bone(bone)
		if id<0: continue
		var point=s.get_bone_pose_position(id)
		var lower=.21 if rig.race in ["Shark","Aether"] else .36
		s.set_bone_pose_position(id,point+Vector3(0,-.25*t,-lower*t))
		Gait.turn(s,bone,Vector3.RIGHT,t*{"Head":.42,"Arm1":-.88,"Arm-1":-.36}.get(bone,.28))
