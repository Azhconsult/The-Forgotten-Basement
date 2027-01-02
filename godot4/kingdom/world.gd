extends "res://src/room.gd"
const Recipes=preload("res://kingdom/recipes.gd")
var site=""
var offers=[]
const Atlas=preload("res://kingdom/atlas.gd")
const District=preload("res://kingdom/district.gd")
const Encounter=preload("res://kingdom/encounter.gd")
const Overlay=preload("res://kingdom/overlay.gd")
var record
var area=1
var district
var old_pan=Vector2.ZERO
var pan=Vector2.ZERO
var floor_art
var pages=""
var message=""
var message_time=0.
var cause=""
var lesson=false
var harvest=null
var pick_time=0.
var autosave=0.
var last_ground=Vector2.ZERO
var frame_ms=0.
var transit=0.
var metrics=[]
var selected=0
var book_tab=0
var bomb_cooldown=0.
var signal_id=""
var signal_time=0.
var bearing=0.
var anchor=Vector2.ZERO

func _ready():
	super._ready()
	for child in get_children():
		if child is StaticBody3D and child.collision_layer==1: child.free()
	clear_props()
	backdrop.hide()
	floor_art=preload("res://kingdom/terrain.gd").new()
	floor_art.scale=backdrop.scale
	backdrop.get_parent().add_child(floor_art)
	backdrop.get_parent().move_child(floor_art,0)
	hero.rig.setup(record.data.hero)
	hero.set_style(true)
	lights[0].hide()
	lights[1].hide()
	hero.max_hp=8 if record.data.wear&4 else 7
	hero.hp=record.data.hp
	visit(record.data.area,record.data.point)
	record.apply(fight)
	hero.hp=clampf(record.data.hp,1,hero.max_hp)
	if area==1: say("F у наставника — письмо. Учебный двор на юго-западе. На востоке дорога в город.")

func at()->Vector2:
	return Vector2(hero.position.x,hero.position.z)

func screen(pos:Vector3)->Vector2:
	return super.screen(pos)-pan

func valid_floor(p):
	return district.clear(Vector2(p.x,p.z),hero.radius+.01)

func landing(p):
	return p if valid_floor(p) else district.place(last_ground)

func track():
	var limit=(district.bounds*Vector2(40,30.2)-CENTER+Vector2(66,48)).max(Vector2.ZERO)
	var next=(at()*Vector2(40,30.2)).clamp(-limit,limit)
	if area>=20: next.y=-34.
	for s in fight.sparks: s.pos+=pan-next
	old_pan=pan
	pan=next
	if district.entrance: district.entrance.project(self)
	camera.position=camera.basis.z*28+world(pan+CENTER)
	floor_art.position=(CENTER-pan)*backdrop.scale
	lights[2].position=hero.position+Vector3(-1,1.9,.5)
	lights[2].light_energy=.83

func visit(id,p):
	if id==11 and not record.data.open_prison: return
	signal_time=0.
	var start=Time.get_ticks_usec()
	var prev=area
	var cooldown=fight.power.recovery
	var wings=fight.flight.cooldown
	for m in fight.foes: m.free()
	if district: district.free()
	area=id
	record.data.visits+=1
	record.data.visited[id]=true
	if id in [1,3]: record.data.home=id
	hero.position=Vector3.ZERO
	hero.rig.position=Vector3.ZERO
	hero.rig.action=100.
	hero.dash=0.
	hero.slow=0.
	hero.cooldown=0.
	hero.invulnerable=.75
	hero.velocity=Vector3.ZERO
	hero.recoil=Vector3.ZERO
	hero.collision_mask=9
	hero.rig.lift=0.
	dash_requested=false
	fight=Encounter.new()
	fight.setup(self)
	fight.power.recovery=cooldown
	fight.flight.cooldown=wings
	fight.power.total=maxf(.01,cooldown)
	record.apply(fight)
	district=District.new()
	add_child(district)
	district.build(self)
	if p==null:
		p=district.doors[prev]
		if prev>=20 or prev==11: p+=Vector2.DOWN*.75
	last_ground=p
	hero.position=district.place(p)
	floor_art.zone=district
	floor_art.queue_redraw()
	district.animate(0.,at())
	track()
	old_pan=pan
	hero.previous=hero.position
	harvest=null
	lesson=false
	message_time=0
	pages=""
	transit=(Time.get_ticks_usec()-start)*.001
	metrics.append(transit)
	if metrics.size()>80: metrics.pop_front()
	checkpoint()

func checkpoint():
	record.data.area=area
	record.data.point=last_ground
	record.data.hp=hero.hp
	record.data.hero=hero.rig.kind
	var saved=record.save()
	if not saved: say("Не удалось записать профиль")
	autosave=0.
	return saved

