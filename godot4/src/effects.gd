extends RefCounted
# Projected local metres. The room and the gallery share the same effect clocks.
const DUMMY = preload("res://assets/Straw.png")
const SEALS = preload("res://assets/Seals.png")
const Traits = preload("res://src/ancestry.gd")
const O := Vector2.ZERO
const U := Vector2.UP
const R := Vector2.RIGHT
const WHITE := Color("fffada")

static func stroke(c,a,b,hue,w):
	c.draw_line(a,b,Color(hue,hue.a*.21),w*2.7,true)
	c.draw_line(a,b,hue,w,true)

static func orbit(c,p,r,flat,angle,len,hue,w):
	var prev: Vector2 = p+Vector2(cos(angle),flat*sin(angle))*r
	for j in range(1,25):
		var a: float = angle+len*j/24.
		var q: Vector2 = p+Vector2(cos(a),flat*sin(a))*r
		stroke(c,prev,q,hue,w*(.13+.87*sin(j*PI/25)))
		prev = q

static func motes(c,p,t,hue,n,r):
	for j in n:
		var a: float = j*2.39996
		var b: Vector2 = p+R.rotated(a)*r*(.5+.5*absf(sin(a*7)))*t
		stroke(c,b,b+R.rotated(a)*.14,hue,.033)

static func draw(c,rig,target,alive):
	if not rig.kind in rig.HEROES:
		return
	var w = rig.wardrobe
	var body: Vector2 = U*(.89 if rig.race=="Goblin" else 1.06)
	if w.form and w.time<1.12:
		change(c,w,body)
	var race: String = rig.race
	var t: float = rig.action-Traits.WIND.get(race,0.)
	var col := Color(Traits.TRAITS[race][4])
	if race=="Aether":
		for j in 3:
			var a: float = rig.clock*2.3+j*TAU/3.
			var xy := Vector2(.64*cos(a),.19*sin(a)-.39)
			orbit(c,U*.39,.64,.31,a-.82,.81,Color(col,.64),.034)
			stroke(c,xy-U*.074,xy+U*.074,col,.057)
		return
	if t<0.:
		if race=="Goblin":
			var u := clampf(1.+t/.28,0.,1.)
			var bomb := body+Vector2(.6*u,.4-.91*sin(PI*u))
			c.draw_circle(bomb,.128,Color("422b39"))
			stroke(c,bomb-R*.092,bomb+R*.092,col,.093)
			c.draw_circle(bomb+U*.14,.041,WHITE)
		return
	if t>4.5:
		return
	match race:
		"Rogue":
			if not alive and t<3.99:
				return
			var h := (1.-smoothstep(4.,4.25,t))*(.48+.52*smoothstep(0.,.16,t)+.12*sin(PI*clampf(t/.24,0.,1.)))
			if h<=0.:
				return
			c.draw_texture_rect(DUMMY,Rect2(target-Vector2(.69,1.55)*h,Vector2(1.38,1.55)*h),false)
			if t<.34 or t>=4.:
				motes(c,target,fposmod(t,1.)*2.,Color(col,.74),11,1.24)
		"Undead":
			if t>2.32:
				return
			var decay := smoothstep(2.,2.32,t)
			var strength := 1.-decay
			var aura := Color("bb67ff").lerp(WHITE,rig.flinch*5.)
			orbit(c,body,.922,1.,t*3.,TAU,Color(aura,.57*strength),.069)
			for k in [-1,1]:
				for j in 4:
					var v := smoothstep(.01*j,.17+.017*j,t)
					var left := Vector2(k*(.88-.062*j+.35*decay),-.51-j*.24+decay*.53)
					var end := left+Vector2(-k*.33,-.286)*v
					stroke(c,left,left+U*.21*v,Color(aura,strength),.082)
					stroke(c,left+U*.21*v,end,Color(WHITE,strength),.05)
					c.draw_circle(end,.046,Color(WHITE,strength))
		"Elf":
			if t<.45:
				for j in 14:
					var a := j*TAU/14.
					var p := body+R.rotated(a)*(.34+t*3.1)
					orbit(c,p,.21,1.,a-1.6,3.2,Color(col,1.-t/.45),.074)
		"Orc":
			if t<3.2:
				for j in 6:
					var a := j*PI/3.+t*5.
					var p := Vector2(.74*cos(a),-.4+.21*sin(a))
					stroke(c,p,p+Vector2(.15*cos(a),-.68-.28*sin(a*7.)),Color(col,.49*(1.-smoothstep(3.,3.2,t))),.081)
				orbit(c,U*.4,.87,.32,t*8.,4.5,Color("ff5217"),.061)
		"Goblin":
			if t<.78:
				for j in 15:
					var p := R.rotated(j*2.4)*(.16+1.62*t)+U*(.4+t)
					var r := .15+.34*sin(PI*t/.78)
					c.draw_circle(p,r,Color("88976e",.64*(1.-t/.78)))
					c.draw_circle(p+U*.09,r*.79,Color("f9ebce",.72*(1.-t/.78)))
		"Tauren":
			if t<.48:
				var p: Vector2 = target if c is Node2D and c.scene.preview==null else O
				orbit(c,p,Traits.SHOCK/rig.size_ratio*(.13+.87*sqrt(t/.48)),.755,0.,TAU,Color(col,1.-t/.48),.116)
				for j in 11:
					var d := R.rotated(TAU*j/11.)
					var q: Vector2 = p+d*Vector2(1,.55)
					stroke(c,q,q+d*.47+U*sin(PI*t/.48)*.38,Color(col,1.-t/.48),.072)
		"Troll":
			if t<2.58 and (t<.58 or t>=2.):
				var u := fposmod(t,2.)/.58
				orbit(c,U*(.28+u),.96,.29,t*8.,5.6,Color(col,1.-u),.081)
				for j in 5:
					var pos := Vector2((-1 if j%2 else 1)*(.73+.12*sin(j*7.)),-.36-j*.22-u)
					for d in [R,U]:
						stroke(c,pos-d*.088,pos+d*.088,Color("caff5a",1.-u),.056)
		"Demon":
			if t<4.4:
				for j in 2:
					orbit(c,U*.17,.6+j*.27,.26,PI*j+t*4.,2.6,Color(col,.72),.04)
				if t<.31 or t>4.:
					motes(c,O,fposmod(t,1.)*3.,Color(WHITE,.7),10,1.36)
		"Stag":
			if t<3.:
				for j in 10:
					var u := fposmod(t*1.86+.1*j,1.)
					var p := Vector2(-sin(rig.rotation.y),-.65*cos(rig.rotation.y))*u*1.72+Vector2(.54*sin(j*9.),-.16-.43*sin(PI*u))
					stroke(c,p,p+R.rotated(j+t*8.)*.145,Color(col,1.-u),.082)
		"Shark":
			if t<Traits.BITE:
				var a: float = PI/2.-rig.bearing-TAU*t/Traits.BITE
				# In combat the leading edge sweeps the actual hit radius.
				var combat: bool = c is Node2D and c.scene.preview==null
				var radius: float = Traits.BITE_RADIUS/rig.size_ratio if combat else 1.44
				var center := O if combat else U*.52
				var flat := .755 if combat else .68
				var arc := minf(1.76,TAU*t/Traits.BITE)
				orbit(c,center,radius,flat,a,arc,col,.092)
				for j in 5:
					var d := R.rotated(a+arc*.14*j)*Vector2(1.,flat)
					stroke(c,center+d*radius,center+d*(radius-.19),WHITE,.046)

