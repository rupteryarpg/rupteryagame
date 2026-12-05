extends Control

const RPG = preload("res://scripts/systems/rpg_progression.gd")
const D20_VIEW = preload("res://scripts/ui/d20_overlay.gd")
const AUTO_CHESS_BOARD = preload("res://scripts/ui/auto_chess_board.gd")
const GOLD := Color("c7a05a")
const BRONZE := Color("685238")
const PANEL := Color("100f0df8")
const ALLY := Color("14334bd9")
const ENEMY := Color("4a1717dc")
const HERO_ART := "res://assets/characters/hero_archer.png"
const COMPANION_ART := "res://assets/characters/edric_companion.png"
const PET_ART := "res://assets/characters/black_raven.png"
const RANGED_WEAPONS := ["BOW", "ELVEN_BOW", "LONGBOW", "CROSSBOW", "PISTOL", "SHOTGUN", "STAFF", "WAND", "ORB", "CATALYST", "BOOK", "NECRO_STAFF", "NECRO_FOCUS", "SYMBOL"]
const TEXT := {
	"pt": {"weather":"CLIMA", "cloudy":"NUBLADO", "turn_order":"ORDEM DE TURNO", "battlefield":"CAMPO DE BATALHA", "inventory":"INVENTÁRIO", "combat_log":"LOG DE COMBATE", "skills":"HABILIDADES", "actions":"AÇÕES", "attack":"ATAQUE", "magic":"MAGIA", "item":"ITEM", "defend":"DEFENDER", "escape":"FUGIR", "horse":"TROCAR EQUIP.", "return":"VOLTAR À LUTA", "leave":"ABANDONAR", "bags":"ABRIR SACOLAS", "collect":"COLETAR TUDO", "hunt":"NOVA CAÇADA", "world":"VOLTAR AO MUNDO", "day":"DIA", "night":"NOITE"},
	"en": {"weather":"WEATHER", "cloudy":"CLOUDY", "turn_order":"TURN ORDER", "battlefield":"BATTLEFIELD", "inventory":"INVENTORY", "combat_log":"COMBAT LOG", "skills":"ABILITIES", "actions":"ACTIONS", "attack":"ATTACK", "magic":"MAGIC", "item":"ITEM", "defend":"DEFEND", "escape":"ESCAPE", "horse":"SWAP EQUIPMENT", "return":"RETURN TO FIGHT", "leave":"ABANDON", "bags":"OPEN BAGS", "collect":"COLLECT ALL", "hunt":"NEW HUNT", "world":"BACK TO WORLD", "day":"DAY", "night":"NIGHT"}
}

var world := WorldSystems.new()
var battle := BattleEngine.new()
var hero := {"name":"Ayla","hp":95,"max_hp":95,"morale":100,"defense":3,"damage_min":9,"damage_max":17,"crit_threshold":16,"weapon":"Espada comum","weapon_tag":"normal","belt":["health_potion","health_potion"],"backpack":["Medalha Midnight"],"backpack_capacity":8,"horse":["Espada de Prata"],"horse_capacity":10,"wisdom":6,"intelligence":5}
var class_skills: Array = []
var selected := 0
var messages: Array[String] = []
var last_layout := ""
var rebuilding := false
var effects: CenterContainer
var character: Character
var contract: Dictionary = {}
var mission_level := 1
var mission_enemy_count := 0
var mission_had_miniboss := false
var mission_resolved := false
var reward_summary := ""
var pending_prologue := ""
var item_picker := false
var dice_overlay
var dice_queue: Array[Dictionary] = []
var dice_playing := false
var pending_rebuild := false
var auto_board

func _ready() -> void:
	_load_character()
	battle.message.connect(_on_message)
	battle.finished.connect(_on_battle_finished)
	battle.dice_rolled.connect(_queue_dice)
	var encounter := _contract_encounter()
	battle.begin(hero, encounter)
	battle.changed.connect(_on_changed)
	get_viewport().size_changed.connect(_on_viewport_changed)
	_build()
	dice_overlay = D20_VIEW.new(); add_child(dice_overlay)

func _load_character() -> void:
	character = Roster.load_character(GameState.selected_slot)
	if character == null:
		class_skills = _fallback_skills(); return
	var stats: Dictionary = character.derived()
	var weapon: Dictionary = character.equipment.get("arma", {})
	hero.name = character.name; hero.hp = character.hp; hero.max_hp = int(stats.get("hp", character.hp)); hero.res = character.res; hero.max_res = int(stats.get("res", character.res)); hero.morale = character.morale
	hero.defense = int(stats.get("def", 0)); hero.damage_min = int(stats.get("min", 1)); hero.damage_max = int(stats.get("max", 2))
	hero.crit_threshold = clampi(21 - int(round(float(stats.get("crit", 5)) / 5.0)), 12, 20)
	hero.weapon = String(weapon.get("name", "Sem arma")); hero.weapon_tag = "silver" if "Prata" in String(hero.weapon) else "normal"
	hero.attack_style = _combat_style(weapon, character.class_data())
	hero.gold = character.gold; hero.backpack = character.bag.duplicate(true); hero.backpack_capacity = character.bag_capacity; hero.horse = character.horse_bag.duplicate(true); hero.horse_capacity = character.horse_capacity
	hero.belt = character.quick_belt.duplicate(true)
	hero.helpers = []
	var average_damage := int(round((float(hero.damage_min) + float(hero.damage_max)) * 0.5))
	if not character.companions.is_empty(): hero.helpers.append({"id":String(character.companions[0].get("id", "companion")), "name":character.companions[0].get("name", "Companion"), "damage":maxi(2, int(round(average_damage * 0.50))), "action":"Ação de companion", "attack_style":String(character.companions[0].get("attack_style", "melee"))})
	if not character.pet.is_empty(): hero.helpers.append({"id":String(character.pet.get("id", "pet")), "name":character.pet.get("name", "Pet"), "damage":maxi(2, int(round(average_damage * 0.30))), "action":"Ação de pet", "attack_style":String(character.pet.get("attack_style", "melee"))})
	hero.wisdom = int(character.attr.get("SAB", 2)); hero.intelligence = int(character.attr.get("INT", 2))
	class_skills = character.class_data().get("skills", []).duplicate(true)
	if class_skills.is_empty(): class_skills = _fallback_skills()
	contract = DB.contract_by_id(GameState.selected_contract)
	if not contract.is_empty(): mission_level = clampi(character.level, int(contract.a), int(contract.b))
	world.minutes = character.world_minutes; world.locale = character.locale

func _combat_style(weapon: Dictionary, class_data: Dictionary) -> String:
	var weapon_type := String(weapon.get("weaponType", ""))
	if weapon_type in RANGED_WEAPONS:
		return "ranged"
	var archetype := String(class_data.get("arch", ""))
	return "ranged" if archetype in ["bow", "crossbow", "gun", "mage", "necro", "fae", "healer"] else "melee"

