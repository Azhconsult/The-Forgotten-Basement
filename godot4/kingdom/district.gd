extends Node3D
const Atlas=preload("res://kingdom/atlas.gd")
const Art=preload("res://kingdom/puppet.gd")
var w
var area:int
var bounds:Vector2
var blocks=[]
var things=[]
var residents=[]
var trails=[]
var grass=[]
var water=[]
var bridges=[]
var trees=[]
var rng=RandomNumberGenerator.new()
var roads=[]
var reserved=[]
var plots=[]
var hills=[]
var lights=[]
var doors={}
var clock=0.
var flags=[]
const Landmarks=preload("res://kingdom/landmarks.gd")
var wheel
var miller
var box
var rotor
var threshold
var entrance
const Entrances=preload("res://kingdom/entrances.gd")

func place(p:Vector2): return Vector3(p.x,0,p.y)
func block(rect:Rect2,layer=8):
	blocks.append([rect,layer])
	var b=StaticBody3D.new()
	b.position=place(rect.get_center())
	b.collision_layer=layer
	var shape=CollisionShape3D.new()
	shape.shape=BoxShape3D.new()
	shape.shape.size=Vector3(rect.size.x,3,rect.size.y)
	b.add_child(shape)
	add_child(b)

func clear(p,r=.4,roads_too=false):
	if absf(p.x)>bounds.x-r or absf(p.y)>bounds.y-r: return false
	for b in blocks:
		if b[0].grow(r).has_point(p): return false
	if roads_too:
		for point in reserved:
			if p.distance_to(point)<r+1.5: return false
		for road in roads:
			for i in range(1,road.size()):
				if Geometry2D.get_closest_point_to_segment(p,road[i-1],road[i]).distance_to(p)<r+1.65: return false
	return true

# Clip the short interaction ray to solid footprints, including counter corners.
func reachable(start:Vector2,target:Vector2):
	var delta=target-start
	for b in blocks:
		var rect:Rect2=b[0]
		if not rect.intersects(Rect2(start,delta).abs(),true): continue
		var enter=0.
		var leave=1.
		for axis in 2:
			if is_zero_approx(delta[axis]): continue
			var a=(rect.position[axis]-start[axis])/delta[axis]
			var z=(rect.end[axis]-start[axis])/delta[axis]
			enter=maxf(enter,minf(a,z))
			leave=minf(leave,maxf(a,z))
		if enter<leave: return false
	return true

func stamp(key,index,p,width,solid=0.,depth=0.,layer=8):
	var sprite=Sprite3D.new()
	sprite.region_enabled=true
	sprite.region_rect=Art.region(key,index)
	sprite.texture=Art.sheet(key)
	sprite.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	sprite.pixel_size=width/sprite.region_rect.size.x
	sprite.position=place(p)
	sprite.rotation.x=-asin(.755)
	sprite.offset.y=sprite.region_rect.size.y*.48
	sprite.shaded=false
	sprite.alpha_cut=SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.alpha_scissor_threshold=.43
	sprite.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(sprite)
	if solid>0: block(Rect2(p-Vector2(solid*.5,depth),Vector2(solid,depth)),layer)
	if width>1.5: grass.append([p,width])
	if width>=3.:
		sprite.alpha_cut=SpriteBase3D.ALPHA_CUT_OPAQUE_PREPASS
		trees.append([sprite,p,width])
	return sprite

func interact(key,label,p,actor=-1,dest=0):
	var obj={"key":key,"label":label,"p":p,"origin":p,"dest":dest,"sprite":null}
	if actor>=0:
		obj.sprite=stamp("folk",actor,p,1.27)
		obj.actor=actor
		obj.phase=rng.randf()*TAU
		residents.append(obj)
	things.append(obj)
	reserved.append(p)
	return obj

func attach_gate(facade,active):
	entrance=Entrances.new()
	threshold=entrance.attach(facade,active)

func portal(id,p):
	if id==11 and not w.record.data.open_prison:
		stamp("town",8,p+Vector2.UP*.55,6.,5.,3.,1)
		return
	doors[id]=p
	interact("door",Atlas.title(id),p,-1,id)
	if area>=20: return
	if id==11:
		attach_gate(stamp("town",8,p+Vector2.UP*.55,6.,5.,3.,1),true)
	else:
		var side=1 if p.x<=0 else -1
		var post=p+Vector2(side*1.52,-.65)
		stamp("edges",7,post,2.1)
		lights.append(post)
		flags.append(p)
	roads.append(Atlas.road(p))

