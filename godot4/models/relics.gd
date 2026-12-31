extends SceneTree
# Repack the full-resolution transparent sprites with mipmap gutters.
const IDS = ["IT-031","IT-032","IT-011","IT-012","IT-109","IT-085","IT-098","IT-033","IT-022","IT-023","IT-024","IT-026"]
func _initialize():
	var raw := Image.load_from_file("res://models/Relics-master.png")
	assert(raw.get_size()==Vector2i(1448,1086))
	raw.convert(Image.FORMAT_RGBA8)
	var atlas := Image.create(1024,768,false,Image.FORMAT_RGBA8)
	var cells := []
	for i in 12:
		var cell := Vector2i(i%4,i/4)
		var rect := Rect2i(cell*362,Vector2i(362,362))
		var cut := raw.get_region(rect)
		var box := cut.get_used_rect()
		print(i," ",box)
		cut = cut.get_region(box)
		var dims := Vector2i(Vector2(box.size)*232./box.size[box.size.max_axis_index()])
		cut.resize(dims.x,dims.y,Image.INTERPOLATE_LANCZOS)
		atlas.blit_rect(cut,Rect2i(Vector2i.ZERO,dims),cell*256+Vector2i(128,128)-dims/2)
		cells.append({"id":IDS[i],"source":[rect.position.x,rect.position.y,362,362],"cell":[cell.x*256,cell.y*256,256,256],"pivot":[128,128]})
	atlas.save_png("res://models/Relics.png")
	var file := FileAccess.open("res://models/relics.json",FileAccess.WRITE)
	file.store_string(JSON.stringify({"source":"Relics-master.png","atlas":"Relics.png","cells":cells},"  ")+"\n")
	file.close()
	quit()
