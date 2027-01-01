extends RefCounted

# interaction, caption, position, atlas, cell, width (metres)
const POINTS={
	2:[["cart","Брошенная телега",20,-3,"props",5,2.1]],
	4:[["sprout","Молодой колос",-31,-2,"edges",5,1.9],
		["bloom","Тройной колос",3,-3,"edges",5,2.1],
		["thorn","Колючий колос",40,-24,"edges",5,2.4],
		["keepsake","Резная шкатулка",26,17,"props",5,1.15]],
	5:[["tracks","Следы на глине",-5,28,"edges",1,1.7],
		["tools","Кожаная сумка",1,34,"props",5,1.2],
		["trail","Карта лесничего",28,-4,"edges",7,1.7]],
	6:[["coil","Списанный бур",-23,3,"brass",4,2.3],
		["drill","Записка Борина",-17,-5,"edges",7,1.8],
		["drill_bit","Северная выработка",8,-14,"brass",0,1.35]],
	8:[["manifest","Тайник разбойников",6,14,"props",5,1.72]],
	9:[["paw","Медвежьи следы",-4,14,"edges",1,1.7],
		["silk","Обрывки паутины",13,6,"grove",2,2.8],
		["detour","Стрелка из камней",19,25,"grove",3,1.65]]
}

static func build(z):
	var area=z.area
	for row in POINTS.get(area,[]):
		var p=Vector2(row[2],row[3])
		var thing=z.interact(row[0],row[1],p)
		thing.sprite=z.stamp(row[4],row[5],p+Vector2.UP*.25,row[6])
		if row[0] in ["cart","coil"]: thing.sprite.modulate=Color("ba9585")
		if row[0]=="cart":
			z.stamp("edges",3,p+Vector2(0,-.15),2.95)
			for side in [-1,1]: gear(z,p+Vector2(.93*side,0),.88)
		if row[0]=="coil": gear(z,p+Vector2(.6,-.1),1.1)
		if row[0]=="bloom": thing.sprite.modulate=Color("96f8cf")
		if row[0]=="thorn": thing.sprite.modulate=Color("be82f8")
	if area==3:
		z.stamp("edges",5,Vector2(15,17),2.3)
		z.stamp("props",5,Vector2(-13,14),1.9)
		z.stamp("edges",5,Vector2(13,17),1.5)
	if area==7:
		z.wheel=gear(z,Vector2(-16.1,14.4),2.)
		z.reserved.append(Vector2(-10,17))
		z.stamp("edges",3,Vector2(-18.5,15),3.)
		z.stamp("props",5,Vector2(-10,14),2.35)
	if area==4:
		z.stamp("town",7,Vector2(26,16),5.2,3.8,2,1).modulate=Color("97787b")
		z.stamp("props",5,Vector2(6,-4),2.1)
		gear(z,Vector2(5,-3.7),1.23)
		z.stamp("brass",3,Vector2(8,-4),2.4).modulate=Color("ad8275")
		for side in [-1,1]:
			for i in 4:
				var p=Vector2(40+side*(4+i*.83),-29+i*.9)
				z.stamp("edges",2,p,2.7).modulate=Color("bb79fb")
			z.stamp("edges",3,Vector2(46,side*3),3.4)
	if area==10:
		for x in [-4,4]:
			z.stamp("edges",3,Vector2(x,26),4.3)
			z.stamp("props",8,Vector2(x*.55,26),1.6)
		for p in [Vector2(11,-12),Vector2(11,1),Vector2(27,1),Vector2(27,-12)]:
			z.stamp("edges",4,p,4.)
	refresh(z)

static func gear(z,p,width):
	var s=z.stamp("brass",0,p,width)
	s.position+=Vector3.UP*width*.73
	s.offset=Vector2.ZERO
	return s

static func refresh(z):
	var q=z.w.record.data.quest
	if z.area==4 and z.threshold: z.threshold.set_shader_parameter("state",int(q.has("latch")))
	if z.area==7 and q.has("mill") and not z.miller:
		var state=z.rng.state
		z.miller=z.interact("miller","Мельник",Vector2(-10,17),5)
		z.rng.state=state
	if z.area==3 and q.has("family_done") and not z.box:
		z.box=z.stamp("props",5,Vector2(-10,14.6),.82)
	for o in z.things:
		if o.key in ["tools","manifest","keepsake","drill_bit"]:
			o.sprite.visible=not q.has(o.key)
		if o.key=="garden" and q.has("latch"): o.label="Сады • защёлка открыта"
		if o.key=="mill" and q.has("mill"): o.label="Исправный привод"
