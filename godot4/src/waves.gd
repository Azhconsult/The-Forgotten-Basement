extends RefCounted

const NAMES := ["Дозор","Выводок","Рой"]
const COUNTS := [4,9,8]
# Clockwise sockets clear of pottery, architecture and the entry point.
const POSITIONS := [
	Vector2(150,200), Vector2(253,230), Vector2(445,176), Vector2(568,183),
	Vector2(679,160), Vector2(804,199), Vector2(850,295), Vector2(822,392),
	Vector2(682,388), Vector2(497,401), Vector2(343,399), Vector2(215,371),
	Vector2(120,316), Vector2(495,217), Vector2(371,321), Vector2(670,287)
]

static func lineup(index: int, scene) -> Array:
	if index==0:
		return [["Weaver",Vector2(144,194),7,2.65,.51],
			["BlueFly",Vector2(644,182),4,4.55,.35],
			["Grub",Vector2(245,382),4,3.05,.47],
			["Grub",Vector2(805,270),4,3.25,.47]]
	var result := []
	# Sample the perimeter first, alternating opposite flanks. Keep 3.5 m
	# around the player free even after a dash at the end of intermission.
	for slot in [0,7,3,10,5,12,8,2,6,11,4,9,1,13,14,15]:
		var point: Vector2 = POSITIONS[slot]
		if scene.world(point).distance_to(scene.hero.position)<3.5:
			continue
		if index==1:
			result.append(["Grub",point,2,3.25+(slot%4)*0.18,.44])
		else:
			result.append(["BlueFly",point,2,4.6+(slot%3)*0.15,.35])
		if result.size() == COUNTS[index]:
			break
	return result
