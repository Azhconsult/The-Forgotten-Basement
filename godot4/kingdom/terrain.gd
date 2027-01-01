extends Node2D
# Static ground is drawn once per visit. Move the canvas beneath the 3D viewport.
var zone
var rng=RandomNumberGenerator.new()
const S=Vector2(40,30.2)
const MEADOW=preload("res://kingdom/art/meadow.png")
const COBBLES=preload("res://kingdom/art/cobbles.png")
const HARVEST=preload("res://kingdom/art/wheat.png")
const EDGES=preload("res://kingdom/art/edges.png")
func detail(n,p,w):
	var src=zone.Art.region("edges",n)
	var size=src.size*w/src.size.x
	draw_texture_rect_region(EDGES,Rect2(p-size*.5,size),src)
func patch(rect,c):
	draw_rect(Rect2(rect.position*S,rect.size*S),Color(c))
func oval(p,size,col):
	draw_set_transform(p,0.,size)
	draw_circle(Vector2.ZERO,1.,Color(col))
	draw_set_transform(Vector2.ZERO)
func tile(rect,texture,tint):
	texture_repeat=CanvasItem.TEXTURE_REPEAT_ENABLED
	draw_set_transform(Vector2.ZERO,0.,Vector2(.44,.35))
	draw_texture_rect(texture,Rect2(rect.position/Vector2(.44,.35),rect.size/Vector2(.44,.35)),true,tint)
	draw_set_transform(Vector2.ZERO)

func _draw():
	if not is_instance_valid(zone): return
	rng.seed=5628+zone.area
	var id=zone.area
	var size=zone.bounds*S
	var field=Rect2(-size,size*2)
	draw_rect(field.grow(900),Color("201d2b"))
	if id>=20:
		room(field,id)
	else:
		var tint={4:"ffdf90",5:"a5dbd1",6:"b0a7a7",7:"fde3a7",8:"aaa2bd",9:"729fb3",10:"de9b82",11:"7d7a99"}.get(id,"ffffff")
		tile(field.grow(160),MEADOW,Color(tint))
		for h in zone.hills:
			if h.size.x>9:
				tile(Rect2(h.position*S,h.size*S),MEADOW,Color("58685e"))
				for k in range(0,int(h.size.x),3):
					detail(0,(h.position+Vector2(k,h.size.y))*S,180)
					detail(1,(h.position+Vector2(k,0))*S,180)
				for k in range(0,int(h.size.y),2):
					detail(0,(h.position+Vector2(0,k))*S,150)
					detail(1,(h.position+Vector2(h.size.x,k))*S,150)
				continue
			var p=h.get_center()*S
			detail(0,p,280)
		for r in zone.plots: field_rows(r)
		if id==1:
			patch(zone.Atlas.YARD.grow(.2),"63462a")
			var yard=zone.Atlas.YARD
			tile(Rect2(yard.position*S,yard.size*S),MEADOW,Color("ffe2ac"))
			for x in [-21,-17,-13]:
				detail(3,Vector2(x,15)*S,159)
			for i in 18:
				var p=Vector2(-23+i*.81,15)*S
				draw_line(p,p+Vector2(0,-16),Color("855132"),6.)
				draw_circle(p-Vector2(0,16),3,Color("eed49a"))
		if id==3:
			city(field)
		else: paths()
		river()
	for obj in zone.grass:
		var p=obj[0]*S
		var r=Vector2(17,4.7)*obj[1]
		for i in 5: oval(p+Vector2(5,-9),r*(1.15-.12*i),"17132116")
	for p in zone.lights:
		for i in 6: oval(p*S,Vector2(96,60)*(1.-i*.13),"ffbc4c0a")
	for p in zone.flags:
		for j in 3:
			var d=p.normalized()
			var a=p*S+d*(10+j*10)
			draw_polyline(PackedVector2Array([a-d*6+d.orthogonal()*7,a,a-d*6-d.orthogonal()*7]),Color("fff1b9"),2.6,true)

func river():
	for row in zone.water:
		for x in [-1,1]:
			var end=row.get_center()*S+Vector2(x*63,0)
			oval(end,Vector2(24,30),"5d5136")
			oval(end,Vector2(19,26),"b6a36a")
			for j in 3:
				oval(end+Vector2(x*randf_range_local(6,23),randf_range_local(-12,12)),Vector2(6,4),"879b45")
	for row in zone.water:
		var at=row.position*S
		for i in 4:
			draw_rect(Rect2(at+Vector2(i*7,-2),row.size*S+Vector2(-i*14,4)),Color(["accdaf","64b5b1","409d9f","317a8b"][i]))
		for i in 4:
			var a=at+Vector2(randf_range_local(8,97),randf_range_local(0,29))
			draw_line(a,a+Vector2(randf_range_local(6,24),-1),Color("c5fff883"),1.5,true)
	for pos in zone.bridges:
		var p=pos*S
		draw_rect(Rect2(p-Vector2(112,60),Vector2(224,120)),Color("402d28"))
		for i in 14:
			var x=p.x-112+16*i
			draw_rect(Rect2(x+1,p.y-57,14,114),Color("bf8653") if i%2 else Color("d69960"))
			draw_line(Vector2(x+2,p.y-54),Vector2(x+2,p.y+52),Color("f1be7a"),2)
			for s in [-1,1]:
				draw_circle(Vector2(x+8,p.y+s*48),2,Color("48312b"))
		for s in [-1,1]:
			var a=p+Vector2(-112,s*57)
			for i in 5:
				var b=a+Vector2(i*56,0)
				draw_line(b,b-Vector2(0,27),Color("613b2b"),11)
				draw_circle(b-Vector2(0,27),5.5,Color("e1ad62"))
			draw_line(a-Vector2(0,19),a+Vector2(224,-19),Color("6d432e"),6)
			draw_line(a-Vector2(0,22),a+Vector2(224,-22),Color("ecb571"),2)