func brook(spec):
	var x=spec[3]
	if not x: return
	var y=-bounds.y
	var crossings=spec[4].duplicate()
	crossings.sort()
	for z in crossings+[bounds.y+2]:
		while y<z-2:
			var end=minf(y+1.,z-2)
			var bend=sin((y+end)*.17)*.65
			var rect=Rect2(x-1.6+bend,y,3.2,end-y)
			water.append(rect)
			block(rect)
			y=end
		if z<bounds.y:
			bridges.append(Vector2(x,z))
			y=z+2

func build(scene):
	w=scene
	area=w.area
	rng.seed=2107+area*79
	var spec=Atlas.land(area)
	bounds=Atlas.point(spec)
	for s in [-1,1]:
		block(Rect2(Vector2(s*(bounds.x+.5),0)-Vector2(.5,bounds.y+1),Vector2(1,bounds.y*2+2)),1)
		block(Rect2(Vector2(0,s*(bounds.y+.5))-Vector2(bounds.x,.5),Vector2(bounds.x*2,1)),1)
	for a in spec[5]:
		var rect=Rect2(a[0],a[1],a[2],a[3])
		block(rect,1)
		hills.append(rect)
	for id in spec[2]: portal(id,Atlas.point(spec[2][id]))
	if area>=20:
		interior(area-20)
		return
	brook(spec)
	for p in Atlas.SPECIAL.get(area,[]):
		var pos=Vector2(p[2],p[3])
		interact(p[0],p[1],pos,p[4])
		var base=pos+Vector2.UP*.65
		match p[0]:
			"well": stamp("edges" if area==3 else "grove",8 if area==3 else 6,base,3.8 if area==3 else 2.4,1.7,1.3)
			"garden": attach_gate(stamp("grove",8,base,8,7,3,1),false)
			"prison": attach_gate(stamp("town",8,base,7,6,3,1),true)
			"mill": stamp("grove",7,base,7,4,2)
			"cache","watch": stamp("props",5 if p[0]=="cache" else 3,base,1.7)
			"rune": stamp("grove",5,base,5,4,2)
			"lesson": stamp("props",8,base,1.1)
	if area==3: city()
	Landmarks.build(self)
	if area==1:
		roads.append([Vector2(-7,1),Vector2.ZERO])
		roads.append([Vector2(-7,1),Vector2(-10,6)])
		for p in [Vector2(-20,-6),Vector2(-9,-7),Vector2(6,-6),Vector2(20,8),Vector2(-3,13)]:
			stamp("town",7,p,5.,4,2.6,1)
		plots=[Rect2(-24,-15,17,5),Rect2(1,6,7,8)]
		for x in [-20,-16]: w.fight.add(0,place(Vector2(x,12)),"dummy")
	if area==4:
		plots=[Rect2(-47,5,26,18),Rect2(4,4,18,18),Rect2(27,-31,17,12),Rect2(30,8,14,18)]
		stamp("town",7,Vector2(-27,-3),6,4,2,1)
	if area==8 or area==11:
		for p in [Vector2(-5,-16),Vector2(14,-6),Vector2(-15,8)]:
			stamp("grove",5,p,4,3,1.6)
	var roll=RandomNumberGenerator.new()
	roll.seed=w.record.data.seed+area+347*w.record.data.visits
	for pack in Atlas.PACKS.get(area,[]):
		var pos=Vector2(pack[1],pack[2])
		var id=pack[0]
		var key="%d/%d/%d"%[area,id,pack[1]]
		reserved.append(pos)
		if key=="6/24/8" and w.record.data.quest.has("drill_stopped"): continue
		if w.record.data.dead.get(key,0)>w.record.data.clock or (id==26 and w.record.data.quest.has("boss")) or (key=="7/22/-14" and w.record.data.quest.has("scythe")): continue
		var at=pos+Vector2(roll.randf_range(-.36,.36),roll.randf_range(-.36,.36))
		if not clear(at,.88): at=pos
		w.fight.add(id,place(at),key)
	for node in Atlas.NODES.get(area,[]):
		var p=Vector2(node[1],node[2])
		var id="%d/%d/%d"%[area,node[1],node[2]]
		var at=p+Vector2(roll.randf_range(-.32,.32),roll.randf_range(-.32,.32))
		var obj=interact("gather",Atlas.MATERIALS[node[0]],at)
		reserved[-1]=p
		obj.slot=node[0]
		obj.id=id
		obj.sprite=stamp("grove", [4,3,1][node[0]],at,[1.95,1.7,.85][node[0]])
		if obj.slot==2: obj.sprite.modulate=Color(.7,1.4,.74)
		refresh(obj)
	if area!=3: landscape()

func refresh(obj):
	obj.sprite.visible=w.record.data.nodes.get(obj.id,0.)<=w.record.data.clock

