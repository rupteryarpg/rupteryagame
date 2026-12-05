class_name BattleEngine
extends RefCounted

signal changed(snapshot: Dictionary)
signal message(text: String)
signal finished(victory: bool)
signal dice_rolled(event: Dictionary)

const MORALE_ESCAPE_COST := 12
const CRIT_MULTIPLIER := 1.85
const SILVER_VS_VAMPIRE := 1.35

var rng := RandomNumberGenerator.new()
var hero: Dictionary = {}
var enemies: Array[Dictionary] = []
var original_enemies: Array[Dictionary] = []
var bags: Array[Dictionary] = []
var active := false
var escaped := false
var turn := 1
var selected_enemy := 0
var skill_cooldowns: Dictionary = {}
var guarding_bonus := 0

func _init(seed_value: int = 0) -> void:
	if seed_value == 0:
		rng.randomize()
	else:
		rng.seed = seed_value

func begin(p_hero: Dictionary, encounter: Array[Dictionary]) -> void:
	hero = p_hero
	enemies = encounter.duplicate(true)
	for index in enemies.size():
		var foe: Dictionary = enemies[index]
		foe["visual_id"] = "enemy_%d" % index
		enemies[index] = foe
	original_enemies = enemies.duplicate(true)
	bags.clear()
	active = true
	escaped = false
	turn = 1
	selected_enemy = 0
	skill_cooldowns.clear()
	_emit("A ameaça se revela. O equipamento foi travado.")

func roll_d20(min_damage: int, max_damage: int) -> Dictionary:
	var roll := rng.randi_range(1, 20)
	var damage := min_damage
	var critical := false
	if roll == 20:
		damage = int(round(max_damage * 1.20))
		var confirmation := rng.randi_range(1, 20)
		critical = confirmation >= int(hero.get("crit_threshold", 16))
		if critical:
			damage = int(round(damage * CRIT_MULTIPLIER))
		return {"roll": roll, "confirmation": confirmation, "damage": damage, "critical": critical}
	if roll > 1:
		var progress := float(roll - 1) / 18.0
		damage = int(round(lerpf(float(min_damage), float(max_damage), progress)))
	return {"roll": roll, "confirmation": 0, "damage": damage, "critical": false}

func attack(index: int = -1) -> Dictionary:
	if not active or enemies.is_empty():
		return {}
	if index >= 0:
		selected_enemy = clampi(index, 0, enemies.size() - 1)
	var foe := enemies[selected_enemy]
	var result := roll_d20(int(hero.get("damage_min", 8)), int(hero.get("damage_max", 15)))
	var multiplier := 1.0
	if String(foe.get("family", "")) == "vampiro" and String(hero.get("weapon_tag", "")) == "silver":
		multiplier = SILVER_VS_VAMPIRE
	var damage := maxi(1, int(round(float(result.damage) * multiplier)) - int(foe.get("defense", 0)))
	dice_rolled.emit({"actor":String(hero.get("name", "Herói")), "actor_id":"hero", "action":"Ataque", "kind":"attack", "animation":String(hero.get("attack_style", "melee")), "damage_type":"fisico", "target_id":String(foe.get("visual_id", "enemy_0")), "damage":damage, "roll":int(result.roll), "side":"ally", "critical":bool(result.critical)})
	foe.hp = maxi(0, int(foe.hp) - damage)
	enemies[selected_enemy] = foe
	result["final_damage"] = damage
	_emit("D20: %d — %d de dano%s." % [result.roll, damage, " CRÍTICO!" if result.critical else ""])
	if int(foe.hp) <= 0:
		_drop_bag(foe)
		enemies.remove_at(selected_enemy)
		selected_enemy = clampi(selected_enemy, 0, maxi(0, enemies.size() - 1))
		if enemies.is_empty(): _complete_victory(); return result
	_helper_phase()
	if enemies.is_empty(): _complete_victory(); return result
	_enemy_phase()
	turn += 1
	changed.emit(snapshot())
	return result

