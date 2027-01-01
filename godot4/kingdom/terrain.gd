extends Node2D
# Static ground is drawn once per visit. Move the canvas beneath the 3D viewport.
var zone
var rng=RandomNumberGenerator.new()
const S=Vector2(40,30.2)
const MEADOW=preload("res://kingdom/art/meadow.png")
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
				patch(h,"403c37")
				patch(h.grow(-.26),"687142")
				continue
			var p=h.get_center()*S
			for i in 6:
				oval(p+Vector2(0,20-i*6),Vector2(153-8*i,71-2*i),["2929334d","49333388","9f744d88","c7a36488","557538aa","9fa54199"][i])
		for r in zone.plots: field_rows(r)
		if id==1:
			patch(zone.Atlas.YARD.grow(.2),"63462a")
			patch(zone.Atlas.YARD,"c59858")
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
		var r=Vector2(20,6)*obj[1]
		for i in 3: oval(p+Vector2(8,-6),r*(1.15-.18*i),"17132131")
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
	var colors=["75603772","b68b53b0","d3ad73","e0bc81"] if zone.area!=11 else ["45383c","524049","6a5751","76635b"]
	for i in 4:
		for trail in zone.roads:
			for n in range(1,trail.size()):
				var a=trail[n-1]*S
				var b=trail[n]*S
				if a==b: continue
				var steps=ceili(a.distance_to(b)/33.)
				for j in steps+1:
					var v=a.lerp(b,float(j)/steps)
					var p=v+(a-b).normalized().orthogonal()*sin((v.x+v.y)*.012)*13
					var width=72-i*8+rng.randf_range(-6,6)
					oval(p,Vector2(width,width*.81),colors[i])
					if i==3:
						for k in 5:
							var spot=p+Vector2(randf_range_local(-42,42),randf_range_local(-32,32))
							oval(spot,Vector2(5,2),"633d2925")
func field_rows(r):
	patch(r.grow(.15),"804a2daa")
	patch(r,"956033")
	for i in int(r.size.y*1.35):
		var p=r.position*S+Vector2(0,i*22+14)
		draw_line(p,p+Vector2(r.size.x*40,0),Color("623427"),7.)
		for j in int(r.size.x*2.7):
			var a=p+Vector2(j*14+4,randf_range_local(-3,4))
			var wheat=zone.area==4
			draw_line(a,a+Vector2(3,-18),Color("d9a13f" if wheat else "8db23e"),4.)
			oval(a+Vector2(3,-16),Vector2(5,9),"f2c754" if wheat else "b9c347")

func city(rect):
	var stone=load("res://kingdom/art/cobbles.png")
	tile(rect,stone,Color("d9ccc5"))
	for trail in zone.roads:
		for i in range(1,trail.size()):
			var a=trail[i-1]*S
			var b=trail[i]*S
			var side=(b-a).normalized().orthogonal()
			for signum in [-1,1]:
				draw_line(a+side*signum*69,b+side*signum*69,Color("71534384"),7.)
				draw_line(a+side*signum*66,b+side*signum*66,Color("ffeaad98"),2.)
	for i in 4:
		draw_arc(Vector2(0,78),106+i*7,0,TAU,64,Color("fee1a4" if i%2 else "765542"),4.)
	for side in [-1,1]:
		for i in int(rect.size.x/54):
			var p=Vector2(rect.position.x+54*i,side*rect.end.y)
			draw_rect(Rect2(p,Vector2(54,28)),Color("3e3639"))
			draw_rect(Rect2(p+Vector2(1,-15),Vector2(52,26)),Color("887967"))
			draw_rect(Rect2(p+Vector2(1,-15),Vector2(52,9)),Color("b8a892"))
			draw_rect(Rect2(p+Vector2(7,-32),Vector2(29,20)),Color("6e6053"))
			draw_rect(Rect2(p+Vector2(7,-32),Vector2(29,7)),Color("d8c39c"))

func room(rect,id):
	var shades=["8e5c40","a26943","987351","766056","955333","7a5742","67534a"]
	draw_rect(rect.grow(10),Color("382522"))
	for i in 24:
		for j in 7:
			var p=rect.position+Vector2(j*171-(i%2)*85,i*20.2)
			draw_rect(Rect2(p,Vector2(169,19)).intersection(rect),Color(shades[id-20]).lightened(randf_range_local(0,.15)))
			draw_line(p+Vector2(0,1),p+Vector2(167,1),Color("f8c28655"),2)
	for i in 4:
		var r=Rect2(-143+i*6,-94+i*6,286-i*12,232-i*12)
		draw_rect(r,Color(["432623","c48846","ffe2a1","883732"][i]))
	for i in 9:
		draw_set_transform(Vector2((i%3-1)*74,(i/3-1)*54+20),PI/4)
		draw_rect(Rect2(-13,-13,26,26),Color("ffc669"),false,3.)
	draw_set_transform(Vector2.ZERO)
	draw_rect(Rect2(-58,160,116,82),Color("dbab69"))
	draw_line(Vector2(-480,-240),Vector2(480,-240),Color("412421"),38)
