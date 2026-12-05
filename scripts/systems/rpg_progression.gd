class_name RPGProgression
extends RefCounted

static func complete_contract(hero: Character, contract: Dictionary, level: int, enemy_count: int, had_miniboss: bool) -> Dictionary:
	var xp := int(round((38 + level * 20) * float(contract.get("xpMul", 1.0))))
	var gold := int(round((16 + level * 10) * float(contract.get("goldMul", 1.0))))
	if had_miniboss:
		var tuning: Dictionary = DB.balance["miniBoss"]
		xp += int(round((38 + level * 20) * (float(tuning["xp"]) - 1.0)))
		gold += int(round((16 + level * 10) * (float(tuning["gold"]) - 1.0)))
	var old_level := hero.level
	var awarded_xp := hero.gain_xp(xp)
	hero.gold += gold
	hero.runs += 1
	hero.kills += enemy_count
	hero.done[String(contract.get("id", "unknown"))] = int(hero.done.get(String(contract.get("id", "unknown")), 0)) + 1
	hero.hunt += 1 if had_miniboss else 4
	var crossed_midnight := advance_time(hero, 90 + enemy_count * 15)
	hero.world_flags["midnight_crossed"] = crossed_midnight
	finish_companion_mission(hero)
	record_mastery(hero, enemy_count, had_miniboss)
	return {"xp": awarded_xp, "gold": gold, "leveled": hero.level > old_level, "old_level": old_level, "new_level": hero.level, "crossed_midnight": crossed_midnight}

static func register_defeat(hero: Character) -> Dictionary:
	hero.runs += 1; hero.deaths += 1
	var lost := int(round(hero.gold * 0.15)); hero.gold -= lost; hero.morale = clampi(hero.morale - 20, 0, 100)
	var stats := hero.derived(); hero.hp = maxi(1, int(round(float(stats["hp"]) * 0.3)))
	advance_time(hero, 180)
	return {"gold_lost": lost}

static func advance_time(hero: Character, amount: int) -> bool:
	var before := hero.world_minutes
	hero.world_minutes += amount
	while hero.world_minutes >= 1440:
		hero.world_minutes -= 1440; hero.world_day += 1
	return before > hero.world_minutes

static func clock_text(hero: Character) -> String:
	return "Dia %d · %02d:%02d" % [hero.world_day, hero.world_minutes / 60, hero.world_minutes % 60]

static func is_night(hero: Character) -> bool:
	return hero.world_minutes >= 18 * 60 or hero.world_minutes < 6 * 60

static func rest(hero: Character, paid: bool) -> Dictionary:
	var free_available := hero.free_inn_day != hero.world_day
	if not paid and not free_available: return {"ok":false,"why":"O descanso gratuito de hoje já foi usado."}
	var cost := 0 if not paid else 12 + hero.level * 4
	if hero.gold < cost: return {"ok":false,"why":"Ouro insuficiente."}
	hero.gold -= cost; hero.free_inn_day = hero.world_day if not paid else hero.free_inn_day
	var stats := hero.derived(); hero.hp = int(stats.hp); hero.res = int(stats.res); hero.morale = 100
	advance_time(hero, 8 * 60)
	return {"ok":true,"cost":cost}

static func finish_companion_mission(hero: Character) -> void:
	if hero.companions.is_empty(): return
	if bool(hero.companions[0].get("temporary", false)):
		hero.companions[0].missions_left = int(hero.companions[0].missions_left) - 1
		if int(hero.companions[0].missions_left) <= 0: hero.companions.remove_at(0)

static func record_mastery(hero: Character, kills: int, boss: bool) -> void:
	var weapon: Dictionary = hero.equipment.get("arma", {})
	if not String(weapon.get("weaponType", "")).contains("SWORD"): return
	var swords: Dictionary = hero.masteries.get("swords", {"grade":1,"kills":0,"bosses":0})
	swords.kills = int(swords.kills) + kills
	if boss: swords.bosses = int(swords.bosses) + 1
	swords.grade = 5 if int(swords.kills) >= 100 and int(swords.bosses) >= 5 else (4 if int(swords.kills) >= 50 and int(swords.bosses) >= 2 else (3 if int(swords.kills) >= 25 else (2 if int(swords.kills) >= 10 else 1)))
	hero.masteries.swords = swords

static func hidden_perception(hero: Character, difficulty: int, knowledge_bonus: int = 0) -> String:
	var stats := hero.derived(); var roll := randi_range(1, 20)
	if roll + maxi(int(stats.A.SAB), int(stats.A.INT)) + knowledge_bonus >= difficulty:
		return "Você percebe sinais que outros aventureiros ignorariam."
	return ""

static func check_hidden_prologue(hero: Character, defeated_family: String, region: String) -> String:
	var names: Array[String] = []
	for item in hero.bag + hero.horse_bag: names.append(String(item.get("name", "")) if item is Dictionary else String(item))
	if names.has("Sangue Real") and defeated_family == "vampiro" and not bool(hero.world_flags.get("royal_blood_awakened", false)):
		hero.world_flags.royal_blood_awakened = true
		return "Malachor, Rei de Toda Sangria, respondeu ao Sangue Real."
	if names.has("Medalha Midnight") and region == "fioravelle" and bool(hero.world_flags.get("midnight_crossed", false)) and not bool(hero.world_flags.get("midnight", false)):
		hero.world_flags.midnight = true
		hero.world_flags.erase("midnight_crossed")
		return "A Medalha Midnight está quente."
	return ""

static func accept_vampire_lineage(hero: Character) -> void:
	hero.lineage = "vampire"; hero.hunger = 0; hero.world_flags.lineage_vampire = true