func use_quick_item(selector: Variant) -> bool:
	if not active:
		return false
	var belt: Array = hero.get("belt", [])
	var position := int(selector) if selector is int else -1
	if selector is String:
		for index in belt.size():
			var candidate: Variant = belt[index]
			if (candidate is Dictionary and String(candidate.get("id", "")) == String(selector)) or String(candidate) == String(selector):
				position = index
				break
	if position < 0:
		_emit("Esse item não está no cinto rápido.")
		return false
	if position >= belt.size(): return false
	var item: Variant = belt[position]
	var item_roll := rng.randi_range(1, 20)
	dice_rolled.emit({"actor":String(hero.get("name", "Herói")), "actor_id":"hero", "action":"Usar item", "kind":"support", "roll":item_roll, "side":"ally", "critical":item_roll == 20})
	belt.remove_at(position)
	hero.belt = belt
	if item is Dictionary:
		match String(item.get("eff", "")):
			"hp":
				var restored := int(round(int(hero.get("max_hp", 1)) * float(item.get("pct", 0.0))))
				hero.hp = mini(int(hero.max_hp), int(hero.hp) + restored)
			"res":
				var restored := int(round(int(hero.get("max_res", 0)) * float(item.get("pct", 0.0))))
				hero.res = mini(int(hero.get("max_res", 0)), int(hero.get("res", 0)) + restored)
			"moral": hero.morale = mini(100, int(hero.get("morale", 0)) + int(item.get("val", 0)))
		_emit("%s usado a partir do cinto rápido." % String(item.get("name", "Consumível")))
	elif String(item) in ["health_potion", "pot_hp"]:
		hero.hp = mini(int(hero.max_hp), int(hero.hp) + 25)
		_emit("Poção usada: +25 HP.")
	_helper_phase()
	if enemies.is_empty(): _complete_victory(); return true
	_enemy_phase(); turn += 1; _tick_skill_cooldowns()
	changed.emit(snapshot())
	return true

func use_skill(skill: Dictionary, index: int = -1) -> Dictionary:
	if not active or enemies.is_empty(): return {}
	var skill_name := String(skill.get("k", "Habilidade"))
	if int(skill_cooldowns.get(skill_name, 0)) > 0:
		_emit("%s ainda está em recarga por %d turno(s)." % [skill_name, skill_cooldowns[skill_name]])
		return {}
	if int(skill.get("cast", 0)) > 0:
		_emit("Preparação %d turno(s): %s foi anunciada no campo." % [int(skill.cast), skill_name])
	if String(skill.get("target", "")) == "SELF":
		var support_roll := rng.randi_range(1, 20)
		dice_rolled.emit({"actor":String(hero.get("name", "Herói")), "actor_id":"hero", "action":skill_name, "kind":"support", "animation":_support_animation(skill), "roll":support_roll, "side":"ally", "critical":support_roll == 20})
		var heal := int(skill.get("heal", 0))
		if heal > 0: hero.hp = mini(int(hero.max_hp), int(hero.hp) + heal)
		hero.defense = int(hero.get("defense", 0)) + int(skill.get("buff", {}).get("val", 2))
		_emit("%s fortalece o personagem." % skill_name)
	else:
		if index >= 0: selected_enemy = clampi(index, 0, enemies.size() - 1)
		var targets: Array[int] = []
		if bool(skill.get("aoe", false)):
			for i in enemies.size(): targets.append(i)
		else: targets.append(selected_enemy)
		# Uma habilidade é uma única ação: todos os alvos e acertos reutilizam este D20.
		var action_roll := roll_d20(int(hero.get("damage_min", 8)), int(hero.get("damage_max", 15)))
		var hit_count := maxi(1, int(skill.get("hits", 1)))
		var extra_roll_hit := clampi(int(skill.get("extra_roll_hit", 0)), 0, hit_count)
		var bonus_roll: Dictionary = {}
		if extra_roll_hit > 0:
			bonus_roll = roll_d20(int(hero.get("damage_min", 8)), int(hero.get("damage_max", 15)))
		var target_ids: Array[String] = []
		var target_damages: Array[int] = []
		var target_hit_damages: Array = []
		for target_index in targets:
			var foe: Dictionary = enemies[target_index]
			var hit_damages: Array[int] = []
			var total_damage := 0
			for hit_index in hit_count:
				var rolled_damage := int(action_roll.damage)
				if hit_index + 1 == extra_roll_hit:
					rolled_damage += int(bonus_roll.get("damage", 0))
				var hit_damage := maxi(1, int(round(float(rolled_damage) * float(skill.get("mul", 1.0)))) - int(foe.get("defense", 0)))
				hit_damages.append(hit_damage)
				total_damage += hit_damage
			target_ids.append(String(foe.get("visual_id", "enemy_%d" % target_index)))
			target_damages.append(total_damage)
			target_hit_damages.append(hit_damages)
			foe.hp = maxi(0, int(foe.hp) - total_damage)
			enemies[target_index] = foe
			_emit("%s atinge %s por %d." % [skill_name, foe.name, total_damage])
		var action_event := {"actor":String(hero.get("name", "Herói")), "actor_id":"hero", "action":skill_name, "kind":"attack", "animation":_skill_animation(skill), "damage_type":String(skill.get("dt", "fisico")), "target_id":target_ids[0], "target_ids":target_ids, "damage":target_damages[0], "damages":target_damages, "hit_count":hit_count, "hit_damages":target_hit_damages[0], "target_hit_damages":target_hit_damages, "roll":int(action_roll.roll), "side":"ally", "primary_critical":bool(action_roll.critical), "bonus_critical":bool(bonus_roll.get("critical", false)), "critical":bool(action_roll.critical) or bool(bonus_roll.get("critical", false))}
		if extra_roll_hit > 0:
			action_event["extra_roll_hit"] = extra_roll_hit
			action_event["bonus_roll"] = int(bonus_roll.roll)
			action_event["combined_roll"] = int(action_roll.roll) + int(bonus_roll.roll)
		dice_rolled.emit(action_event)
		for i in range(enemies.size() - 1, -1, -1):
			if int(enemies[i].hp) <= 0:
				_drop_bag(enemies[i]); enemies.remove_at(i)
	if int(skill.get("cd", 0)) > 0: skill_cooldowns[skill_name] = int(skill.cd) + 1
	_tick_skill_cooldowns()
	if enemies.is_empty():
		_complete_victory()
	else:
		_helper_phase()
		if enemies.is_empty(): _complete_victory()
		else: _enemy_phase(); turn += 1
	changed.emit(snapshot())
	return {"skill": skill_name, "type": String(skill.get("dt", "fisico")), "cast": int(skill.get("cast", 0)), "cooldown": int(skill.get("cd", 0))}

