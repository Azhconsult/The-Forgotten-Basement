extends Node2D
var cleared := false
var textures := {}

func stamp(key, x, y, w, h, flip=false):
	if not textures.has(key):
		textures[key] = load("res://assets/" + key + ".png")
	draw_texture_rect(textures[key], Rect2(x,y,-w if flip else w,h),false)

func _draw():
	for row in range(2):
		draw_set_transform(Vector2(0,165),0,Vector2(1,1 if row else -1))
		stamp("floor0",0,0,594,382)
		stamp("floor0",593,0,594,382,true)
	draw_set_transform(Vector2.ZERO)
	for i in range(40):
		draw_rect(Rect2(i*1.6,i*1.5,960-i*3.2,540-i*3),Color(0.06,0.025,0.11,0.022),false,2.1)
	for mirrored in [false,true]:
		draw_set_transform(Vector2(960 if mirrored else 0,0),0,Vector2(-1 if mirrored else 1,1))
		# Continue the straight courses of the corner instead of the angled ring tile.
		var blocks := preload("res://assets/west0.png")
		draw_rect(Rect2(0,70,53,414),Color("26171c"))
		for i in 12:
			draw_rect(Rect2(50+i*2,126,2,308),Color(0.08,0.03,0.09,0.34-i*.028))
		for i in 4:
			draw_texture_rect_region(blocks,Rect2(0,105+i*85,53,86),Rect2(0,116,91,149))
		stamp("moss",9,341,59,30)
		stamp("north0",-44,0,220,164)
		stamp("north0",123,0,337,164)
		for x in [-15,149,313]:
			stamp("south0",x,420,202,120)
	draw_set_transform(Vector2.ZERO)
	stamp("bottom",381,423,198,117)
	stamp("west0",0,0,220,204)
	stamp("east0",740,0,220,204)
	stamp("sw0",0,350,215,190)
	stamp("se0",745,350,215,190)
	stamp("cuffs",9,232,53,56)
	stamp("ring",901,236,48,53)
	stamp("caps",40,327,62,54)
	stamp("topShut",358,0,244,148)
	if cleared:
		# Retain the same headstone and banners as the portcullis rises.
		var opening := PackedVector2Array([Vector2(443,105),Vector2(443,67),Vector2(454,56),Vector2(470,49),Vector2(490,49),Vector2(506,56),Vector2(517,67),Vector2(517,105)])
		draw_colored_polygon(opening,Color("150d15"))
		var stairs := preload("res://assets/stairs.png")
		var crop := Rect2(Vector2(.25,.283)*stairs.get_size(),Vector2(.5,.53)*stairs.get_size())
		draw_texture_rect_region(stairs,Rect2(444,65,72,48),crop)
		draw_line(Vector2(443,113),Vector2(517,113),Color("e59452"),1.4)
