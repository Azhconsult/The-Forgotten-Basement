extends "res://src/body.gd"
const Book=preload("res://kingdom/bestiary.gd")
var species:int
var spec:Array
var home:Vector3
var state="patrol"
var timer=0.
var total=0.
var lost=0.
var lock=Vector3.RIGHT
var roll=0.
var step=0.
var hits=0
var repairs=2
var beam=null
var beam_time=0.
var pursuit=0.
var aggro_radius:float
var attack_range:float
var leash_radius:float
var deaggro_delay:float
var path_back:Array[Vector3]=[]
var native_art=false
var key=""
func init(id,where,index):
	species=id
	spec=Book.TYPES[id]
	serial=index
	home=where
	position=home
	aggro_radius=spec[4]
	attack_range=spec[5]
	leash_radius=spec[6]
	deaggro_delay=spec[7]
	age=index*1.17
	native_art=id in [6,10,12,19]
	if native_art:
		setup("Grub" if id==12 else ("Weaver" if id==10 else "BlueFly"),spec[1],spec[2],spec[3])
		set_style(true)
		if id==6:
			paper.scale*=.73
		return
	hp=spec[1]
	max_hp=spec[1]
	life_cap=hp
	speed=spec[2]
	radius=spec[3]
	kind="BlueFly" if id in Book.FLIES else "Weaver"
	motion_mode=MOTION_MODE_FLOATING
	axis_lock_linear_y=true
	collision_layer=4
	collision_mask=1 if id in Book.FLIES else 9
	var shape=CollisionShape3D.new()
	shape.shape=SphereShape3D.new()
	shape.shape.radius=radius
	add_child(shape)
	add_child(rig)
	rig.hide()
	paper=preload("res://kingdom/puppet.gd").new()
	add_child(paper)
	paper.paint(self)

func enter(next:String,duration=0.):
	state=next
	total=duration
	timer=duration
	hits=0

func phase()->float:
	return clampf(1.-timer/maxf(total,.001),0.,1.)

func alert():
	if state in ["patrol","return"] and species:
		enter("alert",.28)
		lost=0.

func blade_dir(side:int)->Vector3:
	var t=(phase()-(0. if side==1 else .58))/.4
	var angle=1.38
	if state=="attack": angle=lerpf(1.38,-.55,smoothstep(0.,1.,t))
	if state=="recover": angle=lerpf(-.55,1.38,smoothstep(.05,.65,phase()))
	return lock.rotated(Vector3.UP,side*angle)

func walk(dt:float,movement:Vector3,aim:Vector3):
	previous=position
	var old=position
	if native_art:
		super.walk(dt,movement,aim)
	else:
		age+=dt
		invulnerable-=dt
		hurt-=dt
		if aim.length_squared()>.001: facing=aim.normalized()
		velocity=movement+recoil
		recoil=recoil.move_toward(Vector3.ZERO,dt*32)
		move_and_slide()
	var dist=position.distance_to(old)
	step+=dist*5.2
	roll+=dist/radius*signf(facing.x+.00001)
	if species==21 and state=="wind": roll+=dt*(4+phase()*16)
