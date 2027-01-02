extends CanvasLayer
var scene
var clock=0
var samples=[]
var label=Label.new()
var last=0
var file
var since=0
func _ready():
	layer=20
	label.position=Vector2(19,95)
	label.add_theme_font_size_override("font_size",16)
	label.add_theme_constant_override("outline_size",6)
	label.add_theme_color_override("font_outline_color",Color("15101e"))
	add_child(label)
	label.hide()
func reset():
	samples.clear()
	last=0
	since=0
func _input(event):
	if event is InputEventKey and event.pressed and not event.echo and event.physical_keycode==KEY_F12:
		if file:
			file.close()
			file=null
		else:
			var path="user://perf-%d.csv"%int(Time.get_unix_time_from_system())
			file=FileAccess.open(path,FileAccess.WRITE)
			if file:
				file.store_line("ms,scene,enemies,shots,particles,draw_calls,static_bytes,render_bytes")
				scene.show_fps=true
				print("H82_CSV ",ProjectSettings.globalize_path(path))
func _process(_dt):
	label.visible=scene.show_fps
	if not label.visible and not file:
		if last: reset()
		return
	var now=Time.get_ticks_usec()
	if last==0:
		last=now
		return
	var ms=(now-last)*.001
	last=now
	var f=scene.fight
	var calls=Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
	var mem=OS.get_static_memory_usage()
	var gpu=Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED)
	var area=scene.get("area") if scene.has_method("track") else "H6"
	if scene.has_method("scenario"): area="L"+str(scene.mode)
	if file: file.store_line("%.3f,%s,%d,%d,%d,%d,%d,%d"%[ms,area,f.foes.size(),f.shots.size(),f.sparks.size(),calls,mem,gpu])
	samples.append(ms)
	since+=ms
	if since<300: return
	since=0
	if file: file.flush()
	if samples.size()>180: samples=samples.slice(-180)
	var sorted=samples.duplicate()
	sorted.sort()
	var mean=samples.reduce(func(a,b):return a+b,0.)/samples.size()
	label.text="%.1f FPS   %.1f мс   p95 %.1f мс   p99 %.1f мс\nВраги %d   Снаряды %d   Частицы %d   Вызовы %d\nПамять Godot %.0f МиБ   Рендер %.0f МиБ   F12 %s"%[1000./maxf(.001,mean),mean,sorted[ceili(.95*sorted.size())-1],sorted[ceili(.99*sorted.size())-1],f.foes.size(),f.shots.size(),f.sparks.size(),calls,mem/1048576.,gpu/1048576.,"● CSV" if file else "запись"]
	if scene.has_method("scenario"): label.text+="\n"+scene.scenario()
