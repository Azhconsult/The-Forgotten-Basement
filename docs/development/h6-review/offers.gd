extends SceneTree
# All four-digit route numbers. Choose first, second, third, or seek the set.
func _initialize():
	var descent = load("res://src/descent.gd")
	var ids := {}
	var events := 0
	var sets := 0
	var failures := 0
	for number in range(1000,10000):
		for policy in 4:
			var d = descent.new()
			d.rng.seed = number
			for i in 8:
				d.index = i
				d.flipped = bool(d.rng.randi()%2)
				d.offer()
				var candidates := {}
				for id in d.choices:
					candidates[id] = true
					ids[id] = ids.get(id,0)+1
					if id in d.owned:
						failures += 1
				if candidates.size()!=3:
					failures += 1
				var pick: int = policy%3
				if policy==3:
					for j in 3:
						if d.choices[j] in d.GUARD_SET:
							pick = j
							break
				d.owned.append(d.choices[pick])
				events += 1
			if policy==3 and d.GUARD_SET.all(func(id):return id in d.owned):
				sets += 1
	print("ROUTES 9000 POLICIES 4 OFFERS ",events," IDS ",ids.size()," SET_PATH ",sets," INVALID ",failures)
	print("OCCURRENCES ",ids)
	quit(0 if ids.size()==18 and failures==0 and sets==9000 else 1)
