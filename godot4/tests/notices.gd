extends SceneTree

func _initialize():
	var output := FileAccess.open("res://out/Godot-Licenses.txt",FileAccess.WRITE)
	output.store_line(Engine.get_license_text())
	for component in Engine.get_copyright_info():
		output.store_line("\n"+component.name)
		for part in component.parts:
			output.store_line("\n".join(part.copyright))
			output.store_line(part.license)
	var notices := Engine.get_license_info()
	for key in notices:
		output.store_line("\n"+key+"\n"+notices[key])
	output.close()
	quit()