func _tick_skill_cooldowns() -> void:
	for key in skill_cooldowns.keys():
		skill_cooldowns[key] = maxi(0, int(skill_cooldowns[key]) - 1)

func escape() -> bool:
	if not active:
		return false
	var retreat_roll := rng.randi_range(1, 20)
	dice_rolled.emit({"actor":String(hero.get("name", "Herói")), "actor_id":"hero", "action":"Retirada", "kind":"support", "roll":retreat_roll, "side":"ally", "critical":retreat_roll == 20})
	hero.morale = maxi(0, int(hero.get("morale", 100)) - MORALE_ESCAPE_COST)
	active = false
	escaped = true
	# Sacolas no campo são abandonadas e o encontro recupera todo o estado.
	bags.clear()
	enemies = original_enemies.duplicate(true)
	_emit("Retirada concluída: -%d Moral. O encontro foi reiniciado." % MORALE_ESCAPE_COST)
	finished.emit(false)
	changed.emit(snapshot())
	return true

func return_to_encounter() -> void:
	if not escaped:
		return
	enemies = original_enemies.duplicate(true)
	bags.clear()
	turn = 1
	active = true
	escaped = false
	_emit("Você retornou ao encontro. O equipamento foi travado novamente.")

func swap_weapon_with_horse() -> bool:
	if active:
		_emit("O cavalo está inacessível durante o combate. Fuja primeiro.")
		return false
	var horse: Array = hero.get("horse", [])
	if horse.is_empty():
		return false
	var current := String(hero.get("weapon", "Espada comum"))
	var next := String(horse.pop_front())
	horse.append(current)
	hero.horse = horse
	hero.weapon = next
	hero.weapon_tag = "silver" if "Prata" in next else "normal"
	_emit("Equipado: %s." % next)
	changed.emit(snapshot())
	return true

func open_bag(index: int) -> Dictionary:
	if active or index < 0 or index >= bags.size():
		return {}
	var bag := bags[index]
	bag.opened = true
	bags[index] = bag
	changed.emit(snapshot())
	return bag

func store_bag(index: int, destination: String) -> bool:
	if active or index < 0 or index >= bags.size() or not bool(bags[index].get("opened", false)):
		return false
	var inventory: Array = hero.get(destination, [])
	var capacity := int(hero.get(destination + "_capacity", 0))
	if inventory.size() >= capacity:
		_emit("Sem espaço em %s." % destination)
		return false
	inventory.append_array(bags[index].loot)
	hero[destination] = inventory
	bags.remove_at(index)
	changed.emit(snapshot())
	return true

func snapshot() -> Dictionary:
	return {"hero": hero, "enemies": enemies, "bags": bags, "active": active, "escaped": escaped, "turn": turn, "cooldowns": skill_cooldowns}

func defend() -> Dictionary:
	if not active or enemies.is_empty(): return {}
	var roll := rng.randi_range(1, 20)
	guarding_bonus = 2 + int(floor(float(roll) / 4.0))
	var applied_guard := guarding_bonus
	dice_rolled.emit({"actor":String(hero.get("name", "Herói")), "actor_id":"hero", "action":"Defender", "kind":"support", "animation":"defense", "roll":roll, "side":"ally", "critical":roll == 20})
	_emit("Defesa preparada: +%d durante a fase inimiga." % guarding_bonus)
	_helper_phase()
	if enemies.is_empty(): _complete_victory()
	else: _enemy_phase(); turn += 1; _tick_skill_cooldowns()
	changed.emit(snapshot())
	return {"roll":roll, "guard":applied_guard}