func city():
	for i in 7:
		var p=Atlas.point(Atlas.DOORS[i])
		doors[20+i]=p
		stamp("town",i,p-Vector2(0,.68),7.3,6.1,3.65,1)
		interact("door",Atlas.ROOMS[i],p,-1,20+i)
		roads.append([Vector2(p.x,0),p] if i!=6 else [Vector2(-.3,0),p])
		lights.append(p+Vector2(-1,-.8))
	for p in [Vector2(-27,10),Vector2(-26,-9),Vector2(27,11),Vector2(-10,22),Vector2(10,22)]:
		stamp("town",7,p,5.6,4.7,2.7,1)
	for x in [-24,-9,10,26]:
		for z in [-3,6]:
			var p=Vector2(x,z)
			stamp("props",8,p,1.3)
			lights.append(p)
	for p in [Vector2(-6,6),Vector2(6,7),Vector2(8,19),Vector2(-28,21),Vector2(27,-8),Vector2(-14,-18),Vector2(12,-18)]:
		stamp("grove",rng.randi()%2,p,4.2,1.,.75)
	for i in 7:
		var p=Vector2((i-3)*6,(-4 if i==3 else (2 if i%2 else -3)))
		if i==2: p.y=-1.9
		interact("hint",["Подмастерье","Меняла","Цветочница","Страж","Трактирщица","Полевод","Писарь"][i],p,i)
	for p in [Vector2(4,6),Vector2(-5,-3),Vector2(11,4)]:
		stamp("edges",6,p,3.2,1.8,.82)

func interior(i):
	var tasks=["ratmir","cargo","lea","captain","rest","store","archive"]
	interact(tasks[i],Atlas.PEOPLE[i],Vector2(-2,-2),i)
	# Keep the approach to each counter and the centre aisle clear.
	var furniture=[
		[[0,0,-5],[3,7,-4],[5,-7,-4],[5,7,4]],
		[[1,0,-5],[1,7,-4],[5,-7,-4],[5,6,3],[1,-7,4]],
		[[2,0,-5],[2,-7,-4],[1,7,-4],[2,7,4]],
		[[3,0,-5],[3,-7,-4],[6,7,-4],[4,4,2]],
		[[1,0,-5],[5,7,-4],[4,-6,3],[4,6,3],[4,-7,-4]],
		[[6,0,-5],[5,-7,-4],[5,7,-4],[5,6,3],[5,-6,3],[5,8,2]],
		[[6,0,-5],[6,-7,-4],[6,7,-4],[6,-7,4]]
	]
	for row in furniture[i]:
		var p=Vector2(row[1],row[2])
		if row[2]<0:
			var width=2.22 if row[1]==0 else 2.68
			stamp("props",row[0],p+Vector2.DOWN*.42,width,width*.91,1.24,1)
		else: stamp("props",row[0],p,3.55,2.7,1.15,1)
	for side in [-1,1]:
		var position_lamp=Vector2(9.8*side,4)
		stamp("props",8,position_lamp,1.1)
		lights.append(position_lamp)
	match i:
		0:
			interact("smith","Ученик • ковка",Vector2(4,0),0)
			interact("forge","Горн • плавка",Vector2(0,-3.81))
			interact("bench","Верстак • сборка",Vector2(-6,2))
			stamp("props",4,Vector2(-6,1.6),3.05,2.55,1.)
			stamp("brass",4,Vector2(-6.48,.06),1.46)
			stamp("props",3,Vector2(5,-1.62),2.12)
			lights.append(Vector2(0,-3.81))
			rotor=Landmarks.gear(self,Vector2(-5.41,.4),1.07)
			interact("test","Учебный механизм",Vector2(0,2))
			stamp("brass",5,Vector2(0,.64),1.45,1.1,.71)
		1:
			interact("buy","Руда • 2 монеты",Vector2(7,-3))
			interact("sell","Продать камень",Vector2(-7,-3))
			interact("bombshop","Бомбы и чертёж",Vector2(6,4))
		2:
			interact("herbs","Продать травы",Vector2(7,-3))
			for x in [-8,-6,-4]: stamp("edges",5,Vector2(x,3),2.)
		3:
			interact("hint","Сменный караул",Vector2(6,3),3)
		4:
			interact("hint","Извозчик",Vector2(4,4),5)
			interact("hint","Горожанка",Vector2(-4,4),2)
		5: interact("cargo","Ведомость Павла",Vector2(0,-3.81))
		6: interact("hint","Прихожанин",Vector2(5,2),6)

