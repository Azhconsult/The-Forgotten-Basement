extends RefCounted

const J=preload("res://kingdom/journal.gd")
const R=J.Recipes
var w
var keys
var errors=0
var checks=0

func check(ok,label):
	checks+=1
	if not ok:
		errors+=1
		print("FAIL H8.1 ",label)

func migrate():
	for completed in [false,true]:
		var j=J.new()
		j.path="user://h81-migration-%d.test"%int(completed)
		var old=j.data.duplicate(true)
		for k in ["learned","tools","pick_progress"]: old.erase(k)
		old.version=2
		old.open_prison=completed
		old.bombs=3
		old.engineering=7
		old.coins=2
		old.bag=[7,4,0]
		old.quest={"latch":true,"drill_done":completed}
		var file=FileAccess.open(j.path,FileAccess.WRITE)
		file.store_var(old)
		file.close()
		var original=FileAccess.get_file_as_bytes(j.path)
		check(j.read_save() and j.data.version==3,"migrate H8")
		check(FileAccess.get_file_as_bytes(j.path+".v2")==original,"backup v2")
		for k in old:
			if k!="version": check(old[k]==j.data[k],"preserve "+k)
		check(R.known(j.data,"wrench")==completed and not R.known(j.data,"pair"),"retroactive unlock")
		check(j.save() and j.read_save() and j.data.learned.size()==int(completed),"idempotent load")

func use(site):
	for o in w.district.things:
		if o.key==site:
			w.hero.position=w.district.place(o.p)
			w.last_ground=o.p
			check(w.nearest()==o,"focus "+site)
			keys.press(w,KEY_F)
			return
	check(false,"no site "+site)

func transaction(site,id,allowed=true):
	var before=w.record.data.duplicate(true)
	use(site)
	check(w.pages=="trade" and id in w.offers,"menu "+id)
	for i in w.offers.size():
		if w.offers[w.selected]==id: break
		keys.press(w,KEY_DOWN)
	keys.press(w,KEY_ENTER)
	check((w.pages=="")==allowed,"confirmation "+id)
	if not allowed:
		keys.press(w,KEY_ESCAPE)
		check(w.record.data==before,"no charge "+id)

func run(world,input):
	w=world
	keys=input
	migrate()
	var j=w.record
	j.data=J.new().data
	var d=j.data
	w.visit(3,Vector2.ZERO)
	check(not w.district.threshold and not w.district.doors.has(11),"unmarked wall")
	w.visit(11,Vector2.ZERO)
	check(w.area==3,"no legacy access")
	w.visit(4,Vector2.ZERO)
	use("garden")
	check(w.district.threshold.get_shader_parameter("state")==0,"locked")
	j.interact("gardener",3)
	use("garden")
	use("garden")
	check(w.area==4 and w.district.threshold.get_shader_parameter("state")==1,"dormant")
	d.open_prison=true
	for area in [3,11]:
		w.visit(area,Vector2.ZERO)
		check(w.district.threshold.get_shader_parameter("state")==2,"legacy only")
	d.open_prison=false
	for area in [3]+range(20,27):
		w.visit(area,Vector2.ZERO)
		for i in 120:
			w.district.animate(.08,w.at())
			for actor in w.district.residents:
				if not w.district.clear(actor.p,.25):
					check(false,"motion "+actor.label+" "+str(actor.p))
					break
		check(not w.combat_allowed() and w.fight.foes.is_empty(),"safe interior")
		for actor in w.district.residents:
			check(w.district.clear(actor.p,.25),"resident "+actor.label)
		for o in w.district.things:
			w.hero.position=w.district.place(o.p)
			check(w.nearest()==o and w.district.clear(o.p,.25),"focus "+o.label)
	w.visit(20,Vector2.ZERO)
	w.hero.position=w.district.place(Vector2(-6,.04))
	check(not w.nearest() or w.nearest().key!="bench","no action through bench")
	check(R.BOOK.size()==6 and R.known(d,"pick"),"base knowledge")
	keys.press(w,KEY_R)
	keys.press(w,KEY_UP)
	keys.press(w,KEY_ENTER)
	check(w.pages=="recipes" and w.selected==5 and not d.tools,"read only")
	keys.press(w,KEY_ESCAPE)
	d.bars=2
	d.bag=[0,5,4]
	transaction("bench","wrench",false)
	transaction("bench","pair",false)
	transaction("smith","pick")
	transaction("smith","pick",false)
	check(d.tools==["pick"] and d.bars==1 and d.bag[1]==4 and not d.wear and not d.parts,"passive tool")
	w.visit(21,Vector2.ZERO)
	use("sell")
	keys.press(w,KEY_ESCAPE)
	check(not d.coins and d.bag[1]==4,"cancel")
	transaction("sell","sell")
	transaction("buy","blueprint",false)
	w.visit(22,Vector2.ZERO)
	transaction("herbs","herbs")
	check(d.bag==[0,3,2] and d.coins==2,"sales")
	w.visit(21,Vector2.ZERO)
	transaction("bombshop","sell")
	transaction("buy","blueprint")
	keys.press(w,KEY_ENTER)
	check(d.learned==["pair"] and not d.coins and d.bag[1]==2,"one purchase")
	d.coins=5
	transaction("sell","blueprint",false)
	transaction("buy","buy")
	transaction("bombshop","bombshop")
	check(d.coins==2 and d.bag[0]==1 and d.bombs==1,"old prices")
	w.visit(20,Vector2.ZERO)
	transaction("bench","pair")
	check(d.bag==[1,0,1] and d.bombs==3,"full cost")
	d.quest.drill_bit=true
	j.interact("drill",6)
	check(not R.known(d,"wrench"),"note cannot teach")
	use("ratmir")
	use("ratmir")
	check(d.learned==["pair","wrench"] and d.coins==3,"quest once")
	d.bag[1]=2
	transaction("bench","wrench")
	transaction("bench","wrench",false)
	transaction("bench","pair")
	transaction("bench","pair",false)
	check(d.bag==[1,0,0] and d.bombs==5 and not d.bars and d.tools.size()==2,"discount")
	w.visit(6,Vector2.ZERO)
	for o in w.district.things:
		if o.key=="gather" and o.slot==0:
			w.hero.position=w.district.place(o.p)
			w.last_ground=o.p
			keys.press(w,KEY_F)
			if d.pick_progress==0:
				w.hero.position.x+=.2
				w.gather(.4)
				check(not d.pick_progress and d.bag[0]==1,"interruption")
				w.hero.position=w.district.place(o.p)
				keys.press(w,KEY_F)
			w.gather(1.)
			var copy=J.new()
			copy.path=j.path
			check(copy.read_save() and copy.data.pick_progress==d.pick_progress and copy.data.tools==d.tools and copy.data.learned==d.learned,"persistent tools")
			if d.bag[0]>=5: break
	check(d.bag[0]==5 and d.pick_progress==0,"third vein")
	w.visit(21,Vector2.ZERO)
	j.blocked=true
	use("buy")
	keys.press(w,KEY_ENTER)
	check(j.data.coins==3 and j.data.bag[0]==5,"rollback")
	j.blocked=false
	print("H81_TESTS ",errors," checks=",checks)
	return errors
