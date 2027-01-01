extends "res://src/fight.gd"
const Book=preload("res://kingdom/bestiary.gd")
const Mob=preload("res://kingdom/creature.gd")
var clouds=[]
var poison=0.
var tick_id=0

func launch():
	started=true

func add(id,where,key):
	var m=Mob.new()
	room.add_child(m)
	m.init(id,where,foes.size())
	m.key=key
	foes.append(m)
	return m

func strike(target:Body,damage:float,impulse:Vector3)->bool:
	if target==hero:
		if not room.combat_allowed(): return false
		return super.strike(target,damage,impulse)
	var id=target.species
	if id==0:
		target.hurt=.08
		room.learn(2)
		return false
	target.alert()
	if id==26 and room.record.data.wear!=15:
		room.say("Жнец неуязвим. Нужны четыре надетые части брони жатвы.")
		return false
	if id in [4,21,23] and target.state!="recover": damage*=.55
	if id in [11,21,22] and target.state=="recover": damage*=1.5
	if id in [15,21,23,26]: impulse=Vector3.ZERO
	return super.strike(target,damage,impulse)

func secondary(target:Body,damage:float):
	if target!=hero and (not target.species or (target.species==26 and room.record.data.wear!=15)): return
	super.secondary(target,damage)

func defeat(target:Body):
	room.defeated(target)
	super.defeat(target)

func hurt_by(m,damage=1):
	if power.diverted(m):
		power.absorb(self)
		return
	if m.species==26 and room.record.data.wear!=15:
		if hero.dash>0 or hero.invulnerable>0: return
		hero.hp=0
		room.cause="Жнец-Страж • смертельный физический удар. Надень все четыре части жатвы."
		return
	strike(hero,damage,m.lock*4)

func closest_machine(m):
	var friend=null
	var need=0.
	for other in foes:
		if other.species not in [21,22,23,24] or other.position.distance_to(m.position)>5.: continue
		var missing=other.life_cap-other.hp
		if missing>need:
			need=missing
			friend=other
	return friend

func release(m):
	var id=m.species
	if id==25 and m.repairs>0:
		var ally=closest_machine(m)
		if ally:
			m.repairs-=1
			ally.hp=minf(ally.life_cap,ally.hp+2.)
			m.beam=ally
			m.beam_time=.42
			burst(ally.position,Color("79f49f"),11)
			return
	if id in Book.RANGED:
		shots.append({"pos":m.position,"vel":m.lock*(6.25 if id==10 else 8.),"kind":"Weaver" if id==10 else "Fly","life":1.25,"damage":1,"venom":id==15})
	elif id==18:
		clouds.append({"at":m.position,"life":2.4})
	elif id==26 and m.hp<m.life_cap*.5:
		for i in [-1,0,1]:
			shots.append({"pos":m.position,"vel":m.lock.rotated(Vector3.UP,i*.4)*8.,"life":1.6,"kind":"Reaper","damage":2})

func attack(m,delta,dt):
	var id=m.species
	var u=m.phase()
	var dist=delta.length()
	var v=Vector3.ZERO
	if id in Book.CHARGE:
		var speed_table={2:12.,3:10.,4:9.,5:7.,6:10.,11:8.,16:7.,20:8.,21:15.,24:10.}
		var rate=1.
		if id in [2,21]: rate=(.45+.55*smoothstep(0,.15,u))*(1.-smoothstep(.72,1.,u))
		if id==24 and u<.45: m.lock=m.lock.lerp(delta.normalized(),dt*3.).normalized()
		v=m.lock*speed_table[id]*rate
		var span=Geometry3D.get_closest_point_to_segment(delta,Vector3.ZERO,v*dt)
		if not m.hits and delta.distance_to(span)<=hero.radius+m.radius and (id not in [5,11] or u>.67):
			hurt_by(m,2 if id in [2,21,24] else 1)
			m.hits=1
	elif id==22:
		for side in [1,-1]:
			var bit=1 if side==1 else 2
			var progress=(u-(0. if side==1 else .58))/.4
			if progress<0. or progress>1. or m.hits&bit: continue
			var axis=m.blade_dir(side)
			var near=Geometry3D.get_closest_point_to_segment(delta,axis*.48,axis*2.35)
			if delta.distance_to(near)<hero.radius+.22:
				m.hits |= bit
				hurt_by(m)
	elif id not in Book.RANGED and id!=18 and not m.hits and u>=.28 and u<=.8:
		if dist<m.attack_range+hero.radius and (dist<.6 or m.lock.dot(delta.normalized())>.24):
			hurt_by(m,2 if id in [9,23,26] else 1)
			m.hits=1
	return v

