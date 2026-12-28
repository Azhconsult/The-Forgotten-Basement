extends Node2D
# Same 960 x 540 drawing space and modular pieces as casemates/art.ts.
var cleared := false
var textures := {}

func stamp(key, x, y, w, h, flip=false, tint=Color.WHITE):
	if not textures.has(key):
		textures[key] = load("res://assets/" + key + ".png")
	draw_texture_rect(textures[key], Rect2(x,y,-w if flip else w,h),false,tint)

func _draw():
	for row in range(2):
		draw_set_transform(Vector2(0,165),0,Vector2(1,1 if row else -1))
		stamp("floor0",0,0,594,382)
		stamp("floor0",593,0,594,382,true)
	draw_set_transform(Vector2.ZERO)
	for i in range(55):
		draw_rect(Rect2(i*1.6,i*1.5,960-i*3.2,540-i*3),Color(0.06,0.025,0.11,0.022),false,2.1)
	for mirrored in [false,true]:
		draw_set_transform(Vector2(960 if mirrored else 0,0),0,Vector2(-1 if mirrored else 1,1))
		for pos in [77,222,370]:
			stamp("side",0,pos,116,188)
		stamp("north0",-44,0,220,164)
		stamp("north0",145,0,360,164)
		for x in [-15,149,313]:
			stamp("south0",x,420,202,120)
	draw_set_transform(Vector2.ZERO)
	stamp("bossSide" if cleared else "bossClosed",-6,181,119,204)
	stamp("bottom",381,423,198,117)
	stamp("west0",0,0,220,204)
	stamp("east0",740,0,220,204)
	stamp("sw0",0,350,215,190)
	stamp("se0",745,350,215,190)
