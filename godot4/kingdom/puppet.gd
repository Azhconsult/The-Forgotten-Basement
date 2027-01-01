extends "res://src/paper.gd"
const Frames=preload("res://kingdom/frames.gd")
static var dot:ImageTexture
static var cache={}
static func sheet(key):
	if not cache.has(key):
		cache[key]=load("res://kingdom/art/"+key+".png")
	return cache[key]
static func region(key,index):
	var a=Frames.CELLS[key][index]
	return Rect2(a[0],a[1],a[2],a[3])

func pic(key,index,where,width,angle=0.,flip=1.,pivot=Vector2(.5,.5),stretch=1.):
	var box=region(key,index)
	stamp(sheet(key),box,box.size*pivot,where,angle,Vector2(flip,stretch)*width/box.size.x)

func line(a:Vector2,b:Vector2,w,col):
	if not dot:
		var img=Image.create(4,4,false,Image.FORMAT_RGBA8)
		img.fill(Color.WHITE)
		dot=ImageTexture.create_from_image(img)
	var old=ink
	ink=Color(col)
	stamp(dot,Rect2(0,0,4,4),Vector2(2,2),(a+b)*.5,(b-a).angle(),Vector2(a.distance_to(b)+2,w)/4)
	ink=old

func link(a,b,tint="df983e"):
	line(a,b,7,"341f23")
	line(a,b,3,tint)

const LEGACY=preload("res://assets/atlas.png")
const CLIPS=preload("res://kingdom/clips.gd").CELLS
func pose(m):
	var id=m.species
	var dir=-1. if m.facing.x<0 else 1.
	var wind=m.phase() if m.state=="wind" else 0.
	var swing=sin(PI*m.phase()) if m.state=="attack" else 0.
	var stride=minf(1.,m.velocity.length()*.5)
	var lift=abs(sin(m.step))*4*stride
	if id in [3,7,25]: lift=23+4*sin(m.age*6)-14*swing
	if id in [5,11]: lift+=38*swing
	if id in [15,16,18]: lift=2*sin(m.age*4)
	var size=m.spec[13]
	var p=Vector2(0,-size*.42-lift+wind*5)
	if wind>0: ink=Color(1.25+wind,.94,.8)
	if id==21:
		pic("brass",0,Vector2(0,-24),size,m.roll)
		return
	if id==22:
		for side in [-1,1]:
			for i in 3:
				var beat=m.step+(i+(side+1)/2)*PI
				var hip=Vector2(11*side,-20+i*6)
				var knee=Vector2((27+4*sin(beat)*stride)*side,-27+i*8)
				var foot=Vector2((37-abs(i-1)*5)*side,9*(i-1)+sin(beat)*stride*7-maxf(0,cos(beat))*stride*8)
				link(hip,knee)
				link(knee,foot,"a57746")
		pic("brass",1,Vector2(0,-30-lift*.45),size)
		for side in [-1,1]:
			var d=m.blade_dir(side)
			var v=Vector2(d.x,d.z*.755)
			var root=Vector2(side*13,-17)
			var elbow=v*40+Vector2(side*8,-16)
			link(root,elbow)
			var tip=v*94+Vector2(0,-12)
			var offset=tip-elbow
			pic("brass",2,elbow,offset.length()*.92,offset.angle()-(.8 if side>0 else PI-.8),side,Vector2(.14,.14))
		return
	if CLIPS.has(id):
		var idx={"wind":3,"attack":4,"recover":5,"alert":7}.get(m.state,0)
		if idx==0 and stride>.1: idx=[0,1,2,1][int(m.step*1.35)%4]
		var cell=CLIPS[id][idx]
		var rect=Rect2(cell[0],cell[1],cell[2],cell[3])
		var scale_px=size/float(CLIPS[id][0][2])
		var offset=Vector2(0,-lift*.38)
		stamp(LEGACY,rect,rect.size*Vector2(.5,.91),offset,.08*sin(m.step)*stride,Vector2(-dir,1)*scale_px)
		return
	if id==16:
		for i in 5:
			var a=Vector2((i-2)*9,0)
			link(p,a+Vector2(sin(m.step+i)*6,cos(m.step+i)*5),"799635")
	if id==18: ink*=Color(.7,1.,1.5)
	if id==24:
		for i in 4:
			var tip=Vector2(dir*(25+i*5),-15)
			var v=Vector2(0,cos(m.age*23+i)*(11-i*2))
			link(tip-v,tip+v,"edcc87")
	var tilt=dir*(.06*sin(m.step)*stride-.23*wind+.34*swing)
	if id==0: tilt=m.hurt*1.8
	pic(m.spec[11],m.spec[12],p,size,tilt,dir,Vector2(.5,.54),1.-.15*wind+.05*swing)
	if id in [9,13,17,23,26] and swing>.01:
		var n=Vector2(m.lock.x,m.lock.z*.755)
		var prev=Vector2.ZERO
		for j in 10:
			var q=n.rotated((m.phase()-.5)*2.-j*.09)*m.attack_range*40.+Vector2(0,-12)
			if j: line(prev,q,7.-j*.55,"fff2aa")
			prev=q