func _enemy_phase() -> void:
	for enemy_index in enemies.size():
		var foe: Dictionary = enemies[enemy_index]
		var roll := rng.randi_range(1, 20)
		var base := maxi(1, int(foe.get("damage", 6)))
		var rolled_damage := maxi(1, int(round(lerpf(base * 0.55, float(base), float(roll - 1) / 19.0))))
		if roll == 20: rolled_damage = int(round(base * 1.35))
		var damage := maxi(1, rolled_damage - int(hero.get("defense", 2)) - guarding_bonus)
		dice_rolled.emit({"actor":String(foe.get("name", "Inimigo")), "actor_id":String(foe.get("visual_id", "enemy_%d" % enemy_index)), "action":"Ataque inimigo", "kind":"attack", "animation":_enemy_animation(foe), "damage_type":String(foe.get("damage_type", "fisico")), "target_id":"hero", "damage":damage, "roll":roll, "side":"enemy", "critical":roll == 20})
		hero.hp = maxi(0, int(hero.hp) - damage)
		_emit("%s causa %d de dano." % [foe.name, damage])
		if int(hero.hp) <= 0:
			active = false
			finished.emit(false)
			return
	guarding_bonus = 0

func _helper_phase() -> void:
	var helpers: Array = hero.get("helpers", [])
	for helper_index in helpers.size():
		var helper: Dictionary = helpers[helper_index]
		if enemies.is_empty(): return
		var roll := roll_d20(maxi(1, int(helper.get("damage", 3)) * 2 / 3), maxi(2, int(helper.get("damage", 3))))
		var foe: Dictionary = enemies[0]
		var damage := maxi(1, int(roll.damage) - int(foe.get("defense", 0)))
		dice_rolled.emit({"actor":String(helper.get("name", "Aliado")), "actor_id":String(helper.get("id", "helper_%d" % helper_index)), "action":String(helper.get("action", "Auxiliar")), "kind":"attack", "animation":String(helper.get("attack_style", "melee")), "damage_type":String(helper.get("damage_type", "fisico")), "target_id":String(foe.get("visual_id", "enemy_0")), "damage":damage, "roll":int(roll.roll), "side":"ally", "critical":bool(roll.critical)})
		foe.hp = maxi(0, int(foe.hp) - damage); enemies[0] = foe
		_emit("%s atinge %s por %d." % [helper.get("name", "Aliado"), foe.name, damage])
		if int(foe.hp) <= 0: _drop_bag(foe); enemies.remove_at(0)

func _complete_victory() -> void:
	if not active: return
	active = false
	_emit("Vitória. As sacolas podem ser abertas e o cavalo voltou a ficar acessível.")
	finished.emit(true)

func _skill_animation(skill: Dictionary) -> String:
	if skill.has("animation"):
		return String(skill.animation)
	var ranged := String(hero.get("attack_style", "melee")) == "ranged"
	if bool(skill.get("aoe", false)) or String(skill.get("target", "")) == "ALL_ENEMIES":
		return "area_ranged" if ranged else "area_melee"
	var normalized := String(skill.get("k", "")).to_lower()
	if "escudo" in normalized or "rompe" in normalized or "investida" in normalized:
		return "interrupt"
	return "ranged" if ranged else "melee"

func _support_animation(skill: Dictionary) -> String:
	if skill.has("animation"):
		return String(skill.animation)
	var buff_id := String(skill.get("buff", {}).get("id", ""))
	return "defense" if buff_id in ["guard", "shield", "defense", "armor"] else "support"

func _enemy_animation(foe: Dictionary) -> String:
	if foe.has("attack_style"):
		return String(foe.attack_style)
	var normalized := String(foe.get("name", "")).to_lower()
	return "ranged" if ["arqueiro", "atirador", "mago", "xamã", "bruxa"].any(func(token): return token in normalized) else "melee"

func _drop_bag(foe: Dictionary) -> void:
	var loot: Array = ["%d ouro" % rng.randi_range(8, 30)]
	var rarity := String(foe.get("rarity", "common"))
	if rarity == "rare" and String(foe.get("family", "")) == "vampiro":
		loot.append({"id":"sangue_real","name":"Sangue Real","kind":"loot","rarity":"Exótico"})
	elif rarity in ["miniboss", "boss"] or rng.randf() < 0.38:
		var item := ItemGen.make_item(int(foe.get("level", 1)), 0.18 if rarity != "common" else 0.0, 0.0)
		if not item.is_empty(): loot.append(item)
	bags.append({"enemy": foe.name, "opened": false, "loot": loot})

func _emit(text: String) -> void:
	message.emit(text)
	changed.emit(snapshot())
