extends Node
const Room=preload("res://room.tscn")
var level
var record
var run=false

func _ready():
	if record:
		surface()
		return
	var args=OS.get_cmdline_user_args()
	if "--lab" in args:
		add_child(preload("res://render/lab.gd").new())
		return
	if not args.is_empty() and not "--kingdom" in args:
		add_child(Room.instantiate())
		return
	record=preload("res://kingdom/journal.gd").new()
	if not record.read_save(): record.data.seed=randi()
	surface()

func surface():
	level=preload("res://kingdom/world.gd").new()
	level.record=record
	add_child(level)
	run=false

func descend():
	if run or not record.data.open_prison: return
	level.checkpoint()
	level.free()
	level=Room.instantiate()
	level.set_meta("campaign",true)
	add_child(level)
	level.hero.rig.setup(record.data.hero)
	level.start_descent()
	run=true

func bank():
	if not run or not level.descent: return
	var n=record.data.items.size()
	record.discover(level.descent.owned)
	if level.fight.outcome=="won" and not record.data.quest.has("prison"):
		record.data.quest.prison=true
		record.data.coins+=3
		record.save()
	elif n!=record.data.items.size(): record.save()

func _process(_dt):
	if run: bank()

func leave():
	if not run: return
	bank()
	level.free()
	record.data.area=3
	record.data.point=Vector2(23,-19)
	record.save()
	surface()
	level.say("Ты в тюремном дворе. Найденные вещи доступны в N.")

func _input(e):
	if run and e is InputEventKey and e.pressed and not e.echo:
		if level.paused or level.fight.outcome!="":
			bank()
			if e.physical_keycode==KEY_F8:
				get_viewport().set_input_as_handled()
				call_deferred("leave")