func _contract_encounter() -> Array[Dictionary]:
	if contract.is_empty():
		var fallback := world.roll_hidden_encounter(maxi(1, character.level if character != null else 1)); mission_enemy_count = fallback.size(); return fallback
	var result: Array[Dictionary] = []
	# A mesa possui três linhas. Contratos maiores usam o limite válido de três inimigos.
	var count := mini(3, randi_range(int(contract.c[0]), int(contract.c[1]))); var boss_contract := bool(contract.get("bs", 0))
	for i in count:
		var monster := String(contract.p[randi() % contract.p.size()]); var info := DB.foe_info(monster); var kind: Dictionary = DB.foe_archetypes.get(info.kind, DB.foe_archetypes.comum); var tuning: Dictionary = DB.balance.foe
		var hp := int(round((float(tuning.hpBase) + mission_level * float(tuning.hpPerLevel)) * float(kind.hp) * (float(tuning.bossHp) if boss_contract else 1.0)))
		var damage := int(round(((float(tuning.minBase) + mission_level * float(tuning.minPerLevel)) + (float(tuning.maxBase) + mission_level * float(tuning.maxPerLevel))) * 0.5 * float(kind.dmg) * (float(tuning.bossDmg) if boss_contract else 1.0)))
		var rare := not boss_contract and randf() < (0.10 if String(info.fam) == "vampiro" else 0.05)
		if rare: hp = int(round(hp * 1.35)); damage = int(round(damage * 1.20))
		result.append({"name":("Raro · " + monster) if rare else monster,"family":String(info.fam),"rarity":"boss" if boss_contract else ("rare" if rare else "common"),"level":mission_level,"hp":hp,"max_hp":hp,"defense":int(round(mission_level * float(tuning.defPerLevel) * float(kind.def))),"damage":maxi(2,damage)})
	if not boss_contract and not result.is_empty() and randf() < float(DB.balance.miniBoss.chance) * (1.4 if bool(contract.get("sp", 0)) else 1.0):
		result[0].rarity = "miniboss"; result[0].name = "Campeão · " + String(result[0].name); result[0].hp = int(round(float(result[0].hp) * float(DB.balance.miniBoss.hp))); result[0].max_hp = result[0].hp; result[0].damage = int(round(float(result[0].damage) * float(DB.balance.miniBoss.dmg))); mission_had_miniboss = true
	mission_enemy_count = result.size(); return result

func _fallback_skills() -> Array:
	return [{"k":"Golpe Preciso","mul":1.25,"dt":"fisico","cast":0,"cd":1,"cost":0,"target":"SINGLE_ENEMY","desc":"Ataque concentrado."},{"k":"Explosão Arcana","mul":1.55,"dt":"arcano","cast":1,"cd":3,"cost":15,"target":"SINGLE_ENEMY","desc":"Magia preparada."}]

func _on_viewport_changed() -> void:
	var mode := "desktop" if size.x / maxf(size.y, 1.0) >= 1.2 else "mobile"
	if mode != last_layout: _build()

func _build() -> void:
	if rebuilding: return
	rebuilding = true
	auto_board = null
	for child in get_children():
		if child != dice_overlay: child.queue_free()
	last_layout = "desktop" if size.x / maxf(size.y, 1.0) >= 1.2 else "mobile"
	_add_background()
	if last_layout == "desktop": _build_desktop()
	else: _build_mobile()
	effects = CenterContainer.new(); effects.mouse_filter = Control.MOUSE_FILTER_IGNORE; effects.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); add_child(effects)
	if dice_overlay != null: move_child(dice_overlay, get_child_count() - 1)
	rebuilding = false

func _add_background() -> void:
	var bg := TextureRect.new(); bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	bg.texture = load("res://assets/card_game/battle_table_landscape.png" if last_layout == "desktop" else "res://assets/card_game/battle_table.png"); bg.modulate = Color("b8b2a8"); bg.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(bg)
	var shade := ColorRect.new(); shade.color = Color("07070655"); shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); shade.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(shade)

func _build_desktop() -> void:
	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 10)
	margin.add_theme_constant_override("margin_left", 28)
	margin.add_theme_constant_override("margin_right", 28)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_bottom", 18)
	add_child(margin)
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 6)
	margin.add_child(root)
	root.add_child(_desktop_header())
	var middle := HBoxContainer.new()
	middle.size_flags_vertical = Control.SIZE_EXPAND_FILL
	middle.add_theme_constant_override("separation", 8)
	middle.add_child(_side_roster(true, Vector2(230, 0)))
	middle.add_child(_battlefield(true))
	var right := VBoxContainer.new()
	right.custom_minimum_size.x = 250
	right.add_theme_constant_override("separation", 7)
	right.add_child(_side_roster(false, Vector2(250, 0)))
	var log := _log_panel(Vector2(250, 145))
	log.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right.add_child(log)
	middle.add_child(right)
	root.add_child(middle)
	root.add_child(_desktop_footer())

func _desktop_header() -> Control:
	var row := HBoxContainer.new()
	row.custom_minimum_size.y = 88
	row.add_theme_constant_override("separation", 8)
	var weather := _panel(_t("weather"), Vector2(230, 0))
	_add_text(weather.get_meta("body"), "☁  " + _t("cloudy"), 16, HORIZONTAL_ALIGNMENT_CENTER)
	row.add_child(weather)
	var kingdom := String(contract.get("kid", "ELDRAVIA")).replace("_", " ").to_upper()
	var title := _panel(kingdom, Vector2(0, 0))
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var clock: String = RPG.clock_text(character) if character != null else world.clock_text()
	var night: bool = RPG.is_night(character) if character != null else world.is_night()
	_add_text(title.get_meta("body"), "RUPTERYA  •  %s %d  •  %s  •  %s" % ["TURNO" if world.locale == "pt" else "TURN", battle.turn, clock, _t("night") if night else _t("day")], 15, HORIZONTAL_ALIGNMENT_CENTER)
	row.add_child(title)
	var order := _turn_order(Vector2(500, 0))
	var locale_button := Button.new()
	locale_button.text = "PT / EN"
	locale_button.custom_minimum_size = Vector2(72, 24)
	locale_button.pressed.connect(_toggle_locale)
	order.get_meta("body").add_child(locale_button)
	row.add_child(order)
	return row

