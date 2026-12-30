extends RefCounted

# Ordinary stones have no aura. The item sandbox supplies only a visual
# signature, frozen when thrown. Draw in HUD pixels at the projectile centre.
const PALETTE = preload("res://src/wardrobe.gd").COLOUR
const EDGE := Color("281d2a")
const FACET := Color("bba99b")
const LIT := Color("f5e1be")
const DARK := Color("615563")

static func draw(c,xy: Vector2,d: Vector2,life: float,theme: int):
	var t := 2.5-life
	var hue := Color(PALETTE[theme])
	if theme:
		trace(c,xy,d,t,theme,hue)
	var rot := Transform2D(t*13.,xy)
	var a := rot*Vector2(-6,-2)
	var b := rot*Vector2(-2,-6)
	var e := rot*Vector2(4,-5)
	var f := rot*Vector2(6,1)
	var g := rot*Vector2(2,5)
	var h := rot*Vector2(-4,4)
	var m := rot*Vector2(-1,0)
	c.draw_colored_polygon(PackedVector2Array([a,b,e,f,g,h]),DARK)
	c.draw_colored_polygon(PackedVector2Array([a,b,e,f,m,h]),FACET)
	c.draw_colored_polygon(PackedVector2Array([a,b,e,m]),hue if theme else LIT)
	c.draw_polyline(PackedVector2Array([a,b,e,f,g,h,a]),EDGE,1.75,true)
	c.draw_line(b.lerp(m,.28),b.lerp(e,.54),Color.WHITE,1.3,true)

static func trace(c,p: Vector2,d: Vector2,t: float,theme: int,col: Color):
	var side := d.orthogonal()
	var prev := p
	c.draw_circle(p,9,Color(col,.24))
	for j in range(1,6):
		var q := p-d*(4.+4.8*j)
		var pulse := sin(t*26.-j*1.7)
		var tint := Color(col,1.-.15*j)
		match theme:
			1: # brass chevrons
				if j%2:
					for k in [-1,1]:
						c.draw_line(q,q-d*3.+side*k*3.,tint,1.7,true)
			2: # embers
				c.draw_line(prev,q+side*pulse*2.,tint,7.-j,true)
				c.draw_circle(q+side*pulse*5.,1.4,tint)
			3: # ice shards
				c.draw_line(q,q+side*pulse*5.-d*3.,tint,2.,true)
			4: # lightning
				q += side*pulse*4.
				c.draw_line(prev,q,tint,2.,true)
			5: # ash
				c.draw_circle(q+side*pulse*3.,3.-.31*j,Color(tint,tint.a*.65))
			6: # sunbeam
				c.draw_line(prev,q,tint,2.,true)
				c.draw_line(q-side*2.,q+side*2.,tint,1.,true)
			7: # leaves
				c.draw_line(q,q-d*3.+side*(4. if j%2 else -4.),tint,2.7,true)
			8: # twin spirals
				for k in [-1,1]:
					c.draw_circle(q+side*k*pulse*4.,1.6,tint)
			9: # claw marks
				for k in [-1,0,1]:
					c.draw_line(prev+side*k*3.,q+side*k*3.,tint,1.2,true)
		prev = q
