extends Control

var world := WorldSystems.new()
var battle := BattleEngine.new()
var hero := {"name":"Ayla","hp":95,"max_hp":95,"morale":100,"defense":3,"damage_min":9,"damage_max":17,"crit_threshold":16,"weapon":"Espada comum","weapon_tag":"normal","belt":["health_potion","health_potion"],"backpack":["Medalha Midnight"],"backpack_capacity":8,"horse":["Espada de Prata"],"horse_capacity":10,"wisdom":6,"intelligence":5}
var clock_label: Label
var status_label: Label
var ally_column: VBoxContainer
var enemy_column: VBoxContainer
var bag_row: HBoxContainer
var log_label: RichTextLabel
var attack_button: Button
var escape_button: Button
var horse_button: Button
var return_button: Button
var potion_button: Button
var selected := 0
var class_skills: Array = []
var ability_row: HBoxContainer
var effect_layer: CenterContainer

func _ready() -> void:
	load_selected_hero()
	build_ui()
	battle.message.connect(_on_message)
	battle.changed.connect(_on_changed)
	start_hidden_encounter()

func load_selected_hero() -> void:
	var character := Roster.load_character(GameState.selected_slot)
	if character == null:
		return
	var stats: Dictionary = character.derived()
	var weapon: Dictionary = character.equipment.get("arma", {})
	hero.name = character.name
	hero.hp = character.hp
	hero.max_hp = int(stats.get("hp", character.hp))
	hero.morale = character.morale
	hero.defense = int(stats.get("def", 0))
	hero.damage_min = int(stats.get("min", 1))
	hero.damage_max = int(stats.get("max", 2))
	hero.crit_threshold = clampi(21 - int(round(float(stats.get("crit", 5)) / 5.0)), 12, 20)
	hero.weapon = String(weapon.get("name", "Sem arma"))
	hero.weapon_tag = "silver" if "Prata" in String(hero.weapon) else "normal"
	hero.belt = []
	for item in character.bag:
		if String(item.get("id", "")) == "pot_hp": hero.belt.append("health_potion")
	hero.wisdom = int(character.attr.get("SAB", 2))
	hero.intelligence = int(character.attr.get("INT", 2))
	class_skills = character.class_data().get("skills", []).duplicate(true)

func build_ui() -> void:
	var background := ColorRect.new()
	background.color = Color("161018")
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(background)
	effect_layer = CenterContainer.new(); effect_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE; effect_layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); add_child(effect_layer)
	var root := VBoxContainer.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 18)
	root.add_theme_constant_override("separation", 10)
	add_child(root)
	var header := HBoxContainer.new()
	var title := Label.new(); title.text = "RUPTERYA · MESA DE BATALHA"; title.add_theme_font_size_override("font_size", 24); title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	clock_label = Label.new()
	var locale_button := Button.new(); locale_button.text = "PT / EN"; locale_button.pressed.connect(_toggle_locale)
	header.add_child(title); header.add_child(clock_label); header.add_child(locale_button); root.add_child(header)
	var board := VBoxContainer.new(); board.custom_minimum_size = Vector2(0, 500)
	var board_panel := PanelContainer.new(); board_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var style := StyleBoxFlat.new(); style.bg_color = Color("412329"); style.border_color = Color("b18a51"); style.set_border_width_all(3); style.set_corner_radius_all(22)
	board_panel.add_theme_stylebox_override("panel", style); board_panel.add_child(board); root.add_child(board_panel)
	var headings := HBoxContainer.new()
	var ally_title := Label.new(); ally_title.text = "ALIADOS"; ally_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; ally_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var enemy_title := Label.new(); enemy_title.text = "INIMIGOS"; enemy_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; enemy_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	headings.add_child(ally_title); headings.add_child(enemy_title); board.add_child(headings)
	var battlefield := HBoxContainer.new(); battlefield.size_flags_vertical = Control.SIZE_EXPAND_FILL; battlefield.add_theme_constant_override("separation", 20)
	ally_column = VBoxContainer.new(); ally_column.alignment = BoxContainer.ALIGNMENT_CENTER; ally_column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ally_column.add_child(make_card("⚔ " + String(hero.name).to_upper(), "Seu personagem", Color("356061")))
	ally_column.add_child(make_card("🛡 EDRIC", "Companion · 4 missões", Color("365268")))
	ally_column.add_child(make_card("◆ CORVO NEGRO", "Pet solo · percepção", Color("373849")))
	var versus := Label.new(); versus.text = "VS"; versus.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; versus.add_theme_font_size_override("font_size", 28); versus.add_theme_color_override("font_color", Color("d6ad62"))
	enemy_column = VBoxContainer.new(); enemy_column.alignment = BoxContainer.ALIGNMENT_CENTER; enemy_column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	battlefield.add_child(ally_column); battlefield.add_child(versus); battlefield.add_child(enemy_column); board.add_child(battlefield)
	bag_row = HBoxContainer.new(); bag_row.alignment = BoxContainer.ALIGNMENT_CENTER; board.add_child(bag_row)
	status_label = Label.new(); status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; root.add_child(status_label)
	var actions := HBoxContainer.new(); actions.alignment = BoxContainer.ALIGNMENT_CENTER
	attack_button = make_button("ATACAR", _attack); potion_button = make_button("POÇÃO", _potion); escape_button = make_button("FUGIR", _escape); horse_button = make_button("CAVALO", _horse); return_button = make_button("VOLTAR", _return)
	var advance_button := make_button("+4 HORAS", _advance_time)
	var back_button := make_button("VOLTAR AO MUNDO", _back_to_world)
	for button in [attack_button, potion_button, escape_button, horse_button, return_button, advance_button, back_button]: actions.add_child(button)
	root.add_child(actions)
	var ability_scroll := ScrollContainer.new(); ability_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO; ability_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; ability_scroll.custom_minimum_size.y = 92
	ability_row = HBoxContainer.new(); ability_row.add_theme_constant_override("separation", 8); ability_scroll.add_child(ability_row); root.add_child(ability_scroll)
	build_ability_buttons()
	log_label = RichTextLabel.new(); log_label.bbcode_enabled = true; log_label.custom_minimum_size = Vector2(0, 190); log_label.scroll_following = true; root.add_child(log_label)

