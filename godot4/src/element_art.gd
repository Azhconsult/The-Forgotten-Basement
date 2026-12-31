extends RefCounted
const M = preload("res://src/infusion.gd")
const BANK = preload("res://assets/Elements.png")
const INK := Color("170f20e8")
const LIGHT := Color("fff2d2")
const GOLD := Color("f6c675")
const BLUE := Color("8cddf4")
const SHORT_NAMES := [["Посох","тлеющего янтаря"],["Лук","ледяной лозы"],["Пороховая","бомба"],["Клык","болотной гидры"],["Печать","сумеречной тени"]]
const DETAILS := [["0,10 урона/с","3 секунды"],["−20% скорости","2 секунды"],["0,30 по области","радиус 2,6 м"],["0,08 сразу","0,03/с ещё 4 с"],["+8% от камней","4 секунды"]]

static func sprite(c,col: int,row: int,p: Vector2,w: float,alpha := 1.):
	if alpha<=0. or w<=0.:
		return
	c.draw_texture_rect_region(BANK,Rect2(p-Vector2.ONE*w*.5,Vector2.ONE*w),Rect2(col*256,row*256,256,256),Color(Color.WHITE,alpha))

static func bits(mask: int) -> Array:
	var cols := []
	for i in 5:
		if mask & (1<<i):
			cols.append(i)
	return cols

static func available(mask: int) -> Array:
	var result := []
	for j in M.PAIRS.size():
		if (mask & M.PAIRS[j])==M.PAIRS[j]:
			result.append(j)
	return result

static func book(c,game):
	var mix = game.fight.mix
	c.draw_rect(Rect2(0,0,960,540),Color("0c0716d9"))
	c.panel(45,18,870,504)
	c.label_at("МАСТЕРСКАЯ КАМНЕЙ",480,55,23,GOLD)
	c.label_at("1–5   Выбор стихий      ·      0   Снять стихии      ·      Tab   Предметы и руны      ·      Бой остановлен",480,80,14,LIGHT)
	for i in 5:
		var x := 152+i*164
		var on := bool(mix.selected & (1<<i))
		var hue: Color = M.TINT[i]
		c.draw_rect(Rect2(x-76,97,152,201),Color(hue,.13) if on else Color("372832"))
		c.draw_rect(Rect2(x-76,97,152,201),hue if on else Color("725448"),false,2.)
		c.label_at(str(i+1),x-57,120,16,hue)
		if on:
			sprite(c,i,1,Vector2(x+54,119),26.)
		sprite(c,i,0,Vector2(x,150),99.)
		for j in 2:
			c.label_at(SHORT_NAMES[i][j],x,213+j*17,13,hue if on else LIGHT)
			c.label_at(DETAILS[i][j],x,259+j*17,13,LIGHT)
	var list := available(mix.selected)
	var caption := "Выбранные пары"
	if list.is_empty():
		list = range(M.PAIRS.size())
		caption = "Все пары"
	var pos := posmod(game.recipe,list.size())
	var k: int = list[pos]
	var pair := bits(M.PAIRS[k])
	c.label_at("←   %s    %d / %d   →"%[caption,pos+1,list.size()],480,322,14,BLUE)
	sprite(c,pair[0],1,Vector2(148,365),46.)
	c.label_at("+",183,372,18,LIGHT)
	sprite(c,pair[1],1,Vector2(218,365),46.)
	c.label_at(M.TITLE[k],524,354,20,GOLD)
	c.label_at(M.RESULT[k],524,377,14,LIGHT)
	var rule := "Срабатывают вместе без расхода меток"
	if k<M.LOCK.size():
		rule = "Не чаще раза в %d с"%int(M.LOCK[k])
		if k==1 or k>=4:
			rule += "   ·   Нужен живой сосед в пределах 2,6 м"
	c.label_at(rule,480,404,13,BLUE)
	c.label_at("За удар срабатывает одна реакция. Приоритет по порядку списка. Общая пауза на цели — 2 с.",480,429,13,LIGHT)
	c.label_at("Яд гарантирован   ·   3 неподвижные цели" if game.fight.practice else "Шанс яда 20% за попадание   ·   Взрыв раз в 1,25 с на цель",480,302,13,M.TINT[3])
	var difficulty := "Обычный бой" if game.fight.veteran else "Ветеран"
	var mode := "Обычный бой" if game.fight.practice else "Полигон"
	c.label_at("B / Enter   Продолжить      ·      Новый бой с набором      F7   %s      F8   %s"%[difficulty,mode],480,491,14,GOLD)