func _desktop_footer() -> Control:
	var row := HBoxContainer.new()
	row.custom_minimum_size.y = 184
	row.add_theme_constant_override("separation", 8)
	row.add_child(_inventory_panel(Vector2(230, 0)))
	var skills := _panel(_t("skills"), Vector2(0, 0))
	skills.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var scroll := ScrollContainer.new()
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var skill_row := HBoxContainer.new()
	skill_row.add_theme_constant_override("separation", 7)
	scroll.add_child(skill_row)
	skills.get_meta("body").add_child(scroll)
	_fill_skills(skill_row)
	row.add_child(skills)
	row.add_child(_actions_panel(Vector2(250, 0)))
	return row

func _side_roster(allies: bool, minimum: Vector2) -> Control:
	var panel := _panel("ALIADOS" if allies else "INIMIGOS", minimum)
	panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var body: VBoxContainer = panel.get_meta("body")
	body.add_theme_constant_override("separation", 6)
	for index in 3:
		body.add_child(_roster_card(index, allies))
	return panel

func _roster_card(index: int, allies: bool) -> Control:
	var data := _ally_data(index) if allies else _enemy_data(index)
	var exists := not data.is_empty()
	var border := Color("397aad") if allies else Color("9f3737")
	if not allies and exists and selected == index:
		border = GOLD
	var card := PanelContainer.new()
	card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	card.custom_minimum_size.y = 98
	card.add_theme_stylebox_override("panel", _style(Color("0c1117e8") if allies else Color("170d0de8"), border if exists else Color("4c463d"), 2 if exists else 1, 7))
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 5)
	card.add_child(row)
	if exists:
		var portrait := TextureRect.new()
		portrait.texture = load(String(data.art))
		portrait.custom_minimum_size = Vector2(68, 82)
		portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		portrait.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(portrait)
	var text_box := VBoxContainer.new()
	text_box.alignment = BoxContainer.ALIGNMENT_CENTER
	text_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var name_label := Label.new()
	name_label.text = String(data.get("name", "POSIÇÃO VAZIA")).to_upper()
	name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	name_label.add_theme_font_size_override("font_size", 12)
	text_box.add_child(name_label)
	var info := Label.new()
	info.text = String(data.get("info", "—"))
	info.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	info.add_theme_font_size_override("font_size", 10)
	text_box.add_child(info)
	if exists and int(data.get("max_hp", 0)) > 0:
		text_box.add_child(_hp_bar(int(data.hp), int(data.max_hp), Vector2(100, 8)))
	row.add_child(text_box)
	if not allies and exists:
		card.gui_input.connect(_select_enemy.bind(index))
	return card

func _ally_data(index: int) -> Dictionary:
	if index == 0:
		return {"id":"hero", "name":String(hero.name), "info":"Nv.%d  •  HP %d/%d" % [character.level if character != null else 1, hero.hp, hero.max_hp], "hp":int(hero.hp), "max_hp":int(hero.max_hp), "art":HERO_ART, "kind":"hero"}
	if index == 1 and character != null and not character.companions.is_empty():
		var companion: Dictionary = character.companions[0]
		return {"id":String(companion.get("id", "companion")), "name":String(companion.get("name", "Edric")), "info":"Companion  •  %d missões" % int(companion.get("missions_left", 0)), "art":COMPANION_ART, "kind":"companion"}
	if index == 2 and character != null and not character.pet.is_empty():
		return {"id":String(character.pet.get("id", "pet")), "name":String(character.pet.get("name", "Corvo Negro")), "info":"Pet solo", "art":PET_ART, "kind":"pet"}
	return {}

func _enemy_data(index: int) -> Dictionary:
	if index < 0 or index >= battle.enemies.size():
		return {}
	var foe: Dictionary = battle.enemies[index]
	var rarity := String(foe.get("rarity", "common"))
	return {"id":String(foe.get("visual_id", "enemy_%d" % index)), "name":String(foe.name), "info":"Nv.%d  •  HP %d/%d" % [int(foe.get("level", mission_level)), int(foe.hp), int(foe.max_hp)], "hp":int(foe.hp), "max_hp":int(foe.max_hp), "art":"res://assets/characters/boss_generic.png" if rarity in ["miniboss", "rare", "boss"] else "res://assets/characters/monster_generic.png", "kind":"enemy"}

func _hp_bar(value: int, maximum: int, minimum: Vector2) -> ProgressBar:
	var bar := ProgressBar.new()
	bar.min_value = 0
	bar.max_value = maxi(1, maximum)
	bar.value = value
	bar.show_percentage = false
	bar.custom_minimum_size = minimum
	bar.add_theme_stylebox_override("background", _style(Color("251414"), Color("3a2525"), 0, 4))
	bar.add_theme_stylebox_override("fill", _style(Color("a62f35"), Color("d56a6a"), 0, 4))
	return bar

func _build_desktop_old() -> void:
	var margin := MarginContainer.new(); margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 10); margin.add_theme_constant_override("margin_left", 12); margin.add_theme_constant_override("margin_right", 12); margin.add_theme_constant_override("margin_top", 8); margin.add_theme_constant_override("margin_bottom", 10); add_child(margin)
	var root := VBoxContainer.new(); root.add_theme_constant_override("separation", 8); margin.add_child(root)
	root.add_child(_desktop_header())
	var middle := HBoxContainer.new(); middle.size_flags_vertical = Control.SIZE_EXPAND_FILL; middle.add_theme_constant_override("separation", 10)
	middle.add_child(_inventory_panel(Vector2(165, 0)))
	middle.add_child(_battlefield(true))
	middle.add_child(_log_panel(Vector2(220, 0)))
	root.add_child(middle)
	root.add_child(_desktop_footer())

func _desktop_header_old() -> Control:
	var row := HBoxContainer.new(); row.custom_minimum_size.y = 82; row.add_theme_constant_override("separation", 10)
	var weather := _panel(_t("weather"), Vector2(165, 0)); _add_text(weather.get_meta("body"), "☁\n" + _t("cloudy"), 16, HORIZONTAL_ALIGNMENT_CENTER); row.add_child(weather)
	var title := _panel("RUPTERYA", Vector2(0, 0)); title.size_flags_horizontal = Control.SIZE_EXPAND_FILL; var clock: String = RPG.clock_text(character) if character != null else world.clock_text(); var night: bool = RPG.is_night(character) if character != null else world.is_night(); _add_text(title.get_meta("body"), "%s %d  ·  %s  ·  %s" % ["TURNO" if world.locale == "pt" else "TURN", battle.turn, clock, _t("night") if night else _t("day")], 15, HORIZONTAL_ALIGNMENT_CENTER); var locale_button := Button.new(); locale_button.text = "PT / EN"; locale_button.custom_minimum_size.y = 25; locale_button.pressed.connect(_toggle_locale); title.get_meta("body").add_child(locale_button); row.add_child(title)
	row.add_child(_turn_order(Vector2(440, 0))); return row

