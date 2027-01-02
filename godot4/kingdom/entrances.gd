extends RefCounted

const GOLD=Color("f8c667")
const IRON=Color("342031")

# Draw after the 3D viewport composite but before the HUD and its lock.
# The same ground projection as the sign layer avoids translucent Sprite3D sorting.
var veil=ColorRect.new()
var anchor:Vector2
var arch_height:float
var gate_z:float
var material=ShaderMaterial.new()

func attach(facade,active):
	var factor=facade.pixel_size*facade.region_rect.size.x/7. if active else 1.
	anchor=Vector2(facade.position.x*40.,facade.position.z*30.2)
	gate_z=facade.position.z
	arch_height=(46. if active else 59.)*factor
	veil.size=Vector2(3.6,4.8)*(Vector2(17,22) if active else Vector2(34,34))*factor
	veil.mouse_filter=Control.MOUSE_FILTER_IGNORE
	veil.z_index=1
	material.shader=preload("res://kingdom/threshold.gdshader")
	material.set_shader_parameter("state",2 if active else 0)
	veil.material=material
	facade.get_parent().add_child(veil)
	return material

func project(w,pan=w.pan):
	veil.scale=w.backdrop.scale
	veil.position=(w.CENTER+anchor-pan-Vector2(0,arch_height)-veil.size*.5)*veil.scale
	veil.visible=w.at().y>=gate_z and Rect2(veil.position,veil.size*veil.scale).intersects(Rect2(0,0,1280,720))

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