func make_button(label_text: String, callback: Callable) -> Button:
	var button := Button.new(); button.text = label_text; button.custom_minimum_size = Vector2(120, 48); button.pressed.connect(callback); return button

func make_card(card_title: String, subtitle: String, color: Color, texture_path: String = "") -> PanelContainer:
	var panel := PanelContainer.new(); panel.custom_minimum_size = Vector2(185, 108); panel.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var style := StyleBoxFlat.new(); style.bg_color = color; style.border_color = Color("dcc79b"); style.set_border_width_all(2); style.set_corner_radius_all(12); panel.add_theme_stylebox_override("panel", style)
	var box := VBoxContainer.new(); box.alignment = BoxContainer.ALIGNMENT_CENTER
	if texture_path != "" and ResourceLoader.exists(texture_path):
		var portrait := TextureRect.new(); portrait.texture = load(texture_path); portrait.custom_minimum_size = Vector2(150, 78); portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; portrait.mouse_filter = Control.MOUSE_FILTER_IGNORE; box.add_child(portrait)
	var name_label := Label.new(); name_label.text = card_title; name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; name_label.add_theme_font_size_override("font_size", 18)
	var sub_label := Label.new(); sub_label.text = subtitle; sub_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; sub_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(name_label); box.add_child(sub_label); panel.add_child(box); return panel

func build_ability_buttons() -> void:
	if class_skills.is_empty():
		class_skills = [
			{"k":"Golpe Preciso","mul":1.25,"dt":"fisico","cast":0,"cd":1,"cost":0,"target":"SINGLE_ENEMY","desc":"Ataque físico concentrado."},
			{"k":"Explosão Arcana","mul":1.55,"dt":"arcano","cast":1,"cd":3,"cost":15,"target":"SINGLE_ENEMY","desc":"Magia preparada de alto impacto."}
		]
	for skill in class_skills:
		var button := Button.new()
		button.custom_minimum_size = Vector2(215, 78)
		button.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		button.text = "%s\n%s · Custo %d · Prep %d · CD %d" % [skill.get("k", "Habilidade"), String(skill.get("dt", "fisico")).to_upper(), int(skill.get("cost", 0)), int(skill.get("cast", 0)), int(skill.get("cd", 0))]
		button.tooltip_text = String(skill.get("desc", ""))
		button.pressed.connect(_use_skill.bind(skill))
		ability_row.add_child(button)

func _use_skill(skill: Dictionary) -> void:
	var result := battle.use_skill(skill, selected)
	if not result.is_empty(): show_ability_effect(skill)