func _desktop_footer_old() -> Control:
	var row := HBoxContainer.new(); row.custom_minimum_size.y = 150; row.add_theme_constant_override("separation", 10)
	var skills := _panel(_t("skills"), Vector2(0, 0)); skills.size_flags_horizontal = Control.SIZE_EXPAND_FILL; var scroll := ScrollContainer.new(); scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO; scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; var skill_row := HBoxContainer.new(); skill_row.add_theme_constant_override("separation", 7); scroll.add_child(skill_row); skills.get_meta("body").add_child(scroll); _fill_skills(skill_row); row.add_child(skills)
	row.add_child(_actions_panel(Vector2(205, 0))); return row

func _build_mobile() -> void:
	var margin := MarginContainer.new(); margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 8); add_child(margin)
	var root := VBoxContainer.new(); root.add_theme_constant_override("separation", 6); margin.add_child(root)
	var title := _panel("RUPTERYA · %s %d" % ["TURNO" if world.locale == "pt" else "TURN", battle.turn], Vector2(0, 74)); var clock: String = RPG.clock_text(character) if character != null else world.clock_text(); var night: bool = RPG.is_night(character) if character != null else world.is_night(); _add_text(title.get_meta("body"), "%s · %s" % [clock, _t("night") if night else _t("day")], 13, HORIZONTAL_ALIGNMENT_CENTER); var locale_button := Button.new(); locale_button.text = "PT / EN"; locale_button.pressed.connect(_toggle_locale); title.get_meta("body").add_child(locale_button); root.add_child(title)
	root.add_child(_turn_order(Vector2(0, 66)))
	var field := _battlefield(false); field.size_flags_vertical = Control.SIZE_EXPAND_FILL; root.add_child(field)
	var status := _panel("%s · HP %d/%d · MORAL %d" % [String(hero.name).to_upper(), hero.hp, hero.max_hp, hero.morale], Vector2(0, 50)); root.add_child(status)
	var skills := _panel(_t("skills"), Vector2(0, 132)); var scroll := ScrollContainer.new(); scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO; scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; var skill_row := HBoxContainer.new(); scroll.add_child(skill_row); skills.get_meta("body").add_child(scroll); _fill_skills(skill_row); root.add_child(skills)
	var actions := _mobile_actions(); root.add_child(actions)
	var log := _log_panel(Vector2(0, 100)); root.add_child(log)

func _battlefield(desktop: bool) -> Control:
	if desktop:
		if not battle.active and not battle.escaped:
			return _loot_field(true)
		return _desktop_battlefield()
	return _battlefield_mobile(false)

func _desktop_battlefield() -> Control:
	var panel := PanelContainer.new()
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	panel.custom_minimum_size = Vector2(900, 0)
	panel.add_theme_stylebox_override("panel", _style(Color("070807d9"), GOLD, 2, 8))
	var stage := Control.new()
	stage.clip_contents = true
	panel.add_child(stage)
	var background := TextureRect.new()
	background.texture = load("res://assets/card_game/battle_table_landscape.png")
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	background.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	background.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	background.modulate = Color("c7c0b3")
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stage.add_child(background)
	var shade := ColorRect.new()
	shade.color = Color("05050522")
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stage.add_child(shade)
	var heading := Label.new()
	heading.text = _t("battlefield")
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	heading.add_theme_font_size_override("font_size", 17)
	heading.add_theme_color_override("font_color", Color("f0d79c"))
	heading.add_theme_color_override("font_shadow_color", Color.BLACK)
	heading.add_theme_constant_override("shadow_offset_x", 2)
	heading.add_theme_constant_override("shadow_offset_y", 2)
	heading.set_anchors_preset(Control.PRESET_TOP_WIDE)
	heading.offset_top = 6
	heading.offset_bottom = 34
	stage.add_child(heading)
	auto_board = AUTO_CHESS_BOARD.new()
	auto_board.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	auto_board.offset_left = 18
	auto_board.offset_right = -18
	auto_board.offset_top = 32
	auto_board.offset_bottom = -8
	var allies: Array[Dictionary] = []
	var foes: Array[Dictionary] = []
	for index in 3:
		allies.append(_ally_data(index))
		foes.append(_enemy_data(index))
	auto_board.configure(allies, foes, selected)
	auto_board.enemy_selected.connect(_select_enemy_from_board)
	stage.add_child(auto_board)
	return panel

func _field_slot(index: int, allies: bool) -> Control:
	var data := _ally_data(index) if allies else _enemy_data(index)
	var exists := not data.is_empty()
	var slot := PanelContainer.new()
	slot.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slot.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var base_color := Color("0b26334a") if allies else Color("3510104a")
	var border := Color("3779aa99") if allies else Color("a43a3a99")
	if not allies and exists and selected == index:
		border = Color("e1b85c")
	slot.add_theme_stylebox_override("panel", _style(base_color, border, 2 if exists else 1, 5))
	var layer := Control.new()
	layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	slot.add_child(layer)
	var ring := Label.new()
	ring.text = "◯"
	ring.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	ring.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	ring.add_theme_font_size_override("font_size", 92)
	ring.add_theme_color_override("font_color", Color("3f9bd4aa") if allies else Color("c44747aa"))
	ring.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ring.offset_bottom = 10
	ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(ring)
	if exists:
		var sprite := TextureRect.new()
		sprite.texture = load(String(data.art))
		sprite.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		sprite.offset_left = 18
		sprite.offset_right = -18
		sprite.offset_top = 1
		sprite.offset_bottom = -26
		sprite.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		sprite.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		sprite.mouse_filter = Control.MOUSE_FILTER_IGNORE
		layer.add_child(sprite)
		var plate := PanelContainer.new()
		plate.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
		plate.offset_left = 52
		plate.offset_right = -52
		plate.offset_top = -40
		plate.offset_bottom = -3
		plate.add_theme_stylebox_override("panel", _style(Color("090b0ee8"), border, 1, 5))
		var box := VBoxContainer.new()
		box.alignment = BoxContainer.ALIGNMENT_CENTER
		plate.add_child(box)
		var label := Label.new()
		label.text = String(data.name).to_upper()
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		label.add_theme_font_size_override("font_size", 11)
		box.add_child(label)
		if int(data.get("max_hp", 0)) > 0:
			box.add_child(_hp_bar(int(data.hp), int(data.max_hp), Vector2(120, 6)))
		layer.add_child(plate)
	else:
		var empty := Label.new()
		empty.text = "POSIÇÃO VAZIA"
		empty.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		empty.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		empty.add_theme_font_size_override("font_size", 11)
		empty.add_theme_color_override("font_color", Color("aaa28f88"))
		empty.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		layer.add_child(empty)
	if not allies and exists:
		slot.mouse_filter = Control.MOUSE_FILTER_STOP
		slot.gui_input.connect(_select_enemy.bind(index))
	return slot

