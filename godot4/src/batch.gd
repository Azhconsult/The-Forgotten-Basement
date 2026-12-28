extends RefCounted

# The donor GLBs use one mesh per joint and a single solid pigment per mesh.
# Retain the imported skin, animation and normals. Cache a surface per species.
static var surfaces := {}

static func combine(skeleton: Skeleton3D, kind: String):
	var parts := skeleton.find_children("*","MeshInstance3D",false,false)
	if parts.is_empty():
		return
	var reference: MeshInstance3D = parts[0]
	if not surfaces.has(kind):
		var stream := []
		stream.resize(Mesh.ARRAY_MAX)
		stream[Mesh.ARRAY_VERTEX] = PackedVector3Array()
		stream[Mesh.ARRAY_NORMAL] = PackedVector3Array()
		stream[Mesh.ARRAY_BONES] = PackedInt32Array()
		stream[Mesh.ARRAY_WEIGHTS] = PackedFloat32Array()
		stream[Mesh.ARRAY_INDEX] = PackedInt32Array()
		stream[Mesh.ARRAY_COLOR] = PackedColorArray()
		for part in parts:
			if part.skin != reference.skin or part.mesh.get_surface_count()!=1 or part.transform != Transform3D.IDENTITY:
				return
			var data: Array = part.mesh.surface_get_arrays(0)
			var color: Color = part.mesh.surface_get_material(0).albedo_color
			var offset: int = stream[Mesh.ARRAY_VERTEX].size()
			for index in data[Mesh.ARRAY_INDEX]:
				stream[Mesh.ARRAY_INDEX].append(index+offset)
			for i in data[Mesh.ARRAY_VERTEX].size():
				stream[Mesh.ARRAY_COLOR].append(color)
			for field in [Mesh.ARRAY_VERTEX,Mesh.ARRAY_NORMAL,Mesh.ARRAY_BONES,Mesh.ARRAY_WEIGHTS]:
				stream[field].append_array(data[field])
		var mesh := ArrayMesh.new()
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,stream)
		var pigment := StandardMaterial3D.new()
		pigment.vertex_color_use_as_albedo = true
		pigment.vertex_color_is_srgb = true
		pigment.roughness = 0.87
		pigment.metallic_specular = 0.23
		mesh.surface_set_material(0,pigment)
		surfaces[kind] = mesh
	reference.mesh = surfaces[kind]
	reference.extra_cull_margin = 3.0
	for i in range(1,parts.size()):
		parts[i].queue_free()