static func bar(c,mix):
	c.panel(399,10,177,44)
	c.label_at("B",415,37,15,GOLD)
	if not mix.selected:
		c.label_at("Стихии",494,37,14,LIGHT)
	else:
		for i in 5:
			var at := Vector2(440+i*29,32)
			if mix.selected & (1<<i):
				sprite(c,i,1,at,28.)
			else:
				c.draw_circle(at,3.,Color("684953"))
	if mix.last>=0 and mix.clock<mix.notice_until:
		var k: int = mix.last
		c.panel(215,471,530,54)
		c.label_at(M.TITLE[k],480,493,16,GOLD)
		c.label_at(M.RESULT[k],480,513,13,LIGHT)

static func projectile(c,xy: Vector2,dir: Vector2,age: float,mask: int):
	var i := 0
	for col in 5:
		if mask & (1<<col):
			var at := xy-dir*(6.+i*5.)+dir.orthogonal()*sin(age*24.+i*2.3)*3.5
			c.draw_circle(at,5.,Color(M.TINT[col],.27))
			c.draw_line(at,at-dir*6.,M.TINT[col],2.4,true)
			i += 1

static func target(c,enemy,feet: Vector2,bar_at: Vector2,t: float):
	var m = enemy.marks
	if m==null:
		return
	var mask: int = m.mask(t)
	var root: bool = m.root>t+M.EPS
	var center := feet-Vector2(0,30 if enemy.kind=="BlueFly" else 12)
	if mask & M.FIRE:
		for j in 3:
			var u := fposmod(1.67*t+j*.37,1.)
			var at := center+Vector2((j-1)*11.+sin(9.*t+j)*2.,9.-u*13.)
			sprite(c,0,2,at,24.+u*15.,.85*(1.-u*.68))
	if (mask & M.ICE) or root:
		sprite(c,1,2,center+Vector2.DOWN*9.,(56. if root else 37.)+sin(t*7.)*2.,.88 if root else .72)
	if mask & M.VENOM:
		for j in m.doses.size():
			var u := fposmod(t*1.16+j*.34,1.)
			sprite(c,3,2,center+Vector2(14.+j*3.,7.-u*24.),22.+u*9.,.8-u*.66)
	if mask & M.HEX:
		sprite(c,4,2,center+Vector2(-18,-8+sin(t*6.)*3.),33.,.94)
	var cols := bits(mask)
	if root:
		cols.append(1)
	for j in cols.size():
		var col: int = cols[j]
		var at := bar_at+Vector2(15.*(j-(cols.size()-1)*.5),-11.)
		var left: float = m.expiry[col]-t
		if col==1 and root:
			left = m.root-t
		c.draw_circle(at,8.,INK)
		sprite(c,col,1,at,16.)
		c.draw_line(at+Vector2(-6,8),at+Vector2(-6.+12.*clampf(left/([3.,2.,1.,4.,4.][col] if not (root and col==1) else 1.),0.,1.),8),M.TINT[col],1.5,true)
		if col==3 and m.doses.size()>1:
			c.label_at(str(m.doses.size()),at.x+5,at.y+5,10,LIGHT)
	if root:
		c.label_at("Стоп",bar_at.x,bar_at.y-24,11,BLUE)

static func impact(c,event,feet: Vector2,t: float):
	var age: float = t-event.born
	var col: int = event.element
	var u := clampf(age/.44,0.,1.)
	var at := feet-Vector2(0,29 if event.fly else 13)
	if event.amount>0.:
		var xy := at+Vector2(29+col*2,-age*44.-(19. if col==2 else 0.))
		c.draw_rect(Rect2(xy-Vector2(22,10),Vector2(44,19)),Color(INK,1.-u*.4))
		c.label_at("−%.2f"%event.amount,xy.x,xy.y+4,12,M.TINT[col])
	elif event.rx>=0:
		var pair := bits(M.PAIRS[event.rx])
		for k in 2:
			var offset := Vector2.RIGHT.rotated(k*PI+u*.78)*(11.+25.*u)
			sprite(c,pair[k],3,at+offset,26.+u*31.,1.-u)
	elif col==2:
		var r := M.RADIUS*40.*sqrt(minf(u*2.,1.))
		var prev := feet+Vector2.RIGHT*r
		for j in range(1,33):
			var point := feet+Vector2.RIGHT.rotated(TAU*j/32.)*Vector2(1.,.755)*r
			c.draw_line(prev,point,Color(M.TINT[2],.76*(1.-u)),2.5,true)
			prev = point
		sprite(c,2,2,at,46.+65.*sqrt(u),1.-smoothstep(.16,.73,u))
		sprite(c,2,3,at-Vector2.DOWN*u*22.,50.+39.*u,sin(PI*u)*.82)
	elif col>=0:
		sprite(c,col,3,at,26.+u*43.,.88*(1.-u))