func landscape():
	var woods=area in [5,9]
	var amount=int(bounds.x*bounds.y*(.19 if woods else .064))
	for i in amount:
		var p=Vector2(rng.randf_range(-bounds.x+1,bounds.x-1),rng.randf_range(-bounds.y+1,bounds.y-1))
		if area==4 and plots.any(func(bounds_rect):return bounds_rect.grow(.7).has_point(p)): continue
		if not clear(p,1.55,true) or (area==1 and (Atlas.YARD.grow(2).has_point(p) or p.y>-3 and p.y<5)): continue
		if area==10 and p.distance_to(Vector2(19,-6))<9: continue
		var n=rng.randi()%3
		if area in [6,10,11,8] or rng.randf()<.21: n=3
		var width=rng.randf_range(3.,5.6) if n!=3 else rng.randf_range(2.,3.8)
		stamp("grove",n,p,width,.85 if n!=3 else width*.66,.82)
		if i%6==1: hills.append(Rect2(p-Vector2(3,3),Vector2(7,4)))
	# Woodland rim, outside all playable footprints.
	for i in int(bounds.x*2/3)+1:
		for s in [-1,1]:
			var p=Vector2(-bounds.x+i*3,(bounds.y+2.6)*s)
			stamp("grove",3 if area in [6,10,11] else rng.randi()%3,p,4.1)
	for i in int(bounds.y*2/3)+1:
		for s in [-1,1]:
			stamp("grove",3 if area in [6,10,11] else 2,Vector2((bounds.x+1.5)*s,-bounds.y+i*3),4.3)

func animate(dt,hero):
	clock+=dt
	if threshold: threshold.set_shader_parameter("phase",clock)
	if wheel and w.record.data.quest.has("mill"): wheel.rotation.z-=dt*1.35
	if rotor: rotor.rotation.z+=dt*.68
	for o in residents:
		var u=clock*.85+o.phase
		var working=o.key in ["smith","ratmir","miner","lea","gardener","archive","miller","guard"]
		var pause=working and sin(u*.72)>.05
		var goal=sin(u)*(.44 if working else .86)
		var motion=o.p.x-o.origin.x
		if o.p.distance_to(hero)>2.25 and not pause:
			motion=move_toward(motion,goal,dt*.8)
		var walk=absf(motion-o.p.x+o.origin.x)>0.0001
		o.p=o.origin+Vector2(motion,0)
		o.sprite.position=place(o.p)
		o.sprite.offset.y=o.sprite.region_rect.size.y*(.48+(.04*absf(sin(clock*8)) if walk else .008*sin(u*3)))
		o.sprite.flip_h=goal<motion if walk else hero.x<o.p.x
		o.sprite.rotation.z=.035*sin(u*5.) if walk else (.14*sin(u*4.) if working else .0)
	for obj in things:
		if obj.key=="gather": refresh(obj)
	for a in trees:
		var d=hero-a[1]
		var fade=abs(d.x)<a[2]*.49 and d.y<-.05 and d.y>-a[2]*1.4
		a[0].modulate.a=.27 if fade else 1.

# Local detours only when the straight ground corridor is obstructed.
# One lazy grid per clearance class and active district. No path query for patrols.
var navigation={}
var corridors={}
func route_for(m,goal):
	var pad=.6 if m.radius<=.55 else (.9 if m.radius<1. else 1.34)
	if not navigation.has(pad):
		var g=AStarGrid2D.new()
		g.region=Rect2i(-Vector2i(bounds)*2,Vector2i(bounds)*4+Vector2i.ONE)
		g.diagonal_mode=AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
		g.update()
		for obstacle in blocks:
			var r=obstacle[0].grow(pad)
			var lo=Vector2i((r.position*2).ceil())
			var hi=Vector2i((r.end*2).floor())
			g.fill_solid_region(Rect2i(lo,hi-lo+Vector2i.ONE).intersection(g.region))
		navigation[pad]=g
	var grid=navigation[pad]
	var start=Vector2i((Vector2(m.position.x,m.position.z)*2).round())
	var finish=Vector2i((Vector2(goal.x,goal.z)*2).round())
	for point in grid.get_id_path(start,finish,true):
		var pos=place(Vector2(point)*.5)
		if pos.distance_to(m.position)>.35: m.route.append(pos)

func steering(m,target,dt):
	m.repath-=dt
	if m.repath<=0:
		m.repath=.33+.02*(m.serial%5)
		m.route.clear()
		var a=Vector2(m.position.x,m.position.z)
		var b=Vector2(target.x,target.z)
		if not corridors.has(m.radius):
			var boxes=[]
			for obstacle in blocks:
				var r=obstacle[0].grow(m.radius+.05)
				boxes.append(AABB(place(r.position)-Vector3.UP,place(r.size)+2*Vector3.UP))
			corridors[m.radius]=boxes
		var from=place(a)
		var to=place(b)
		for box3 in corridors[m.radius]:
			if box3.intersects_segment(from,to)!=null:
				route_for(m,target)
				break
	while m.route.size() and m.position.distance_to(m.route[0])<.32:
		m.route.pop_front()
	return Vector3.ZERO if m.route.is_empty() else m.position.direction_to(m.route[0])
