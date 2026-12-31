extends SceneTree
# Isolated time-to-kill probe. All projectiles hit the same single target.
# Use production status timers, event ordering and the combat poison roll.
class Dummy:
	var marks
	var hp := 0.
	var position := Vector3.ZERO
	var kind := "Weaver"
class Model:
	var practice := false
	var foes := [Dummy.new()]
	func strike(foe,amount,_impulse):
		secondary(foe,amount)
		return true
	func secondary(foe,amount):
		foe.hp = maxf(0.,snappedf(foe.hp-amount,.0001))

func _initialize():
	var effects = load("res://src/infusion.gd")
	var fight := Model.new()
	var target = fight.foes[0]
	var shot := {"vel":Vector3.RIGHT*15.5,"damage":1.,"mods":effects.VENOM}
	print("hp,baseline_throws,trials,saved_throw,mean_throws,mean_poison_damage")
	for hp in [2.,4.,7.,5.05,10.1,18.2,30.]:
		var saved := 0
		var total := 0.
		var damage := 0.
		for trial in 1000:
			var mix = effects.new()
			mix.dice.seed = trial
			target.hp = hp
			target.marks = null
			var count := 0
			for frame in 420:
				mix.tick(fight,1./60)
				if target.hp<=0:
					break
				if frame%13==0:
					mix.apply_hit(fight,target,shot)
					count += 1
					if target.hp<=0:
						break
			total += count
			damage += mix.extra_damage
			if count<ceili(hp):
				saved += 1
		print("%.2f,%d,1000,%d,%.3f,%.4f"%[hp,ceili(hp),saved,total/1000.,damage/1000.])
	quit()