func enemy_step(m:Body,dt:float):
	var id=m.species
	if id==0:
		m.hurt-=dt
		return
	var target=power.center if power.diverted(m) else hero.position
	var delta=target-m.position
	var dir=delta.normalized()
	var dist=delta.length()
	var far=m.home.distance_to(m.position)
	if m.state=="patrol" and dist>m.aggro_radius+10 and (tick_id+m.serial)%6:
		return
	m.timer-=dt
	m.beam_time-=dt
	var v=Vector3.ZERO
	var facing=m.facing
	if m.state not in ["patrol","return"]:
		m.lost=m.lost+dt if dist>m.aggro_radius*1.22 else 0.
		if far>m.leash_radius or m.lost>m.deaggro_delay:
			m.enter("return")
		elif m.path_back.is_empty() or m.path_back.back().distance_to(m.position)>.65:
			m.path_back.append(m.position)
			if m.path_back.size()>96: m.path_back.clear()
	match m.state:
		"patrol":
			if dist<m.aggro_radius:
				m.alert()
				facing=dir
			elif m.speed>0:
				var p=m.home+Vector3(sin(m.age*.8),0,sin(m.age*.51))*(1.55 if id==21 else .56)
				v=(p-m.position).limit_length(1.)*1.4
				facing=v
		"return":
			if far<.36 or m.timer < -9.:
				if far>=.36: m.position=m.home
				m.enter("patrol")
				m.path_back.clear()
				m.hp=m.life_cap
				m.marks=null
			else:
				while m.path_back.size() and m.position.distance_to(m.path_back.back())<.4: m.path_back.pop_back()
				var go=m.home if m.path_back.is_empty() else m.path_back.back()
				v=m.position.direction_to(go)*maxf(3.2,m.speed*1.5)
				facing=v
		"alert":
			facing=dir
			if m.timer<=0.: m.enter("chase")
		"chase":
			facing=dir
			m.lock=dir if dist>.001 else m.facing
			var detour=Vector3.ZERO if id in Book.FLIES or id==15 else room.district.steering(m,target,dt)
			if not detour.is_zero_approx():
				v=detour*m.speed
				facing=detour
			elif dist<=m.attack_range or (id==25 and m.repairs and closest_machine(m)):
				m.enter("wind",m.spec[8])
			else:
				var side=Vector3(-dir.z,0,dir.x)
				v=dir
				if id in [3,6,8,19]: v+=side*(.83 if id==8 else sin(m.age*3)*.65)
				if id in [1,6,8]:
					for other in foes:
						if other==m: continue
						var d=m.position-other.position
						v+=d.normalized()*maxf(0,1.22-d.length())
				v=v.normalized()*m.speed
				if id in [12,16,20]: v*=.72+.48*sin(m.age*9.)
		"wind":
			facing=m.lock
			if m.timer<=0:
				m.enter("attack",m.spec[9])
				release(m)
		"attack":
			facing=m.lock
			v=attack(m,delta,dt)
			if m.timer<=0:
				m.enter("recover",m.spec[10])
				v=Vector3.ZERO
		"recover":
			if id in [7,14,19,25] and dist<m.attack_range*.9: v=-dir*2.9
			if id==5: v=Vector3(dir.z,0,-dir.x)*3.
			if m.timer<=0: m.enter("chase")
	if id==10 and m.state=="wind": m.cooldown=2.4
	m.walk(dt,v*mix.movement(m),facing)

func projectile_hit(target,shot):
	if strike(target,shot.get("damage",1),shot.vel.normalized()*2.2) and shot.get("venom",false):
		poison=1.3

func clear_combat():
	shots.clear()
	patches.clear()
	sparks.clear()
	clouds.clear()
	poison=0.
	power.cancel()
	mix.events.clear()
	hero.slow=0.
	hero.recoil=Vector3.ZERO
	hero.rig.action=100.
	hero.cooldown=0.

func tick(dt:float,move:Vector3,aim:Vector3,dash:bool):
	tick_id+=1
	time+=dt
	var safe=not room.combat_allowed()
	if safe and (not shots.is_empty() or power.pending or power.source!="" or not patches.is_empty()): clear_combat()
	control(dt,move,Vector3.ZERO if safe else aim,dash)
	if safe or not room.combat_allowed():
		if not safe: clear_combat()
		sparks.clear()
		return
	for spark in sparks.duplicate():
		spark.ttl-=dt
		spark.pos+=spark.vel*dt
		if spark.ttl<=0: sparks.erase(spark)
	mix.tick(self,dt)
	for patch in patches.duplicate():
		patch.life-=dt
		if patch.life<=0: patches.erase(patch)
		elif not flight.airborne and not power.active("Stag") and hero.position.distance_to(patch.pos)<1.02 and hero.dash<=0: hero.slow=.18
	for c in clouds.duplicate():
		c.life-=dt
		if c.life<=0: clouds.erase(c)
		elif c.at.distance_to(hero.position)<2.1: strike(hero,1,Vector3.ZERO)
	for m in foes:
		var visible=abs(m.position.x-hero.position.x)<25. and abs(m.position.z-hero.position.z)<19.
		if m.visible!=visible: m.visible=visible
		enemy_step(m,dt)
	if poison>0:
		poison-=dt
		if poison<=0: strike(hero,1,Vector3.ZERO)
	advance_shots(dt)
	if room.area==1:
		for s in shots.duplicate():
			if not room.Atlas.YARD.has_point(Vector2(s.pos.x,s.pos.z)): shots.erase(s)
