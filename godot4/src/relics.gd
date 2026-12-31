extends RefCounted
# One bit per unique acquisition. API shared by the workshop and set preview.
const IDS := ["IT-031","IT-032","IT-011","IT-012","IT-109","IT-085","IT-098","IT-033","IT-022","IT-023","IT-024","IT-026"]
const NAMES := ["Янтарное кольцо","Бусина быстрого ветра","Походные сапоги","Кожаный жилет","Медальон первой тропы","Перчатки лучника","Зачарование ровного полёта","Кольцо дальнего берега","Призма расщепления","Руна точного пути","Руна полой иглы","Руна зеркальной кромки"]
const SHORT := ["Янтарное кольцо","Бусина ветра","Сапоги","Жилет","Медальон","Перчатки","Ровный полёт","Дальний берег","Призма","Точный путь","Полая игла","Зеркало"]
const BONUS := ["+5% урона","+5% к темпу","+5% к шагу","+1 к макс. ОЗ","+5% урона","+6% к темпу","+8% к скорости","+8% дальности","2 осколка","Наведение","+1 цель","1 отскок"]
const STORY := [
	"Жук в янтаре старше дороги, на которой нашли кольцо.",
	"Если приложить к уху, слышен свист перевала.",
	"Двойная подошва из мастерской у медного рудника.",
	"На подкладке вышито имя прежнего владельца.",
	"На обороте выбита дорога, которой нет на картах.",
	"Кожа на пальцах отполирована тысячами бросков.",
	"Латунная птица всегда держит крылья против ветра.",
	"В синем камне виден берег даже в глубине подземелья.",
	"В каждой грани горит свой свет. Они никогда не сливаются.",
	"Резчик клянётся, что линия на камне меняется сама.",
	"В ушко этой иглы можно продеть луч света.",
	"В трещине порой отражается совсем другая комната."]
const DETAIL := [
	"Урон камня складывается с бонусом медальона.",
	"Темп бросков складывается с бонусом перчаток.",
	"Ускоряет обычный шаг. Длина рывка прежняя.",
	"Добавляет пустое сердце. Снятие убирает избыток ОЗ.",
	"Вместе с янтарным кольцом даёт +10% урона.",
	"Вместе с бусиной даёт +11% к темпу бросков.",
	"Камень летит быстрее при той же дальности.",
	"Дольше в пути. Радиусы взрывов прежние.",
	"Первый удар даёт два осколка по 20% урона. Они переносят только огонь и лёд.",
	"Камень доворачивает к врагу впереди до 90° за секунду.",
	"Камень летит дальше после первого врага. Каждую цель задевает один раз.",
	"Один отскок от стены. Остаток пути сохраняется. Повторного урона нет."]
const SPLIT := 256
const SEEK := 512
const PIERCE := 1024
const BOUNCE := 2048
const SPEED := 15.5
const REACH := 38.75
const PERIOD := .21
var mask := 0
var damage := 1.
var rate := 1.
var stride := 1.
var speed := SPEED
var reach := REACH
var base_health := 7

func equip(id: String,hero):
	var i := IDS.find(id)
	if i>=0:
		set_items(mask | (1<<i),hero)

func set_items(bits: int,hero):
	mask = bits & 4095
	damage = 1.+.05*(int(bool(mask & 1))+int(bool(mask & 16)))
	rate = 1.+(.05 if mask & 2 else 0.)+(.06 if mask & 32 else 0.)
	stride = 1.05 if mask & 4 else 1.
	speed = SPEED*(1.08 if mask & 64 else 1.)
	reach = REACH*(1.08 if mask & 128 else 1.)
	hero.max_hp = base_health+int(bool(mask & 8))
	hero.life_cap = hero.max_hp
	hero.hp = minf(hero.hp,hero.max_hp)

func stamp(shot,dir: Vector3):
	shot.damage *= damage
	shot.vel = dir*speed
	shot.life = reach/speed
	shot.lifetime = shot.life
	shot.path = mask & 3840
	if shot.path:
		var excluded: Array[RID] = []
		shot.excluded = excluded

static func steer(shot,foes,dt: float,space,mask: int):
	var heading: Vector3 = shot.vel.normalized()
	var best := pow(.35*REACH,2)
	var serial := 2147483647
	var turn := 0.
	for foe in foes:
		if foe.hp<=0 or foe.get_rid() in shot.excluded:
			continue
		var delta: Vector3 = foe.position-shot.pos
		var dist := delta.length_squared()
		if dist>best or (dist==best and foe.serial>=serial) or dist<.000001 or heading.dot(delta)<.5*sqrt(dist):
			continue
		var ray := PhysicsRayQueryParameters3D.create(shot.pos,foe.position,mask & 9)
		if not space.intersect_ray(ray).is_empty():
			continue
		best = dist
		serial = foe.serial
		turn = heading.signed_angle_to(delta,Vector3.UP)
	var limit := dt*PI*.5
	shot.vel = shot.vel.rotated(Vector3.UP,clampf(turn,-limit,limit))

static func split(f,shot,target):
	for signum in [-1.,1.]:
		var ignored: Array[RID] = [target.get_rid()]
		f.shots.append({"kind":"Rogue","pos":shot.pos,"air":shot.air,"stone":shot.stone,
			"mods":shot.mods & 3,"damage":shot.damage*.2,"shard":signum,
			"vel":shot.vel.rotated(Vector3.UP,signum*deg_to_rad(35.)),
			"life":shot.lifetime*.5,"lifetime":shot.lifetime*.5,"path":0,"excluded":ignored})

# Sweep the unspent part of this tick again after a wall or pierced actor.
static func advance(f,shot,space,mask: int,dt: float) -> bool:
	var step := minf(dt,shot.life)
	if shot.path & SEEK:
		steer(shot,f.foes,step,space,mask)
	shot.life -= step
	var left: float = shot.vel.length()*step
	for pass_index in 3:
		if left<.000001:
			break
		var dest: Vector3 = shot.pos+shot.vel.normalized()*left
		var ray := PhysicsRayQueryParameters3D.create(shot.pos,dest,mask,shot.excluded)
		ray.hit_from_inside = true
		var impact: Dictionary = space.intersect_ray(ray)
		if impact.is_empty():
			shot.pos = dest
			break
		left -= shot.pos.distance_to(impact.position)
		shot.pos = impact.position
		var obj = impact.collider
		if obj is CharacterBody3D:
			var landed: bool = f.mix.apply_hit(f,obj,shot)
			if landed and shot.path & SPLIT:
				split(f,shot,obj)
				shot.path &= ~SPLIT
			if not shot.path & PIERCE:
				return false
			shot.path &= ~PIERCE
			shot.excluded.append(obj.get_rid())
		elif shot.path & BOUNCE and obj.collision_layer==1 and not impact.normal.is_zero_approx():
			shot.path &= ~BOUNCE
			shot.vel = shot.vel.bounce(impact.normal)
			var epsilon := minf(left,.001)
			shot.pos += shot.vel.normalized()*epsilon
			left -= epsilon
			f.burst(shot.pos,Color("dab9ff"),5)
		else:
			return false
	return shot.life>0.
