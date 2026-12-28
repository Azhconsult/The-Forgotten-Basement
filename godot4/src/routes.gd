extends RefCounted
# Small static visibility graph on the XZ plane, shared across the brood.
# Expand each physical box by the moving body's radius. Corners are placed
# slightly farther out so the body can steer rather than make a perfect turn.
var boxes: Array[AABB] = []
var corners: Array[Vector3] = []
var edges: Array = []

func setup(props: Array, radius: float):
	for prop in props:
		var extents: Vector3 = prop[2]+Vector3(radius+.01,0,radius+.01)
		boxes.append(AABB(prop[0]-extents,extents*2.0))
	for box in boxes:
		var offset := box.size*.5+Vector3(.14,0,.14)
		for x in [-1,1]:
			for z in [-1,1]:
				var point := box.get_center()+offset*Vector3(x,0,z)
				# Preserve narrow routes along the top row of rocks.
				point.z = clampf(point.z,-4.91+radius,6.67-radius)
				if point.x < -9.75 or point.x > 9.75:
					continue
				if nearest_free(point).is_equal_approx(point):
					corners.append(point)
					edges.append([])
	for i in corners.size():
		for j in i:
			if clear(corners[i],corners[j]):
				edges[i].append(j)
				edges[j].append(i)

func nearest_free(p: Vector3) -> Vector3:
	# A player can stand closer to a pot than a larger monster can.
	for box in boxes:
		if box.has_point(p):
			var d := p-box.get_center()
			var half := box.size*.5
			if half.x-absf(d.x)<half.z-absf(d.z):
				p.x = box.get_center().x+(half.x+.025)*(1 if d.x>0 else -1)
			else:
				p.z = box.get_center().z+(half.z+.025)*(1 if d.z>0 else -1)
	return p

func clear(a: Vector3,b: Vector3) -> bool:
	for box in boxes:
		if box.intersects_segment(a,b)!=null:
			return false
	return true

func path(start: Vector3, goal: Vector3, prior: Vector3) -> Array[Vector3]:
	var cost := PackedFloat32Array()
	var parent := PackedInt32Array()
	cost.resize(corners.size())
	cost.fill(INF)
	parent.resize(corners.size())
	parent.fill(-1)
	var open: Array[int] = []
	for i in corners.size():
		if clear(start,corners[i]):
			var bias := .38*(1.-prior.dot(start.direction_to(corners[i])))
			cost[i] = start.distance_to(corners[i])+bias
			open.append(i)
	var route: Array[Vector3] = []
	while not open.is_empty():
		var best := INF
		var node := -1
		for i in open:
			var score := cost[i]+corners[i].distance_to(goal)
			if score<best:
				node = i
				best = score
		open.erase(node)
		if clear(corners[node],goal):
			while node>=0:
				route.push_front(corners[node])
				node = parent[node]
			break
		for j in edges[node]:
			var next := cost[node]+corners[node].distance_to(corners[j])
			if next+.001<cost[j]:
				cost[j] = next
				parent[j] = node
				if not open.has(j):
					open.append(j)
	return route

func steer(body, target: Vector3, dt: float) -> Vector3:
	var here := nearest_free(body.position)
	var end := nearest_free(target)
	body.repath -= dt
	if clear(here,end):
		body.route.clear()
		return body.position.direction_to(end)
	if body.route.is_empty() or body.repath<=0 and (
		not clear(here,body.route.front()) or not clear(body.route.back(),end)):
		body.route = path(here,end,body.facing)
		body.repath = .24
	while body.route.size()>1 and clear(here,body.route[1]):
		body.route.pop_front()
	if body.route.is_empty():
		return body.position.direction_to(end)
	return body.position.direction_to(body.route.front())