func _notification(what):
	if what==NOTIFICATION_WM_CLOSE_REQUEST and district: checkpoint()

func combat_allowed():
	return (area<20 and area not in [1,3]) or (area==1 and Atlas.YARD.has_point(at()))

func nearest():
	var best=null
	var distance=2.25
	for obj in district.things:
		if obj.sprite and not obj.sprite.visible: continue
		var d=obj.p.distance_to(at())
		if d<distance and district.reachable(at(),obj.p):
			distance=d
			best=obj
	return best

func say(line):
	message=line
	message_time=7.

func defeated(m):
	var d=record.data
	d.dead[m.key]=d.clock+110
	if m.key=="7/22/-14":
		d.quest.scythe=true
		say("Косарь остановлен. Почини привод у мельницы.")
	if m.key=="6/24/8":
		d.quest.drill_stopped=true
		say("Бур остановлен. Осмотри северную выработку к югу от него.")
		checkpoint()
	if m.species==22: checkpoint()

func learn(bit):
	if lesson:
		record.data.lessons |= bit
		if record.data.lessons==63:
			lesson=false
			say("Обучение пройдено. Повторить можно во дворе.")

func use():
	var obj=nearest()
	if not obj or harvest!=null or pages: return
	if obj.key in Recipes.SITES or obj.key in Recipes.TRADE:
		site=obj.key
		offers=Recipes.options(site)
		selected=offers.find(site)
		pages="trade"
		dash_requested=false
		return
	match obj.key:
		"door":
			visit(obj.dest,null)
			return
		"lesson":
			lesson=not lesson
			if lesson:
				record.data.lessons=0
				if hero.rig.race=="Troll": hero.hp=maxf(1,hero.max_hp-1)
			say("Выполни упражнения в любом порядке. F у стойки — закончить." if lesson else "Обучение завершено.")
		"prison":
			get_parent().call_deferred("descend")
		"gather":
			harvest=obj
			anchor=at()
			var facing=(obj.p-anchor).normalized()
			bearing=snappedf(atan2(facing.x,facing.y),PI/4.)
			pick_time=.85
			return
		_:
			if obj.key in ["well","rest"]: hero.hp=hero.max_hp
			say(record.interact(obj.key,area,obj.label))
			district.Landmarks.refresh(district)
			if obj.key in ["test","garden","mill"]:
				signal_id={"test":"test","garden":"gate","mill":"mill"}[obj.key]
				signal_time=6. if obj.key!="mill" or not record.data.quest.has("mill") else 0.
				if obj.key=="test": message_time=0.
	checkpoint()

func gather(dt):
	if harvest==null: return
	if at().distance_to(anchor)>.09 or hero.dash>0 or hero.hurt>0:
		harvest=null
		return
	pick_time-=dt
	preload("res://kingdom/gather.gd").pose(hero,pick_time,bearing)
	if pick_time>0: return
	var amount=Recipes.mine(record.data) if harvest.slot==0 else 1
	record.data.bag[harvest.slot]+=amount
	if harvest.slot!=2: record.data.work[0]+=1
	record.data.nodes[harvest.id]=record.data.clock+95.
	district.refresh(harvest)
	say("+%d  "%amount+harvest.label)
	harvest=null
	learn(32)
	checkpoint()

func confirm_offer():
	var obj=nearest()
	var id=offers[selected]
	if not obj or obj.key!=site or id not in Recipes.options(obj.key):
		pages=""
		return
	if Recipes.reason(record.data,id): return
	pages=""
	var before=record.data.duplicate(true)
	var result=record.interact(id,area)
	if checkpoint():
		say(result)
	else:
		record.data=before
		say("Не удалось сохранить. Операция отменена.")

func draw_world(c):
	Overlay.paint(self,c)