func randf_range_local(a,b): return rng.randf_range(a,b)

func paths():
	var colors=["80644485","be995dbb","d1ac70","dcb779"] if zone.area!=11 else ["45383c","524049","6a5751","76635b"]
	for trail in zone.roads:
		for n in range(1,trail.size()):
			var a=trail[n-1]*S
			var b=trail[n]*S
			if a==b: continue
			var steps=ceili(a.distance_to(b)/33.)
			var route=PackedVector2Array()
			for j in steps+1:
				var v=a.lerp(b,float(j)/steps)
				route.append(v+(a-b).normalized().orthogonal()*sin((v.x+v.y)*.012)*13)
			for i in 4:
				draw_polyline(route,Color(colors[i]),136.-i*14.,true)
				for p in [route[0],route[-1]]: draw_circle(p,68.-i*7.,Color(colors[i]))
			for p in route:
				for k in 6:
					var spot=p+Vector2(randf_range_local(-44,44),randf_range_local(-40,40))
					oval(spot,Vector2(5,2),"633d2925")
				if rng.randf()<.21:
					detail(5 if zone.area in [1,2,4] else 2,p+(a-b).normalized().orthogonal()*rng.randf_range(70,93)*(-1 if rng.randi()%2 else 1),rng.randf_range(39,77))
func field_rows(r):
	if zone.area==4:
		var rect=Rect2(r.position*S,r.size*S)
		draw_rect(rect.grow(6),Color("67412c91"))
		tile(rect,HARVEST,Color("efd092"))
		for i in range(0,int(rect.size.x),51):
			detail(1,rect.position+Vector2(i,rect.size.y),77)
			if i%3==0: detail(5,rect.position+Vector2(i,0),62)
		for j in range(0,int(rect.size.y),35):
			detail(1,rect.position+Vector2(0,j),63)
			detail(1,rect.position+Vector2(rect.size.x,j),61)
		return
	patch(r.grow(.15),"804a2daa")
	patch(r,"956033")
	for i in int(r.size.y*1.35):
		var p=r.position*S+Vector2(0,i*22+14)
		draw_line(p,p+Vector2(r.size.x*40,0),Color("623427"),7.)
		for j in int(r.size.x*1.25):
			detail(2,p+Vector2(j*31+12,randf_range_local(-7,1)),40)

func city(rect):
	tile(rect,COBBLES,Color("ffefe0"))
	for p in [Vector2(-12,0),Vector2(11,0),Vector2(-2,-12),Vector2(0,16)]:
		for i in 5: oval(p*S,Vector2(240,110)*(1.-i*.13),"ffdb880a")
	for i in 3:
		draw_arc(Vector2(0,78),106+i*7,0,TAU,64,Color("f7dea4a2" if i%2 else "765542ac"),4.)
	for side in [-1,1]:
		for i in range(-34,36,4):
			detail(4,Vector2(i,side*26)*S,182)
		for x in [-23,-12,-6,9,15,27]:
			detail(5,Vector2(x,side*6.45)*S,91)
		for z in range(-26,27,3):
			detail(2,Vector2(side*35,z)*S,128)
func room(rect,id):
	var shades=["8e5c40","a26943","987351","766056","955333","7a5742","67534a"]
	draw_rect(rect.grow(10),Color("382522"))
	for i in 24:
		for j in 7:
			var p=rect.position+Vector2(j*171-(i%2)*85,i*20.2)
			draw_rect(Rect2(p,Vector2(169,19)).intersection(rect),Color(shades[id-20]).lightened(randf_range_local(0,.15)))
			draw_line(p+Vector2(0,1),p+Vector2(167,1),Color("f8c28655"),2)
	var fabrics=["84332a","486578","366256","414572","973e2c","564139","542e60"]
	for side in [-1,1]:
		for i in 6:
			var p=Vector2(side*(480-i*12),-242)
			draw_rect(Rect2(p,Vector2(-side*13,484)).abs(),Color("231626",.3-i*.045))
		for y in [-196,-12,193]:
			var foot=Vector2(side*457,y)
			for i in 4:
				draw_rect(Rect2(foot-Vector2(20,21),Vector2(40,42)).grow(-i*3),Color(["352124","603429","ac7645","73432d"][i]))
			draw_circle(foot,4,Color("d9a95d"))
	for i in 4:
		var r=Rect2(-143+i*6,-94+i*6,286-i*12,232-i*12)
		draw_rect(r,Color(["432623","c48846","ffe2a1",fabrics[id-20]][i]))
	for i in 9:
		draw_set_transform(Vector2((i%3-1)*74,(i/3-1)*54+20),PI/4)
		draw_rect(Rect2(-13,-13,26,26),Color("ffc669"),false,3.)
	draw_set_transform(Vector2.ZERO)
	for side in [-1,1]:
		for j in 35:
			var end=Vector2(-136+j*8,22+side*114)
			draw_line(end,end+Vector2(0,side*(4+j%3)),Color("eac28a"),2.)
	draw_rect(Rect2(-65,149,130,94),Color("422928"))
	for i in 5:
		draw_rect(Rect2(-61,153+18*i,122,16),Color("be8251" if i%2 else "ab6a41"))
		for side in [-1,1]: draw_circle(Vector2(side*55,161+18*i),2.2,Color("593523"))
	for y in [208,216]:
		draw_polyline(PackedVector2Array([Vector2(-9,y),Vector2(0,y+4),Vector2(9,y)]),Color("ffe7aa"),2.5,true)
	draw_line(Vector2(-480,-240),Vector2(480,-240),Color("412421"),38)
