extends "res://src/paper.gd"
# CEN01, CEN05 and CEN09. Source anchors and cells come from the original atlases.
const WINGS := preload("res://assets/wings.png")
const LARVA := preload("res://assets/larva.png")
const SPIDER := preload("res://assets/atlas.png")
static var parts: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/bestiary.json"))
var mirror := 1.
var heading := Vector2.DOWN
var amount := 0.
var cycle := 0.
var started := false

func advance(actor, distance: float, dt: float):
	if actor.kind!="Grub":
		return
	var angle: float = actor.rig.rotation.y
	heading = Vector2(sin(angle),cos(angle))
	started = true
	amount = lerpf(amount,minf(distance*65.,1.),1.-exp(-18*dt))
	cycle = fposmod(cycle+distance*40./22.,1.)

func pose(actor):
	match actor.kind:
		"BlueFly": fly(actor)
		"Weaver": weaver(actor)
		"Grub": grub(actor)

func fly(actor):
	# A wing's hinge stays on the thorax through banking and the upstroke.
	var beat: float = actor.age*36.
	var bank: float = clampf(actor.velocity.x*.053,-.24,.24)
	var swing := sin(beat)*.48+sin(beat*2)*.08
	var size := Vector2(parts.fly[2],parts.fly[3])
	var y: float = parts.wings.y
	var center := Vector2(53,42)
	var squash := smoothstep(1.63,1.87,actor.cooldown)
	var body := Vector2(0,-29.-sin(actor.age*7)*4.+squash*4.)
	var scale_px := .56
	for i in 2:
		var hinge: Array = parts.wings.axles[i]
		var pin := Vector2(hinge[0],hinge[1])
		var at := body+((pin-center)*scale_px).rotated(bank)
		stamp(WINGS,Rect2(Vector2(2+120*i,y),size),pin,at,bank+(1 if i else -1)*swing,
			Vector2(.91+.09*cos(beat),1)*scale_px)
	stamp(WINGS,Rect2(Vector2(242,y),size),center,body,bank,Vector2(1.+squash*.12,1.-squash*.11)*scale_px)

func weaver(actor):
	var frame := int(actor.rig.phase*4)%4
	if actor.cooldown>2.19:
		frame = 5 if actor.cooldown>2.29 else 6
	elif actor.cooldown>0 and actor.cooldown<.28:
		frame = 4
	var r: Array = parts.weaver[frame]
	if absf(actor.facing.x)>.16:
		mirror = signf(actor.facing.x)
	var size := Vector2(r[2],r[3])
	var roll: float = actor.velocity.x*.037
	stamp(SPIDER,Rect2(Vector2(r[0],r[1]),size),size*Vector2(.5,.76),Vector2.ZERO,roll,Vector2(mirror,1)*.68)

# Travel the exact 3D history recorded by R6 for the rear segments.
func along(actor, distance: float) -> Vector2:
	var here: Vector3 = actor.position
	var back := -distance
	for past in actor.rig.trail:
		if back<=0:
			break
		var span := here.distance_to(past)*40.
		if span>back:
			here = here.lerp(past,back/span)
			back = 0.
			break
		here = past
		back -= span
	var delta: Vector3 = here-actor.position
	return (Vector2(delta.x,delta.z)*40.-heading*back)*Vector2(1,.755)

const SIZES := [1.,1.,1.08,.84,.83]
const WIDTHS := [51.,47.,43.]
func grub(actor):
	if not started:
		heading = Vector2(actor.facing.x,actor.facing.z)
	if absf(heading.x)>.16:
		mirror = -signf(heading.x)
	var north := heading.y<-.58
	for k in 5:
		var i := k if north else 4-k
		var t := i*.25
		var phase := cycle*TAU-3.85*t
		var wave := amount*22./TAU*(1.12*sin(phase)+.065*sin(2*phase))
		var squeeze := (.5+.5*sin(phase))*amount
		var at := along(actor,14.-11.*i+wave)
		var width: float = 28.*SIZES[i]*(1.+.075*squeeze)
		at.y += 4.-width*.55-(sin(PI*t)*7.4+1.6)*squeeze-(1.-amount)*sin(actor.age*3.8-t*3)*.65
		var cell := 0 if i==0 and not north else (2 if i==4 else 1)
		var r: Array = parts.grub[cell]
		var factor: float = width/WIDTHS[cell]
		stamp(LARVA,Rect2(r[0],r[1],r[2],r[3]),Vector2(46,46),at,0.,Vector2(mirror,1.+.09*squeeze)*factor)