func _battlefield_mobile(desktop: bool) -> Control:
	if not battle.active and not battle.escaped: return _loot_field(desktop)
	var panel := _panel(_t("battlefield"), Vector2(0, 0)); panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var lanes := VBoxContainer.new(); lanes.size_flags_vertical = Control.SIZE_EXPAND_FILL; lanes.add_theme_constant_override("separation", 5); panel.get_meta("body").add_child(lanes)
	for i in 3:
		var lane := HBoxContainer.new(); lane.size_flags_vertical = Control.SIZE_EXPAND_FILL; lane.add_theme_constant_override("separation", 8)
		lane.add_child(_ally_card(i, desktop))
		var lane_number := Label.new(); lane_number.text = str(i + 1); lane_number.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; lane_number.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; lane_number.custom_minimum_size.x = 28; lane_number.add_theme_font_size_override("font_size", 20); lane_number.add_theme_color_override("font_color", GOLD); lane.add_child(lane_number)
		lane.add_child(_enemy_card(i, desktop)); lanes.add_child(lane)
	return panel

func _loot_field(desktop: bool) -> Control:
	var panel := _panel("DESPOJOS DO COMBATE", Vector2(0, 0)); panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var body: VBoxContainer = panel.get_meta("body")
	var instruction := Label.new(); instruction.text = "Abra cada sacola e escolha o destino. Ouro vai direto para o saldo."; instruction.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; instruction.add_theme_color_override("font_color", Color("decda9")); body.add_child(instruction)
	if reward_summary != "":
		var reward := Label.new(); reward.text = reward_summary; reward.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; reward.add_theme_color_override("font_color", Color("8fc98d")); body.add_child(reward)
	var scroll := ScrollContainer.new(); scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL; scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	var row := HBoxContainer.new(); row.alignment = BoxContainer.ALIGNMENT_CENTER; row.add_theme_constant_override("separation", 12); scroll.add_child(row); body.add_child(scroll)
	if battle.bags.is_empty():
		var empty := Label.new(); empty.text = "✓ TODOS OS DESPOJOS FORAM GUARDADOS"; empty.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; empty.size_flags_horizontal = Control.SIZE_EXPAND_FILL; empty.add_theme_font_size_override("font_size", 20); empty.add_theme_color_override("font_color", Color("8fc98d")); row.add_child(empty)
	for i in battle.bags.size(): row.add_child(_bag_card(i, desktop))
	return panel

func _bag_card(index: int, desktop: bool) -> Control:
	var bag: Dictionary = battle.bags[index]
	var card := PanelContainer.new(); card.custom_minimum_size = Vector2(220 if desktop else 180, 220 if desktop else 175); card.add_theme_stylebox_override("panel", _style(Color("261d14fa"), GOLD, 2, 10))
	var box := VBoxContainer.new(); box.alignment = BoxContainer.ALIGNMENT_CENTER; box.add_theme_constant_override("separation", 7); card.add_child(box)
	var icon := Label.new(); icon.text = "🎒"; icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; icon.add_theme_font_size_override("font_size", 38); box.add_child(icon)
	var title := Label.new(); title.text = "SACOLA DE\n%s" % String(bag.get("enemy", "Inimigo")).to_upper(); title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; box.add_child(title)
	if bool(bag.get("opened", false)):
		var contents := Label.new(); contents.text = _loot_names(bag.get("loot", [])); contents.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; contents.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; contents.add_theme_color_override("font_color", Color("f0d38a")); box.add_child(contents)
		var destinations := HBoxContainer.new(); destinations.alignment = BoxContainer.ALIGNMENT_CENTER
		var backpack := Button.new(); backpack.text = "MOCHILA"; backpack.pressed.connect(_store_bag.bind(index, "backpack")); destinations.add_child(backpack)
		var horse := Button.new(); horse.text = "CAVALO"; horse.pressed.connect(_store_bag.bind(index, "horse")); destinations.add_child(horse); box.add_child(destinations)
	else:
		var open := Button.new(); open.text = "ABRIR"; open.pressed.connect(_open_bag.bind(index)); box.add_child(open)
	return card

func _loot_names(loot: Array) -> String:
	var names: Array[String] = []
	for item in loot: names.append(String(item.get("name", "Item")) if item is Dictionary else String(item))
	return "\n".join(names)

func _ally_card(index: int, desktop: bool) -> Control:
	if index == 0: return _fighter_card(String(hero.name), "HP %d/%d" % [hero.hp, hero.max_hp], "", ALLY, desktop, int(hero.hp), int(hero.max_hp))
	if index == 1:
		if character != null and not character.companions.is_empty():
			var companion: Dictionary = character.companions[0]
			return _fighter_card(String(companion.get("name", "Companion")), "Companion · %d missões" % int(companion.get("missions_left", 0)), "", ALLY, desktop)
		return _fighter_card("POSIÇÃO VAZIA", "Companion indisponível", "", Color("18202aa0"), desktop)
	if character != null and not character.pet.is_empty(): return _fighter_card(String(character.pet.get("name", "Pet")), "Pet solo", "", ALLY, desktop)
	return _fighter_card("POSIÇÃO VAZIA", "Pet indisponível", "", Color("18202aa0"), desktop)

func _enemy_card(index: int, desktop: bool) -> Control:
	if index >= battle.enemies.size(): return _fighter_card("POSIÇÃO VAZIA", "—", "", Color("211b18a0"), desktop)
	var foe := battle.enemies[index]; var rarity := String(foe.get("rarity", "common")); var art := "res://assets/characters/boss_generic.png" if rarity in ["miniboss","rare","boss"] else "res://assets/characters/monster_generic.png"
	var card := _fighter_card(String(foe.name), "HP %d/%d · %s" % [foe.hp, foe.max_hp, rarity.to_upper()], art, ENEMY, desktop, int(foe.hp), int(foe.max_hp)); card.gui_input.connect(_select_enemy.bind(index)); return card