func show_ability_effect(skill: Dictionary) -> void:
	var label := Label.new(); var damage_type := String(skill.get("dt", "fisico"))
	var colors := {"fisico":Color("f0c36a"),"arcano":Color("a98cff"),"fogo":Color("ff6b35"),"gelo":Color("71cfff"),"sagrado":Color("fff1a8"),"necro":Color("b26dd7"),"natureza":Color("73c66b"),"raio":Color("79e7ff")}
	label.text = "✦ %s ✦" % String(skill.get("k", "Habilidade")).to_upper(); label.add_theme_font_size_override("font_size", 34); label.add_theme_color_override("font_color", colors.get(damage_type, Color.WHITE)); label.add_theme_color_override("font_shadow_color", Color.BLACK); label.add_theme_constant_override("shadow_offset_x", 3); label.add_theme_constant_override("shadow_offset_y", 3)
	effect_layer.add_child(label); label.modulate.a = 0.0
	var tween := create_tween(); tween.tween_property(label, "modulate:a", 1.0, 0.16); tween.tween_interval(0.55); tween.tween_property(label, "modulate:a", 0.0, 0.28); tween.tween_callback(label.queue_free)

func start_hidden_encounter() -> void:
	battle.begin(hero, world.roll_hidden_encounter(4))
	log_label.append_text("[color=#c8aa78]A missão não revelou o encontro antecipadamente.[/color]\n")
	refresh()

func _attack() -> void: battle.attack(selected)
func _escape() -> void: battle.escape()
func _potion() -> void: battle.use_quick_item("health_potion")
func _horse() -> void: battle.swap_weapon_with_horse()
func _return() -> void: battle.return_to_encounter(); refresh()
func _advance_time() -> void:
	var clue := world.advance_time(240, hero.backpack, "fioravelle")
	if clue != "": _on_message(clue)
	refresh()
func _toggle_locale() -> void: world.toggle_locale(); refresh()
func _back_to_world() -> void: GameState.open_tab("mundo")
func _on_message(text: String) -> void: log_label.append_text("• %s\n" % text)
func _on_changed(_snapshot: Dictionary) -> void: refresh()

func refresh() -> void:
	clock_label.text = "%s · %s" % [world.clock_text(), world.text_for("night") if world.is_night() else world.text_for("day")]
	attack_button.text = world.text_for("attack"); escape_button.text = world.text_for("escape"); horse_button.text = world.text_for("horse"); return_button.text = world.text_for("return")
	attack_button.disabled = not battle.active; escape_button.disabled = not battle.active; potion_button.disabled = not battle.active; horse_button.disabled = battle.active; return_button.visible = battle.escaped
	status_label.text = "HP %d/%d · Moral %d · Arma: %s · Cinto: %d · Cavalo: %d/%d · Edric: %d missões" % [hero.hp, hero.max_hp, hero.morale, hero.weapon, hero.belt.size(), hero.horse.size(), hero.horse_capacity, world.companions[0].missions_left if not world.companions.is_empty() else 0]
	for child in enemy_column.get_children(): child.queue_free()
	for i in battle.enemies.size():
		var foe := battle.enemies[i]; var rarity := String(foe.rarity); var marker := "★ " if rarity == "miniboss" else ("✦ " if rarity == "rare" else "")
		var art_path := "res://assets/characters/boss_generic.png" if rarity in ["miniboss", "rare", "boss"] else "res://assets/characters/monster_generic.png"
		var card := make_card(marker + String(foe.name), "HP %d/%d\n%s" % [foe.hp, foe.max_hp, rarity.to_upper()], Color("702f3c") if rarity != "common" else Color("553138"), art_path); card.gui_input.connect(_select_enemy.bind(i)); enemy_column.add_child(card)
	for button in ability_row.get_children():
		button.disabled = not battle.active
	if battle.enemies.is_empty():
		var cleared := Label.new(); cleared.text = "CAMPO LIMPO"; cleared.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; cleared.add_theme_color_override("font_color", Color("9fc6a0")); enemy_column.add_child(cleared)
	for child in bag_row.get_children(): child.queue_free()
	for i in battle.bags.size():
		var bag := battle.bags[i]; var button := Button.new(); button.text = "SACOLA · %s" % bag.enemy; button.disabled = battle.active; button.pressed.connect(_open_bag.bind(i)); bag_row.add_child(button)

func _select_enemy(event: InputEvent, index: int) -> void:
	if event is InputEventMouseButton and event.pressed: selected = index; _on_message("Alvo: %s." % battle.enemies[index].name)
func _open_bag(index: int) -> void:
	var bag := battle.open_bag(index)
	if bag.is_empty(): return
	_on_message("Sacola de %s: %s." % [bag.enemy, ", ".join(bag.loot)])
	if not battle.store_bag(index, "backpack"): battle.store_bag(index, "horse")
