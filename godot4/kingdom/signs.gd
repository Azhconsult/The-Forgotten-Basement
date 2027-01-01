extends RefCounted
# Small animated details anchored to the ground plane. Decorative effects have no hitboxes.
const S=Vector2(40,30.2)
const AMBER=Color("f8c667")
const MINT=Color("a5ffce")

static func draw(w,c):
	var t=w.elapsed
	var q=w.record.data.quest
	for m in w.fight.foes:
		var p=w.screen(m.position)
		if not Rect2(-40,-20,1040,620).has_point(p): continue
		if w.area==10 or (w.area==4 and m.species==23 and m.home.x>40):
			p.y-=134 if m.species==26 else 62
			var light=Color("ff5249") if m.species==26 else AMBER
			c.draw_arc(p,7+2*sin(t*4),0,TAU,16,light,2.,true)
			c.draw_circle(p,3,light)
			if m.species==26: c.label_at("Жнец-Страж",p.x,p.y-13,14,light)
		elif m.key in ["7/22/-14","6/24/8"]:
			c.label_at("◆",p.x,p.y-72+3*sin(t*3),17,AMBER)
		elif w.area==4 and m.home.x>24 and m.species in [7,12,15,16]:
			for i in 3:
				c.draw_circle(p+Vector2(17*sin(2*t+i*2),-25+13*cos(3*t+i*2)),3,Color("d999ff"))
		elif m.species in [21,22,23,24] and sin(t*6+m.serial)>0:
			for i in 3:
				var v=fposmod(t*2+i*.33,1.)
				c.draw_line(p+Vector2(v*12,-21-v*18),p+Vector2(v*15,-24-v*18),AMBER,1.8,true)
	for o in w.district.things:
		if o.sprite and not o.sprite.visible: continue
		var p=c.scene.CENTER+o.p*S-w.pan
		if not Rect2(-200,-20,1360,820).has_point(p): continue
		if o.has("actor") or o.key in ["trail","drill"]:
			var symbol=w.record.Errands.mark(o,w.record.data)
			if symbol!="" and o.p.distance_to(w.at())>2.25:
				var pos=p-Vector2(0,83+sin(t*3+o.p.x)*2)
				c.draw_circle(pos,11,Color("2b1d2b"))
				c.label_at(symbol,pos.x,pos.y+6,17,MINT if symbol=="?" else AMBER)
		if o.key in w.record.Errands.FIND or o.key=="coil":
			if not q.has(o.key) and not (o.key=="coil" and w.record.data.parts&1):
				var center=p+Vector2(0,-54+4*sin(3*t+p.x*.03))
				c.draw_circle(center,7,Color("211324"))
				c.draw_line(center-Vector2(0,5),center+Vector2(0,5),AMBER,2.)
				c.draw_line(center-Vector2(4,0),center+Vector2(4,0),AMBER,2.)
		match o.key:
			"sprout","bloom","thorn":
				var stage=["sprout","bloom","thorn"].find(o.key)
				for i in range(-stage,stage+1):
					var tip=p+Vector2(i*12+sin(t+i)*2,-42-6*stage+absi(i)*4)
					var tint=[AMBER,MINT,Color("edaaff")][stage]
					c.draw_line(p+Vector2(0,-17),tip,tint,2.4,true)
					for j in 4:
						c.draw_line(tip+Vector2(0,4*j),tip+Vector2((5+stage*2)*(1 if j%2 else -1),4*j-6),tint,2.7,true)
			"garden":
				if not q.has("latch"):
					for side in [-1,1]:
						for k in 13:
							var link=p+Vector2((k-6)*9,side*(k-6)*4-63)
							c.draw_arc(link,5,0,TAU,12,Color("36212f"),4,true)
							c.draw_arc(link,5,0,TAU,12,AMBER,1.4,true)
				else:
					for k in 10: c.draw_circle(p+Vector2(sin(k*12.)*23,-25-fposmod(t*19+k*6,63)),2,MINT)
			"forge","smith","bench","miner":
				for i in 5:
					var v=fposmod(t*1.35+i*.09,1.)
					if v<.48: c.draw_circle(p+Vector2(13+sin(i*13.)*v*46,-10-sin(v*6)*18),2-v,AMBER)
			"tracks","paw":
				for i in 5:
					var foot=p+Vector2((i-2)*14,i*6+(i%2)*6)
					c.draw_circle(foot,4,Color("57382a"))
					for j in 3: c.draw_circle(foot+Vector2(j*4-4,-6),1.6,Color("57382a"))
			"silk":
				for i in 6:
					var v=Vector2.RIGHT.rotated(i*TAU/6.)
					c.draw_line(p-Vector2(0,31),p-Vector2(0,31)+v*32,Color("f1e9ffbb"),1.4,true)
					c.draw_arc(p-Vector2(0,31),i*4+5,0,TAU,6,Color("f1e9ffbb"),1.2,true)