func _physics_process(dt):
	if pages!="": return
	var begin=Time.get_ticks_usec()
	elapsed+=dt
	record.data.clock+=dt
	message_time-=dt
	bomb_cooldown-=dt
	signal_time-=dt
	if area==10 and signal_time<=-2.:
		for m in fight.foes:
			if m.species==26 and hero.position.distance_to(m.position)<15.:
				signal_id="border"
				signal_time=4.
				break
			if m.species in [21,22,23,24,25] and hero.position.distance_to(m.position)<9.:
				signal_id="patrol"
				signal_time=3.
	autosave+=dt
	var move=keyboard(KEY_A,KEY_D,KEY_W,KEY_S)
	var aim=keyboard(KEY_LEFT,KEY_RIGHT,KEY_UP,KEY_DOWN)
	if Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		var mouse=get_viewport().get_mouse_position()/backdrop.scale+pan
		aim=hero.position.direction_to(world(mouse+Vector2(0,16)))
	if lesson:
		if move!=Vector3.ZERO: learn(1)
		if dash_requested and hero.dash_cd<=0: learn(4)
		if fight.flight.airborne and hero.rig.race=="Aether" and move!=Vector3.ZERO: learn(8)
	fight.tick(dt,move,aim if harvest==null else Vector3.ZERO,dash_requested)
	dash_requested=false
	if valid_floor(hero.position): last_ground=at()
	if hero.hp<=0:
		hero.hp=hero.max_hp
		visit(record.data.home,Vector2(-8,1) if record.data.home==1 else Vector2(-4,0))
		say(cause if cause else "Стража доставила тебя домой. Снаряжение сохранено.")
		cause=""
	gather(dt)
	district.animate(dt,at())
	track()
	if autosave>8: checkpoint()
	frame_ms=(Time.get_ticks_usec()-begin)*.001

func _unhandled_key_input(e):
	if not e.pressed or e.echo: return
	var k=e.physical_keycode
	if k in [KEY_F10,KEY_F11]:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if DisplayServer.window_get_mode()==DisplayServer.WINDOW_MODE_FULLSCREEN else DisplayServer.WINDOW_MODE_FULLSCREEN)
		return
	if k==KEY_F3: show_fps=not show_fps
	if pages in ["trade","recipes"]:
		if k in [KEY_UP,KEY_DOWN]:
			selected=posmod(selected+(1 if k==KEY_DOWN else -1),offers.size())
		elif k in [KEY_ENTER,KEY_KP_ENTER] and pages=="trade": confirm_offer()
		elif k in [KEY_ESCAPE,KEY_R]: pages=""
		return
	if k==KEY_R:
		offers=Recipes.BOOK.keys()
		selected=0
		pages="recipes"
		dash_requested=false
		return
	if k in [KEY_M,KEY_N,KEY_J,KEY_P,KEY_ESCAPE]:
		var next={KEY_N:"bag",KEY_M:"map",KEY_J:"log"}.get(k,"pause")
		pages="" if next==pages or (k==KEY_ESCAPE and pages!="") else next
		if pages=="bag": learn(16)
		dash_requested=false
		selected=0
		book_tab=0
		return
	if pages=="log":
		if k in [KEY_LEFT,KEY_RIGHT,KEY_TAB]: book_tab=1-book_tab
		return
	if pages=="bag":
		if k in [KEY_UP,KEY_DOWN]: selected=posmod(selected+(1 if k==KEY_DOWN else -1),maxi(1,record.list_items().size()))
		if k in [KEY_ENTER,KEY_SPACE]:
			record.toggle(selected,fight)
			checkpoint()
		return
	if pages=="map" and k==KEY_C and record.data.visited.has(3) and area!=3:
		for m in fight.foes:
			if m.state not in ["patrol","return"]: return
		if fight.shots.is_empty() and not fight.poison: visit(3,Vector2(-4,0))
		return
	if pages!="": return
	match k:
		KEY_F: use()
		KEY_B: use_bomb()
		KEY_SPACE,KEY_SHIFT: dash_requested=true
		KEY_Q:
			if combat_allowed() and harvest==null and fight.power.use(fight): learn(8)
		KEY_F2,KEY_G:
			if area==1 and not combat_allowed():
				var all=hero.rig.HEROES
				var i=all.find(hero.rig.kind)
				fight.clear_combat()
				hero.rig.setup(all[(i^1) if k==KEY_G else (i+2)%all.size()])
				hero.set_style(true)
				fight.flight.select(self)
				checkpoint()

func use_bomb():
	var d=record.data
	if not combat_allowed() or harvest or bomb_cooldown>0: return
	if not d.bombs:
		say("Обычные бомбы продаются в лавке Марты.")
		return
	var targets=[]
	for m in fight.foes:
		if m.species in [0,26] or m.position.distance_to(hero.position)>fight.mix.RADIUS: continue
		var ray=PhysicsRayQueryParameters3D.create(hero.position,m.position,9)
		if hero.get_world_3d().direct_space_state.intersect_ray(ray).is_empty(): targets.append(m)
	if targets.is_empty():
		say("Подойди к противнику на 2,6 м. Бомба сохранена.")
		return
	d.bombs-=1
	bomb_cooldown=1.25
	fight.burst(hero.position,Color("ffba50"),22)
	for m in targets:
		m.alert()
		fight.mix.secondary(fight,m,1.,2)
	say("Осталось бомб  •  %d"%d.bombs)
	checkpoint()