static func change(c,w,body: Vector2):
	var t: float = w.time/1.12
	var energy := sin(PI*t)
	if w.time>=.55 and w.time<.87:
		var frame := mini(7,int((w.time-.55)*25.))
		c.draw_texture_rect_region(SEALS,Rect2(body-Vector2.ONE*1.35,Vector2.ONE*2.7),Rect2(128*frame,0,128,128))
	var hue := Color(Color(w.COLOUR[w.form]),energy)
	var gold := Color(WHITE,energy*.84)
	var r := 1.25-.36*energy
	if t>.51:
		motes(c,body,(t-.51)*2.,gold,17,1.91)
	for k in [-1,1]:
		var d := Vector2(k,0)
		match w.form:
			1:
				orbit(c,body,r,.43,PI*k*.5+7*t,2.61,hue,.088)
				for j in 3:
					var p := d*(r+.09*j)+U*(.21+j*.43+t*.41)
					stroke(c,p,p+U*.24-d*.138,gold,.117)
			2:
				for j in 5:
					var p := d*(.5+j*.134)
					var tip := p+U*energy*(1.+.88*absf(sin(j*2.38+5*t)))
					stroke(c,p,tip+d*.12,hue,.11)
					stroke(c,tip+d*.12,tip+U*.38,gold,.044)
			3:
				for j in 5:
					var p := d*(.71+.16*j)+U*(.27*j)
					var top := p+U*(.36+.49*energy)
					stroke(c,p,top+d*.113,hue,.123)
					stroke(c,top+d*.113,top+U*.175,gold,.044)
			4:
				var p := d*.42+U*.36
				for j in range(1,10):
					var q := d*(.67+.12*j+.16*sin(j*2.4+floor(t*19.)))+U*(.4+j*.184)
					stroke(c,p,q,hue,.08)
					c.draw_line(p,q,gold,.028,true)
					p = q
			5:
				for j in 9:
					var p := d*(.77+.3*sin(t*9.-j*.56))+U*(.18*j+.26)
					c.draw_circle(p,.19+.071*cos(j),Color("8b7364",.41*energy))
					c.draw_circle(p+U*.094,.038,gold)
			6:
				orbit(c,body,1.21,1.,k*PI*.5+t,PI,hue,.045)
				for j in 8:
					var ray := R.rotated(k*PI*.5+j*PI/8.)
					stroke(c,body+ray*.97,body+ray*(1.15+.56*energy),gold,.052)
			7:
				var p := d*.24
				for j in range(1,9):
					var q := d*(.84+.19*sin(j*1.63+t*5.))+U*j*.255
					stroke(c,p,q,Color("a96e38",energy),.078)
					stroke(c,q,q+d*.213+U*.16,hue,.104)
					p = q
			8:
				orbit(c,body,r*1.19,1.14,k*PI*.5+6*t,PI,hue,.114)
				for j in 6:
					var p := body+R.rotated(j*.48+k*PI*.5+4*t)*1.21
					stroke(c,p,p+U*.135,gold,.074)
			9:
				var wolf := [Vector2(0,-1.7),d*.29+U*1.94,d*.667+U*2.05,d*.51+U*2.29,d*.74+U*2.66,d*.68+U*3.04,d*.307+U*2.75,U*2.81]
				for j in range(1,wolf.size()):
					stroke(c,wolf[j-1],wolf[j],hue,.066)
				stroke(c,d*.247+U*2.38,d*.435+U*2.49,gold,.069)