func _fighter_card(title: String, subtitle: String, art: String, color: Color, desktop: bool, current_hp: int = -1, max_hp: int = 1) -> PanelContainer:
	var card := PanelContainer.new(); card.size_flags_horizontal = Control.SIZE_EXPAND_FILL; card.size_flags_vertical = Control.SIZE_EXPAND_FILL; card.custom_minimum_size = Vector2(0, 105 if desktop else 88); card.add_theme_stylebox_override("panel", _style(color, GOLD, 1, 8))
	var row := HBoxContainer.new(); row.add_theme_constant_override("separation", 6); card.add_child(row)
	if art != "" and ResourceLoader.exists(art):
		var sprite := TextureRect.new(); sprite.texture = load(art); sprite.custom_minimum_size = Vector2(110 if desktop else 70, 0); sprite.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; sprite.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; sprite.mouse_filter = Control.MOUSE_FILTER_IGNORE; row.add_child(sprite)
	var box := VBoxContainer.new(); box.alignment = BoxContainer.ALIGNMENT_CENTER; box.size_flags_horizontal = Control.SIZE_EXPAND_FILL; var name_label := Label.new(); name_label.text = title.to_upper(); name_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; name_label.add_theme_font_size_override("font_size", 14 if desktop else 11); var sub := Label.new(); sub.text = subtitle; sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; sub.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; sub.add_theme_font_size_override("font_size", 12 if desktop else 10); box.add_child(name_label); box.add_child(sub)
	if current_hp >= 0:
		var hp_bar := ProgressBar.new(); hp_bar.min_value = 0; hp_bar.max_value = maxi(1, max_hp); hp_bar.value = current_hp; hp_bar.show_percentage = false; hp_bar.custom_minimum_size = Vector2(110, 9); hp_bar.add_theme_stylebox_override("background", _style(Color("241414"), Color("3a2525"), 0, 4)); hp_bar.add_theme_stylebox_override("fill", _style(Color("a62f35"), Color("d56a6a"), 0, 4)); box.add_child(hp_bar)
	row.add_child(box); return card

func _turn_order(minimum: Vector2) -> Control:
	var panel := _panel(_t("turn_order"), minimum); var row := HBoxContainer.new(); row.alignment = BoxContainer.ALIGNMENT_CENTER
	var names := [String(hero.name)]
	if character != null and not character.companions.is_empty(): names.append(String(character.companions[0].get("name", "Companion")))
	if character != null and not character.pet.is_empty(): names.append(String(character.pet.get("name", "Pet")))
	for foe in battle.enemies: names.append(String(foe.name))
	for i in mini(6, names.size()): var badge := Label.new(); badge.text = "%d\n%s" % [i + 1, names[i]]; badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; badge.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; badge.custom_minimum_size.x = 62; badge.add_theme_font_size_override("font_size", 10); row.add_child(badge)
	panel.get_meta("body").add_child(row); return panel

func _inventory_panel(minimum: Vector2) -> Control:
	var panel := _panel(_t("inventory"), minimum); var body: VBoxContainer = panel.get_meta("body"); _add_text(body, "💰 Ouro  %d" % int(hero.get("gold", 0)), 13); _add_text(body, "🎒 Mochila  %d/%d" % [hero.backpack.size(), hero.backpack_capacity], 13); _add_text(body, "🐎 Cavalo  %d/%d" % [hero.horse.size(), hero.horse_capacity], 13); _add_text(body, "🧪 Cinto rápido  %d" % hero.belt.size(), 13); _add_text(body, "⚔ %s" % hero.weapon, 12)
	if not hero.belt.is_empty(): _add_text(body, _inventory_names(hero.belt, 4), 10)
	if not hero.horse.is_empty(): _add_text(body, "", 4); _add_text(body, "NO CAVALO:", 11); _add_text(body, _inventory_names(hero.horse, 4), 10)
	if not battle.bags.is_empty(): _add_text(body, "", 5); _add_text(body, "SACOLAS: %d" % battle.bags.size(), 13); _add_text(body, "Abra ou colete após a vitória.", 10)
	return panel

func _inventory_names(items: Array, limit: int) -> String:
	var names: Array[String] = []
	for i in mini(limit, items.size()): names.append("• " + (String(items[i].get("name", "Item")) if items[i] is Dictionary else String(items[i])))
	return "\n".join(names)

func _log_panel(minimum: Vector2) -> Control:
	var panel := _panel(_t("combat_log"), minimum); var log := RichTextLabel.new(); log.bbcode_enabled = true; log.size_flags_vertical = Control.SIZE_EXPAND_FILL; log.scroll_following = true; log.add_theme_font_size_override("normal_font_size", 11)
	for text in messages.slice(maxi(0, messages.size() - 10)): log.append_text("• %s\n" % text)
	panel.get_meta("body").add_child(log); return panel

func _actions_panel(minimum: Vector2) -> Control:
	var panel := _panel(_t("actions") if battle.active else ("RETIRADA" if battle.escaped else "PÓS-COMBATE"), minimum); var body: VBoxContainer = panel.get_meta("body")
	if battle.active:
		if item_picker:
			if hero.belt.is_empty(): _add_text(body, "Cinto rápido vazio.", 12, HORIZONTAL_ALIGNMENT_CENTER)
			for index in hero.belt.size():
				var item: Variant = hero.belt[index]
				_action(body, "🧪 " + (String(item.get("name", "Consumível")) if item is Dictionary else String(item)), _use_belt_item.bind(index), false)
			_action(body, "↩ VOLTAR", _close_item_picker, false)
		else:
			_action(body, "⚔ " + _t("attack"), _attack, false); _action(body, "✦ " + _t("magic"), _focus_skills, false); _action(body, "🧪 " + _t("item"), _potion, hero.belt.is_empty()); _action(body, "🛡 " + _t("defend"), _defend, false); _action(body, "🏃 " + _t("escape"), _escape, false)
	elif battle.escaped:
		_action(body, "🐎 " + _t("horse"), _horse, false); _action(body, "↻ " + _t("return"), _return_encounter, false); _action(body, "⌂ " + _t("leave"), _back, false)
	else:
		if pending_prologue == "vampire":
			_action(body, "🩸 ACEITAR LINHAGEM", _accept_vampire, false)
			_action(body, "✕ RECUSAR CHAMADO", _reject_vampire, false)
		_action(body, "🎒 " + _t("bags"), _open_bags, battle.bags.is_empty()); _action(body, "✓ " + _t("collect"), _collect_all, battle.bags.is_empty()); _action(body, "⚔ " + _t("hunt"), _new_hunt, false); _action(body, "⌂ " + _t("world"), _back, false)
	return panel

func _mobile_actions() -> Control:
	var grid := GridContainer.new(); grid.columns = 3
	var entries := []
	if battle.active and item_picker:
		for index in hero.belt.size():
			var item: Variant = hero.belt[index]
			entries.append([(String(item.get("name", "ITEM")) if item is Dictionary else String(item)), _use_belt_item.bind(index)])
		entries.append(["VOLTAR", _close_item_picker])
	else:
		entries = [[_t("attack"),_attack],[_t("item"),_potion],[_t("defend"),_defend],[_t("escape"),_escape],[_t("magic"),_focus_skills],[_t("world"),_back]] if battle.active else ([ [_t("horse"),_horse],[_t("return"),_return_encounter],[_t("leave"),_back] ] if battle.escaped else [[_t("bags"),_open_bags],[_t("collect"),_collect_all],[_t("hunt"),_new_hunt],[_t("world"),_back]])
	if not battle.active and not battle.escaped and pending_prologue == "vampire": entries.push_front(["ACEITAR SANGUE", _accept_vampire]); entries.push_front(["RECUSAR", _reject_vampire])
	for entry in entries:
		var button := Button.new(); button.text = entry[0]; button.custom_minimum_size.y = 45; button.size_flags_horizontal = Control.SIZE_EXPAND_FILL; button.pressed.connect(entry[1]); grid.add_child(button)
	return grid

