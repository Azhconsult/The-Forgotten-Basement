extends RefCounted
# Broad phase for large crowds. Update immediately after each move so later
# actors see exactly the positions they would see in the original serial loop.
const SIZE=1.5
var buckets={}
var active=false
var rank={}
func cell(pos:Vector3):
	return Vector2i(floori(pos.x/SIZE),floori(pos.z/SIZE))
func build(foes):
	active=foes.size()>=24
	buckets.clear()
	rank.clear()
	if not active: return
	for m in foes:
		rank[m]=rank.size()
		insert(m,cell(m.position))
func insert(m,k):
	if not buckets.has(k): buckets[k]=[]
	buckets[k].append(m)
func moved(m,old):
	if not active: return
	var a=cell(old)
	var b=cell(m.position)
	if a!=b:
		buckets[a].erase(m)
		insert(m,b)
func query(m,all):
	if not active: return all
	var k=cell(m.position)
	var found=[]
	for x in range(k.x-1,k.x+2):
		for y in range(k.y-1,k.y+2):
			var b=buckets.get(Vector2i(x,y))
			if b: found.append_array(b)
	found.sort_custom(func(a,b):return rank[a]<rank[b])
	return found
