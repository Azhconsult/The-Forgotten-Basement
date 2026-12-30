extends RefCounted

const SOCKETS := ["Tunic","Arm-1","Arm1","Tails","Head"]
const COLOUR := ["ffffff","ffc255","ff6025","8befff","ae93ff","ffd699","fff375","bdfb50","cc6aff","50edff"]
# Materialization order for each of the five sockets, in seconds.
const CUES := [[],[.17,.31,.31,.54,.42],[.26,.39,.39,.32,.54],[.13,.28,.37,.55,.44],
	[.34,.19,.28,.49,.39],[.33,.36,.38,.23,.54],[.35,.17,.17,.43,.57],
	[.33,.12,.19,.42,.55],[.45,.32,.26,.14,.53],[.31,.43,.43,.22,.52]]
const PACK := "res://assets/Regalia.glb"
static var cache := {}
var pieces: Array[MeshInstance3D] = []
var bones: Array[int] = []
var fits: Array[Vector3] = []
var form := 0
var time := 2.

func bind(rig):
	pieces.clear()
	fits.clear()
	bones.clear()
	form = 0
	time = 2.
	var s: Skeleton3D = rig.skeleton
	var width := s.get_bone_global_rest(s.find_bone("Arm1")).origin.x/.4
	var height := s.get_bone_global_rest(s.find_bone("Tunic")).origin.y/1.14
	var female: bool = rig.kind.ends_with("F")
	var depth: float = {"Tauren":1.18,"Orc":1.18,"Shark":1.12,"Goblin":.87,"Rogue":1.02}.get(rig.race,1.)
	if female:
		depth *= .94
	for key in SOCKETS:
		var id := s.find_bone(key)
		var fit := Vector3(width,height,depth)
		if key=="Head":
			var size: float = {"Rogue":1.15,"Shark":1.1,"Tauren":.92,"Orc":1.14,"Troll":1.04,"Aether":1.04}.get(rig.race,1.)
			fit = Vector3.ONE*size*(.94 if female else 1.)
		elif key.begins_with("Arm"):
			fit = Vector3(maxf(.91,width),1.43 if rig.race=="Troll" else height,depth)
		elif key=="Tails":
			if rig.race=="Demon":
				fit *= Vector3(.69,.78,.62)
			elif rig.race in ["Aether","Shark"]:
				fit.y *= .7
		bones.append(id)
		fits.append(fit)
		var mesh := MeshInstance3D.new()
		mesh.visible = false
		mesh.material_override = rig.enamel
		s.add_child(mesh)
		pieces.append(mesh)

func equip(index: int,animate: bool):
	if index and cache.is_empty():
		var bank = load(PACK).instantiate()
		for part in bank.get_children():
			cache[String(part.name)] = part.mesh
		bank.free()
	form = index
	time = 0. if animate and form>0 else 2.
	for j in pieces.size():
		pieces[j].visible = false
		pieces[j].mesh = cache["S%d_%s"%[index,SOCKETS[j]]] if index else null

func advance(rig,dt: float):
	if not form:
		return
	time = minf(2.,time+dt)
	var s: Skeleton3D = rig.skeleton
	for j in pieces.size():
		var part := pieces[j]
		var u := clampf((time-CUES[form][j])/.24,0.,1.)
		part.visible = u>.001
		if not part.visible:
			continue
		var b := bones[j]
		var pose := s.get_bone_global_pose(b)
		var rest := s.get_bone_global_rest(b)
		var basis := pose.basis*rest.basis.inverse()
		var shift := Vector3.ZERO
		var size := fits[j]*(smoothstep(0.,1.,u)+.14*sin(PI*u))
		if j==4:
			shift.z = .205 if rig.race=="Troll" else (.108 if rig.race=="Orc" else 0.)
			if form in [5,8,9]:
				shift.y += .155 if rig.race in ["Shark","Troll","Tauren","Orc","Stag"] else .081
			elif form in [1,2,3,4]:
				shift.y += .079
			if rig.race in ["Stag","Demon","Tauren"] and form in [1,2,3,7,9]:
				size.x *= .84
		if j==3:
			basis *= Basis(Vector3.RIGHT,.16*sin(rig.clock*4.)+.39*(1.-u))
		var from := Vector3(0,1.1,0) if j==4 else Vector3(signf(rest.origin.x)*.83,-.55,.47)
		shift += from*(1.-u)*(1.-u)
		basis *= Basis(Vector3.UP,(1.-u)*(.93 if form in [4,8] else .29))
		part.transform = Transform3D(basis.scaled_local(size),pose.origin+basis*shift)