func _fill_skills(container: HBoxContainer) -> void:
	for skill in class_skills:
		var button := Button.new(); button.custom_minimum_size = Vector2(185, 82); button.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; var cd := int(battle.skill_cooldowns.get(String(skill.get("k", "")), 0)); button.text = "%s\n%s · C%d · P%d · CD%d%s" % [skill.get("k", "Habilidade"), String(skill.get("dt", "fisico")).to_upper(), int(skill.get("cost", 0)), int(skill.get("cast", 0)), int(skill.get("cd", 0)), " · AGUARDE %d" % cd if cd > 0 else ""]; button.tooltip_text = String(skill.get("desc", "")); button.disabled = not battle.active or cd > 0; button.pressed.connect(_use_skill.bind(skill)); container.add_child(button)

func _panel(title: String, minimum: Vector2) -> PanelContainer:
	var panel := PanelContainer.new(); panel.custom_minimum_size = minimum; panel.add_theme_stylebox_override("panel", _style(PANEL, BRONZE, 1, 7)); var box := VBoxContainer.new(); box.add_theme_constant_override("separation", 3); var heading := Label.new(); heading.text = title; heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; heading.add_theme_color_override("font_color", Color("decda9")); heading.add_theme_font_size_override("font_size", 14); box.add_child(heading); var body := VBoxContainer.new(); body.name = "Body"; body.size_flags_vertical = Control.SIZE_EXPAND_FILL; box.add_child(body); panel.add_child(box); panel.set_meta("body", body); return panel

func _style(color: Color, border: Color, width: int, radius: int) -> StyleBoxFlat:
	var style := StyleBoxFlat.new(); style.bg_color = color; style.border_color = border; style.set_border_width_all(width); style.set_corner_radius_all(radius); style.content_margin_left = 6; style.content_margin_right = 6; style.content_margin_top = 4; style.content_margin_bottom = 4; return style

func _add_text(parent: Control, text: String, font_size: int, alignment := HORIZONTAL_ALIGNMENT_LEFT) -> void:
	var label := Label.new(); label.text = text; label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; label.horizontal_alignment = alignment; label.add_theme_font_size_override("font_size", font_size); parent.add_child(label)

func _t(key: String) -> String:
	return String(TEXT.get(world.locale, TEXT.pt).get(key, key))

func _toggle_locale() -> void:
	world.toggle_locale()
	if character != null:
		character.locale = world.locale
		Roster.save_character(GameState.selected_slot, character)
	_build()

func _action(parent: Control, text: String, callback: Callable, disabled: bool) -> void:
	var button := Button.new(); button.text = text; button.size_flags_vertical = Control.SIZE_EXPAND_FILL; button.disabled = disabled; button.pressed.connect(callback); parent.add_child(button)

func _attack() -> void:
	if not dice_playing: battle.attack(selected)
func _potion() -> void:
	if dice_playing: return
	item_picker = true
	_build()

func _close_item_picker() -> void:
	item_picker = false
	_build()

func _use_belt_item(index: int) -> void:
	if dice_playing: return
	if battle.use_quick_item(index):
		item_picker = false
		_save_inventory()
		_build()
func _escape() -> void:
	if not dice_playing: battle.escape()
func _horse() -> void:
	if character == null or battle.active: return
	var horse_index := -1
	for index in hero.horse.size():
		var candidate: Variant = hero.horse[index]
		if candidate is Dictionary and String(candidate.get("category", "")) == "weapon" and character.can_equip(candidate).get("ok", false):
			horse_index = index
			break
	if horse_index < 0:
		_on_message("Não há arma compatível no cavalo.")
		return
	var next_weapon: Dictionary = hero.horse[horse_index]
	var current_weapon: Dictionary = character.equipment.get("arma", {})
	hero.horse.remove_at(horse_index)
	if not current_weapon.is_empty(): hero.horse.append(current_weapon)
	character.equipment["arma"] = next_weapon
	character.horse_bag = hero.horse.duplicate(true)
	hero.weapon = String(next_weapon.get("name", "Arma")); hero.weapon_tag = "silver" if "Prata" in String(hero.weapon) else "normal"
	hero.attack_style = _combat_style(next_weapon, character.class_data())
	var stats := character.derived(); hero.damage_min = int(stats.min); hero.damage_max = int(stats.max); hero.defense = int(stats.def)
	Roster.save_character(GameState.selected_slot, character)
	_on_message("Equipado pelo cavalo: %s." % hero.weapon)
	_build()
func _back() -> void: GameState.open_tab("mundo")
func _new_hunt() -> void: GameState.open_hunts(GameState.selected_kingdom)
func _return_encounter() -> void: battle.return_to_encounter(); _build()
func _focus_skills() -> void: _on_message("Escolha uma das habilidades exibidas na barra inferior.")
func _defend() -> void:
	if not dice_playing: battle.defend()

func _open_bags() -> void:
	for bag in battle.bags: bag.opened = true
	_on_message("Todas as sacolas foram abertas."); _build()

func _open_bag(index: int) -> void:
	if index >= 0 and index < battle.bags.size(): battle.bags[index].opened = true
	_build()

func _store_bag(index: int, destination: String) -> void:
	if index < 0 or index >= battle.bags.size(): return
	var bag: Dictionary = battle.bags[index]; bag.opened = true
	var destination_items: Array = hero[destination]
	var capacity := int(hero[destination + "_capacity"])
	var non_gold := 0
	for loot in bag.loot:
		if not _is_gold(loot): non_gold += 1
	if destination_items.size() + non_gold > capacity:
		_on_message("Sem espaço no %s para esta sacola." % ("cavalo" if destination == "horse" else "mochila")); return
	for loot in bag.loot:
		if _is_gold(loot): hero.gold = int(hero.get("gold", 0)) + _gold_amount(loot)
		else: destination_items.append(_loot_to_item(loot))
	hero[destination] = destination_items; battle.bags.remove_at(index); _save_inventory(); _on_message("Sacola guardada no %s e salva no personagem." % ("cavalo" if destination == "horse" else "mochila")); _build()

