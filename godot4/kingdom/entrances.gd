extends RefCounted

const GOLD=Color("f8c667")
const IRON=Color("342031")

static func attach(facade,active):
	var plane=MeshInstance3D.new()
	var size=1. if not active else facade.pixel_size*facade.region_rect.size.x/7.
	var radius=1. if active else 1.65
	plane.mesh=QuadMesh.new()
	plane.mesh.size=Vector2(3.6,4.8)*radius*.5*size
	plane.position=Vector3(0,(1.24 if active else 2.)*size,.03)
	var material=ShaderMaterial.new()
	material.shader=preload("res://kingdom/threshold.gdshader")
	material.set_shader_parameter("state",2 if active else 0)
	plane.material_override=material
	plane.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	facade.add_child(plane)
	return material

# Two brass fasteners and a sagging chain. After release the shackle stays on the right post.
static func hardware(c,p,open,t):
	var center=p+Vector2(0,-95)
	for side in [-1,1]:
		var pin=center+Vector2(side*49,-13)
		c.draw_circle(pin,6,IRON)
		c.draw_circle(pin,4,GOLD)
		c.draw_circle(pin+Vector2(-1,-1),2,Color.WHITE)
		if open: continue
		for i in 7:
			var u=i/7.
			var link=pin+Vector2(-side*49*u,20*u*(2.-u))
			c.draw_set_transform(link,-side*.65*(1.-u),Vector2(1.,.51 if i%2 else .8))
			c.draw_arc(Vector2.ZERO,5,0,TAU,15,IRON,5.,true)
			c.draw_arc(Vector2.ZERO,5,0,TAU,15,Color("c2823a"),2.6,true)
			c.draw_arc(Vector2.ZERO,5,PI,TAU,9,GOLD,1.2,true)
	c.draw_set_transform(Vector2.ZERO)
	var lock=center+(Vector2(48,4) if open else Vector2(0,8))
	var shackle=lock+Vector2(7 if open else 0,-8)
	for i in 2:
		c.draw_arc(shackle,7,PI,TAU+.35,16,[IRON,GOLD][i],7.-i*4.,true)
	c.draw_circle(lock,13,IRON)
	c.draw_circle(lock,10,GOLD)
	c.draw_circle(lock+Vector2(0,1),8,Color("c17828"))
	c.draw_circle(lock+Vector2.UP*2,3,IRON)
	c.draw_line(lock,lock+Vector2.DOWN*6,IRON,3.)
	c.draw_arc(lock,9,3.3,4.9,10,Color(1.,1.,.82,.7+.3*sin(t*3)),2.,true)
