extends "res://src/room.gd"
# Separate scene, no journal or profile. Real collision space, attacks and modifiers.
const COUNTS=[20,50,100,200,50,20,0]
var mode=1
var step=0
var parade=[]
func _ready():
	super._ready()
	show_fps=true
	configure(1)
func scenario():
	return "Полигон %d / 7   ·   1–4 толпа   5 стихии   6 залп   7 облики   F3 скрыть"%mode
func configure(n):
	mode=n
	step=0
	meter.reset()
	for r in parade: r.free()
	parade.clear()
	restart(1)
	clear_props()
	for m in fight.foes: m.free()
	fight.foes.clear()
	fight.routes.clear()
	hero.position=Vector3.ZERO
	hero.visible=n!=7
	fight.started=true
	if n==7:
		for i in 22:
			var r=Body.Rig.new()
			add_child(r)
			r.setup(r.HEROES[i])
			r.position=world(Vector2(80+i%11*80,255+i/11*130))
			r.dress(1+i%9)
			parade.append(r)
		return
	for i in COUNTS[n-1]:
		var p=Vector2(480,270)+Vector2(cos(i*2.4)*372,sin(i*2.4)*143)*sqrt(float(i+1)/COUNTS[n-1])
		var m=spawn("BlueFly",p,10000,2.7,.35)
		m.serial=i
		m.age=i*.41
		m.cooldown=(i%53)*.021
		fight.foes.append(m)
func _unhandled_key_input(e):
	if not e.pressed or e.echo: return
	if e.physical_keycode>=KEY_1 and e.physical_keycode<=KEY_7:
		configure(1+e.physical_keycode-KEY_1)
	elif e.physical_keycode in [KEY_F3,KEY_F10,KEY_F11]: super._unhandled_key_input(e)
	elif e.physical_keycode==KEY_ESCAPE: get_tree().quit()
func _physics_process(dt):
	step+=1
	hero.invulnerable=5.
	if mode==7:
		for r in parade:
			r.rotation.y=step*.015
			r.pose(dt*4.,dt)
		return
	if mode==5 and step%9==1:
		for i in fight.foes.size():
			fight.mix.apply_hit(fight,fight.foes[i],{"mods":1<<((i+step/9)%5),"vel":Vector3.RIGHT,"damage":.1})
	if mode==6 and step%3==1:
		for j in 24:
			fight.shoot(hero,Vector3.RIGHT.rotated(Vector3.UP,j*TAU/24.+step*.03))
	super._physics_process(dt)
