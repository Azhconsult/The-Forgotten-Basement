extends SceneTree
# Bake a transparent 8-frame burst for the socket seals. Run from godot4.
func _initialize():
	var bank := Image.create(1024,128,false,Image.FORMAT_RGBA8)
	var frames := []
	for i in 8:
		var frame := Image.create(128,128,false,Image.FORMAT_RGBA8)
		var t := (i+.5)/8.
		for y in 128:
			for x in 128:
				var p := (Vector2(x,y)-Vector2(63.5,63.5))/64.
				var a := p.angle()+t*.53
				var d := p.length()
				var ring := 1.-smoothstep(.013,.056,absf(d-.77*t))
				var beam := pow(absf(cos(4.*a)),19.)*maxf(0.,1.-d)*smoothstep(.1,.26,d)
				var glint := 1.-smoothstep(.06,.38,d)
				var opacity := sin(t*PI)*minf(1.,ring*.82+beam+glint)
				frame.set_pixel(x,y,Color(1.,1.-beam*.31,1.-beam*.59,opacity))
		var file := "res://models/flash%02d.png"%i
		frame.save_png(file)
		bank.blit_rect(frame,Rect2i(0,0,128,128),Vector2i(i*128,0))
		frames.append({"source":file,"x":128*i,"y":0,"size":128,"pivot":[64,64]})
	bank.save_png("res://models/Seals.png")
	var decoy := Image.load_from_file("res://models/Decoy.png")
	decoy.resize(384,384,Image.INTERPOLATE_LANCZOS)
	decoy.save_png("res://models/Straw.png")
	var out := FileAccess.open("res://models/seals.json",FileAccess.WRITE)
	out.store_string(JSON.stringify({"file":"Seals.png","frames":frames,"duration":.32},'  '))
	out.close()
	quit()
