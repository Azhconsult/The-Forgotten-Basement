extends SceneTree
# Non-uniform source rectangles, padded for trilinear filtering.
const X := [[21,304,565,855,1116,1402],[53,289,552,863,1102,1402],[2,285,545,848,1113,1402],[13,281,554,835,1116,1402]]
const Y := [[0,326],[326,564],[564,837],[837,1122]]
func _initialize():
	var raw := Image.load_from_file("res://models/Elements-master.png")
	assert(raw.get_size()==Vector2i(1402,1122))
	raw.convert(Image.FORMAT_RGBA8)
	var atlas := Image.create(1280,1024,false,Image.FORMAT_RGBA8)
	var cells := []
	for row in 4:
		for col in 5:
			var rect := Rect2i(X[row][col],Y[row][0],X[row][col+1]-X[row][col],Y[row][1]-Y[row][0])
			var cut := raw.get_region(rect)
			var box := cut.get_used_rect()
			cut = cut.get_region(box)
			var dims := Vector2i(Vector2(box.size)*232./box.size[box.size.max_axis_index()])
			cut.resize(dims.x,dims.y,Image.INTERPOLATE_LANCZOS)
			var origin := Vector2i(col,row)*256+Vector2i(128,128)-dims/2
			atlas.blit_rect(cut,Rect2i(Vector2i.ZERO,dims),origin)
			cells.append({"type":["item","mark","aura","burst"][row],"id":["IT-002","IT-001","LAB-POWDER","IT-035","IT-062"][col],"source":[rect.position.x,rect.position.y,rect.size.x,rect.size.y],"cell":[col*256,row*256,256,256],"pivot":[128,128]})
	atlas.save_png("res://models/Elements.png")
	var file := FileAccess.open("res://models/elements.json",FileAccess.WRITE)
	file.store_string(JSON.stringify({"source":"Elements-master.png","atlas":"Elements.png","cells":cells},"  ")+"\n")
	file.close()
	quit()
