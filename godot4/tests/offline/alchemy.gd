extends SceneTree
# Capture real HUD drawing calls, Sprite3D layers and Godot collision events
# from the H4 range. Background and text rasterization are diagnostic only.
var out: FileAccess
var art
var stones
var factor := 1.
var focus := Vector2.ZERO
var middle := Vector2.ZERO
const STEP := 1./60.

func _initialize():
	call_deferred("run")
func view(at := Vector2.ZERO,zoom := 1.):
	factor = zoom
	focus = at
	middle = Vector2(480,270) if zoom!=1. else Vector2.ZERO
func pos(p):
	return middle+(p-focus)*factor
func cmd(num: int,values := []):
	out.store_32(num)
	for v in values:
		out.store_float(v)
func color(col):
	for v in [col.r,col.g,col.b,col.a]:
		out.store_float(v)
func draw_line(a,b,col,width,_aa=true):
	a = pos(a)
	b = pos(b)
	cmd(1,[a.x,a.y,b.x,b.y,width*factor])
	color(col)
func draw_circle(p,r,col):
	p = pos(p)
	cmd(2,[p.x,p.y,r*factor])
	color(col)
func draw_rect(rect,col,filled=true,width=1.):
	var p = pos(rect.position)
	cmd(3,[p.x,p.y,rect.size.x*factor,rect.size.y*factor,0. if filled else width*factor])
	color(col)
func draw_texture_rect_region(_tex,rect,region,hue):
	var p = pos(rect.get_center())
	cmd(4,[0,p.x,p.y,region.position.x,region.position.y,256,256,rect.size.x*factor/256.,rect.size.y*factor/256.,0.,hue.a])
func panel(x,y,w,h):
	draw_rect(Rect2(x,y,w,h),Color("211824f4"))
	draw_rect(Rect2(x,y,w,h),Color("af7947"),false,1.4)
	draw_rect(Rect2(x+3,y+3,w-6,h-6),Color("634338"),false)
func label_at(txt,x,y,size=14,col=Color("fff0cb")):
	var p = pos(Vector2(x,y))
	cmd(5,[p.x,p.y,size*factor])
	color(col)
	out.store_pascal_string(txt)
func draw_polyline(pts,hue,w,aa):
	for i in range(1,pts.size()):
		draw_line(pts[i-1],pts[i],hue,w,aa)
func draw_colored_polygon(pts,hue):
	cmd(6,[pts.size()])
	color(hue)
	for a in pts:
		var p = pos(a)
		out.store_float(p.x)
		out.store_float(p.y)
func enemy(room,unit):
	var paper = unit.paper
	paper.paint(unit)
	var feet: Vector2 = room.screen(unit.position)
	draw_circle(feet,14.,Color("110b167b"))
	for i in paper.used:
		var layer: Sprite3D = paper.pieces[i]
		var tex: int = ["Elements.png","atlas.png","larva.png","wings.png"].find(layer.texture.resource_path.get_file())
		assert(tex>0)
		var r := layer.region_rect
		var sc := layer.scale*factor
		var theta := -layer.rotation.z
		var offset := Vector2(layer.offset.x*sc.x,-layer.offset.y*sc.y).rotated(theta)
		var pt: Vector2 = pos(feet+Vector2(layer.position.x,-layer.position.y)*40.)+offset
		cmd(4,[tex,pt.x,pt.y,r.position.x,r.position.y,r.size.x,r.size.y,-sc.x if layer.flip_h else sc.x,sc.y,theta,1.])
	if unit.hp<unit.max_hp:
		var hp := feet-Vector2(0,62 if unit.kind=="BlueFly" else 43)
		art.target(self,unit,feet,hp,room.fight.mix.clock)
		draw_rect(Rect2(hp-Vector2(17,0),Vector2(34,5)),Color("231623"))
		draw_rect(Rect2(hp-Vector2(16,-1),Vector2(32.*unit.hp/unit.max_hp,3)),Color("ff8456"))
func frame(room,mask):
	var f = room.fight
	var mix = f.mix
	cmd(7)
	view(Vector2(397,249),2.03)
	for unit in f.foes:
		enemy(room,unit)
	for event in mix.events:
		art.impact(self,event,room.screen(event.point),mix.clock)
	for shot in f.shots:
		var p: Vector2 = room.screen(shot.pos)-Vector2(0,16)
		art.projectile(self,p,Vector2.LEFT,2.5-shot.life,shot.mods)
		stones.draw(self,p,Vector2.LEFT,shot.life,shot.stone)
	view()
	var cols = art.bits(mask)
	var ids = art.available(mask)
	var names := []
	for col in cols:
		names.append(mix.SHORT[col])
	var title: String = " + ".join(names)
	if not ids.is_empty() and ids[0]<8:
		title += "    /    "+mix.TITLE[ids[0]]
	label_at(title,480,43,23,art.GOLD)
	var help: String = mix.HELP[cols[0]] if ids.is_empty() else mix.RESULT[ids[0]]
	if mask==8:
		help = "На полигоне яд гарантирован. В бою шанс 20%. До трёх доз по 0,08 сразу и 0,03 в секунду."
	label_at(help,480,507,17)
	for k in cols.size():
		art.sprite(self,cols[k],0,Vector2(836,177+k*120),116.)
	label_at("H4   /   Полигон",101,41,13,art.BLUE)
	cmd(8)
func run():
	out = FileAccess.open("res://out/review/alchemy.bin",FileAccess.WRITE)
	var room = load("res://room.tscn").instantiate()
	root.add_child(room)
	room.set_physics_process(false)
	art = load("res://src/element_art.gd")
	stones = load("res://src/stones.gd")
	room.fight.mix.selected = 3
	for j in 72:
		cmd(7)
		art.book(self,room)
		cmd(8)
	for mask in [1,2,4,8,16]+room.fight.mix.PAIRS:
		room.restart(1,true)
		var f = room.fight
		f.mix.selected = mask
		await physics_frame
		for j in 156:
			f.tick(STEP,Vector3.ZERO,Vector3.LEFT if j in [7,85] else Vector3.ZERO,false)
			if j%2==0:
				frame(room,mask)
			await physics_frame
		print("RANGE ",mask," hp=",f.foes[0].hp," reaction=",f.mix.last)
	cmd(0)
	out.close()
	quit()
