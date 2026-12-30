extends "res://src/paper.gd"
# C09 paperdoll, adapted from migration/src/c09/actor.js. Separate
# locomotion and aim so throwing never resets the foot cycle.
const GEAR := preload("res://assets/rogue.png")
static var gear: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/rogue.json"))
const KIT := preload("res://assets/kit.png")
const HEAD := [preload("res://assets/skin.png"),preload("res://assets/hair.png"),preload("res://assets/face.png")]
static var kit: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/kit.json"))
static var heads: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/heads.json"))
var direction := 0
var flip := 1.
var profile := 0
var dx := 0.
var dy := 1.
var lean := 0.
var sink := 0.
var beat := 0.
var stride := 0.
var release := 0.
var draw_back := 0.
var female := false

func layer(key: String, pin: Vector2, at: Vector2, angle: float, size: Vector2):
	var r: Array = gear[key]
	stamp(GEAR,Rect2(r[0],r[1],r[2],r[3]),pin*Vector2(r[2],r[3]),at*Vector2(flip,1),angle*flip,size*Vector2(flip,1))

func part(key: String, x: float,y: float, angle:=0., w:=1., h:=1.):
	var r: Array = kit[key]
	stamp(KIT,Rect2(r[0],r[1],r[2],r[3]),Vector2(-r[4],-r[5]),
		Vector2(x*flip,y),angle*flip,Vector2(w*flip,h))

func link(key: String, a: Vector2,b: Vector2,width: float):
	part(key,a.x,a.y,atan2(a.x-b.x,b.y-a.y),width,maxf(.05,a.distance_to(b)/63.))

func leg(side: int, travel: Vector2):
	var swing := -side*sin(beat)*stride
	var step := side*cos(beat)*stride
	var x := travel.x
	var gap := 38. if female else 46.
	var bulk := .88 if female else 1.
	var foot := Vector2(side*gap*(1.-.82*x*x)+x*(step*53+side*14*(1.-stride)),
		-34*maxf(0,swing)+travel.y*step*18-side*x*5)
	var hip := Vector2(side*gap*.62*(1.-.82*absf(x))+lean*.28,-110+sink*.74)
	var angle := x*maxf(0,swing)*.36
	var ankle := foot+Vector2(0,-48*bulk).rotated(angle)
	var knee := (hip+ankle)*.5+Vector2(x*maxf(0,swing)*18,-3)
	link("thigh",hip,knee,bulk)
	link("thigh",knee-Vector2(0,2),ankle+Vector2(0,7),bulk)
	var boot := roundi(acos(clampf(travel.y,-1.,1.))*4/PI)
	layer("boot"+str(boot),Vector2(.5,.97),foot,angle,Vector2(signf(x) if absf(x)>.3 else side,1)*bulk*.94)

func arm(side: int, torso: float):
	var main := side==-1
	var bulk := .88 if female else 1.
	var shoulder := Vector2(side*(49 if female else 58)*(1.-.8*dx*dx)+lean,torso+19-side*dx*5)
	var swing := -side*cos(beat)*stride*(1.-release)
	var hand := Vector2(lean+side*(76 if female else 87)*(1.-.82*dx*dx)+dx*(swing*62+11)+side*11*swing*dy,
		torso+100*bulk+1-side*dx*6+dy*swing*31-absf(swing)*31)
	if main:
		hand += Vector2((dx*101+46*(1.-dx))*(release-.4*draw_back),-draw_back*96-release*(56-40*dy))
	else:
		hand -= Vector2(dx*48,21)*release
	var rot := atan2(shoulder.x-hand.x,hand.y-shoulder.y)
	layer("arm",Vector2(.5,.19),shoulder,rot,Vector2(side*bulk,maxf(.42,shoulder.distance_to(hand)/87.)))
	layer("leather",Vector2(.5,.76),hand,rot,Vector2(.82*bulk,.62*bulk))
	if main and release<.24:
		var sign_x := 1 if dx>.45 else -1
		layer("blade0",Vector2(.22,.5),hand,(-.63-draw_back*1.6)*sign_x,Vector2(sign_x,1)*.86)
	layer("hand" if main and release>.24 else "fist",Vector2(.5,.7),hand,rot-side*.12,Vector2(-side,1)*bulk*.79)

func pose(actor):
	unit = 70./340./40.
	female = actor.rig.kind=="RogueF"
	var facing: Vector3 = actor.facing
	direction = posmod(roundi(atan2(facing.x,facing.z)*4/PI),8)
	flip = -1. if direction>4 else 1.
	profile = mini(direction,8-direction)
	dx = sin(profile*PI/4.)
	dy = cos(profile*PI/4.)
	var travel := Vector2(actor.rig.lean.x*flip,actor.rig.lean.z)
	var dash: bool = actor.dash>0
	stride = actor.rig.stride
	beat = actor.rig.phase*TAU
	var swing := sin(beat)*stride
	var breath := sin(actor.age*3.4)
	# Cooldown starts on the same simulation tick as projectile release.
	release = smoothstep(.072,.197,actor.cooldown)
	draw_back = sin(clampf(actor.cooldown/.092,0,1)*PI)
	lean = travel.x*173+dx*(release*23+(52 if dash else 0))+swing*3
	sink = release*13-absf(swing)*11+breath*2+travel.y*32+(25 if dash else 0)
	var neck := (-198 if female else -208)+sink
	var torso := neck+7
	var width := .86 if female else 1.
	var gait := travel.normalized() if travel.length()>.012 and not dash else Vector2(dx,dy)
	leg(1,gait)
	leg(-1,gait)
	part("hips",lean*.28,-117+sink*.74,0.,width*(1.-.28*dx),.94)
	if profile>0:
		arm(1,torso)
	if profile==4:
		arm(-1,torso)
	if dx>.4 or stride>.1:
		part("tail",lean,neck+10,-.1+breath*.08+.18*swing,1.+stride*.2,1.)
	layer("torso"+str(profile),Vector2(.5,.09),Vector2(lean*.71,torso),lean*.003,Vector2(width*1.11,((121 if female else 131)-sink*.26)/134.))
	if profile==0:
		arm(1,torso)
	if profile!=4:
		arm(-1,torso)
	for j in 3:
		var key := "%d_%d_%s" % [int(female),profile,["skin","hair","face"][j]]
		if not heads.has(key):
			continue
		var r: Array = heads[key]
		stamp(HEAD[j],Rect2(r[0],r[1]-1900*j,r[2],r[3]),Vector2(-r[4],-r[5]),
			Vector2((lean+dx*5)*flip,neck+3),flip*(dx*release*.13+swing*.024+lean*.001),Vector2(flip,1))