func _is_gold(loot: Variant) -> bool: return loot is String and String(loot).to_lower().ends_with(" ouro")
func _gold_amount(loot: Variant) -> int: return int(String(loot).split(" ")[0])
func _loot_to_item(loot: Variant) -> Dictionary:
	if loot is Dictionary: return loot.duplicate(true)
	var name := String(loot); return {"id":name.to_lower().replace(" ", "_"),"name":name,"kind":"loot","rarity":"Exótico" if name == "Sangue Real" else "Comum"}

func _save_inventory() -> void:
	var character := Roster.load_character(GameState.selected_slot)
	if character == null: return
	character.bag = hero.backpack.duplicate(true); character.bag_capacity = int(hero.backpack_capacity); character.quick_belt = hero.belt.duplicate(true); character.horse_bag = hero.horse.duplicate(true); character.horse_capacity = int(hero.horse_capacity); character.gold = int(hero.get("gold", character.gold)); character.hp = int(hero.hp); character.res = int(hero.get("res", character.res)); character.morale = int(hero.morale)
	var clue: String = RPG.check_hidden_prologue(character, String(contract.get("fam", "")), String(contract.get("kid", "")))
	if clue != "":
		pending_prologue = "vampire" if bool(character.world_flags.get("royal_blood_awakened", false)) and character.lineage == "" else "midnight"
		_on_message(clue)
	Roster.save_character(GameState.selected_slot, character)

func _accept_vampire() -> void:
	var saved := Roster.load_character(GameState.selected_slot)
	if saved == null: return
	RPG.accept_vampire_lineage(saved); saved.world_flags["royal_blood_resolved"] = true
	Roster.save_character(GameState.selected_slot, saved); character = saved; pending_prologue = ""
	_on_message("A Linhagem Vampiro despertou. Sua raça original foi preservada."); _build()

func _reject_vampire() -> void:
	var saved := Roster.load_character(GameState.selected_slot)
	if saved == null: return
	saved.world_flags["royal_blood_resolved"] = true; saved.world_flags["royal_blood_refused"] = true
	Roster.save_character(GameState.selected_slot, saved); character = saved; pending_prologue = ""
	_on_message("O chamado foi recusado. O Sangue Real permanece em sua carga."); _build()

func _collect_all() -> void:
	for bag in battle.bags: bag.opened = true
	var index := battle.bags.size() - 1
	while index >= 0:
		var bag: Dictionary = battle.bags[index]; var needed := 0
		for loot in bag.loot:
			if not _is_gold(loot): needed += 1
		var destination := "backpack" if hero.backpack.size() + needed <= int(hero.backpack_capacity) else "horse"
		if destination == "horse" and hero.horse.size() + needed > int(hero.horse_capacity): index -= 1; continue
		for loot in bag.loot:
			if _is_gold(loot): hero.gold = int(hero.get("gold", 0)) + _gold_amount(loot)
			else: hero[destination].append(_loot_to_item(loot))
		battle.bags.remove_at(index); index -= 1
	_save_inventory(); _on_message("Coleta concluída e salva. Itens sem espaço permanecem como sacolas."); _build()

func _use_skill(skill: Dictionary) -> void:
	if dice_playing: return
	var result := battle.use_skill(skill, selected)
	if not result.is_empty(): _show_effect(skill)

func _show_effect(skill: Dictionary) -> void:
	if effects == null: return
	var label := Label.new(); var type := String(skill.get("dt", "fisico")); var colors := {"fisico":Color("f0c36a"),"arcano":Color("a98cff"),"fogo":Color("ff6b35"),"gelo":Color("71cfff"),"sagrado":Color("fff1a8"),"necro":Color("b26dd7"),"natureza":Color("73c66b"),"raio":Color("79e7ff")}; label.text = "✦ %s ✦" % String(skill.get("k", "Habilidade")).to_upper(); label.add_theme_font_size_override("font_size", 36 if last_layout == "desktop" else 24); label.add_theme_color_override("font_color", colors.get(type, Color.WHITE)); label.add_theme_color_override("font_shadow_color", Color.BLACK); label.add_theme_constant_override("shadow_offset_x", 3); label.add_theme_constant_override("shadow_offset_y", 3); effects.add_child(label); var tween := create_tween(); tween.tween_interval(0.1); tween.tween_property(label, "scale", Vector2(1.15,1.15), 0.18); tween.tween_interval(0.45); tween.tween_property(label, "modulate:a", 0.0, 0.25); tween.tween_callback(label.queue_free)

func _select_enemy(event: InputEvent, index: int) -> void:
	if dice_playing: return
	if event is InputEventMouseButton and event.pressed: selected = index; _on_message("Alvo selecionado: %s." % battle.enemies[index].name)

func _select_enemy_from_board(index: int) -> void:
	if dice_playing: return
	if index < 0 or index >= battle.enemies.size(): return
	selected = index
	_on_message("Alvo selecionado: %s." % battle.enemies[index].name)
	_build()

func _on_battle_finished(victory: bool) -> void:
	if mission_resolved or character == null or battle.escaped: return
	mission_resolved = true; character.hp = int(hero.hp); character.res = int(hero.get("res", character.res)); character.quick_belt = hero.belt.duplicate(true); character.morale = int(hero.morale)
	if victory:
		var result: Dictionary = RPG.complete_contract(character, contract if not contract.is_empty() else {"id":"expedicao","xpMul":1.0,"goldMul":1.0}, mission_level, mission_enemy_count, mission_had_miniboss)
		reward_summary = "+%d XP · +%d ouro%s" % [result.xp, result.gold, " · NÍVEL %d!" % result.new_level if result.leveled else ""]
	else:
		var result: Dictionary = RPG.register_defeat(character); reward_summary = "Derrota · %d ouro perdido" % result.gold_lost
	hero.gold = character.gold; hero.morale = character.morale; hero.hp = character.hp; Roster.save_character(GameState.selected_slot, character)
	if dice_playing or not dice_queue.is_empty(): pending_rebuild = true
	else: _build()

func _on_message(text: String) -> void:
	messages.append(text)
	if messages.size() > 40: messages.pop_front()

func _on_changed(_snapshot: Dictionary) -> void:
	selected = clampi(selected, 0, maxi(0, battle.enemies.size() - 1))
	if dice_playing or not dice_queue.is_empty(): pending_rebuild = true
	else: _build()

func _queue_dice(event: Dictionary) -> void:
	dice_queue.append(event)
	if not dice_playing: _play_dice_queue()

func _play_dice_queue() -> void:
	if dice_overlay == null and auto_board == null: return
	dice_playing = true
	while not dice_queue.is_empty():
		var event: Dictionary = dice_queue.pop_front()
		if auto_board != null and is_instance_valid(auto_board):
			await auto_board.roll_d20(event)
		else:
			await dice_overlay.play(event)
	dice_playing = false
	if pending_rebuild:
		pending_rebuild = false
		_build()
