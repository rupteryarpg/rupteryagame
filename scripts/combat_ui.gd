extends Control

const W := 540.0
const TOP_H := 56.0
const ENEMY_H := 300.0
const HERO_H := 120.0
const LOG_H := 60.0
const HAND_H := 300.0
const FOOT_H := 124.0

const DAMAGE_COLORS := {
	"fisico": Color("8e969d"), "fogo": Color("e87932"), "gelo": Color("4fa8d8"),
	"natureza": Color("55a868"), "arcano": Color("8b5fc7"),
	"sagrado": Color("d6ad4b"), "necro": Color("54245f")
}

const FAMILY_NAMES := {
	"humano": "Humanoide", "besta": "Besta", "goblin": "Goblin",
	"morto-vivo": "Morto-vivo", "demonio": "Demônio", "construto": "Construto",
	"espirito": "Espírito", "aberracao": "Aberração", "vampiro": "Vampiro"
}

var battle: Combat
var hero: Character
var board: Control
var enemy_zone: GridContainer
var hero_zone: PanelContainer
var chronicle: Button
var hand_zone: Control
var footer: HBoxContainer
var history: Array[String] = []
var enemy_cards: Dictionary = {}
var last_enemy_hp: Dictionary = {}
var last_hero_hp := 0
var defeated_shown: Dictionary = {}


func _ready() -> void:
	UIFactory.add_fantasy_background(self)
	hero = Roster.load_character(GameState.selected_slot)
	if hero == null or GameState.selected_contract == "":
		GameState.open_slots()
		return
	_build_board()
	battle = Combat.new()
	battle.log_line.connect(_on_log)
	battle.battle_ended.connect(_on_end)
	battle.start(hero, GameState.selected_contract)
	last_hero_hp = hero.hp
	for i in battle.foes.size(): last_enemy_hp[i] = int(battle.foes[i]["hp"])
	_refresh()


func _build_board() -> void:
	# O projeto trabalha internamente em 1080×1920 e é exibido em 540×960.
	# A mesa usa coordenadas mobile e esta camada converte para a resolução lógica.
	board = Control.new()
	board.name = "BattleBoard540x960"
	board.size = Vector2(W, 960)
	board.scale = Vector2(2, 2)
	add_child(board)
	var top := PanelContainer.new()
	_place(top, 0, TOP_H)
	top.add_theme_stylebox_override("panel", UIFactory.card_style(Color("0b1013ee"), Color("73552f")))
	board.add_child(top)
	var top_row := HBoxContainer.new(); top.add_child(top_row)
	var back := Button.new(); back.text = "‹"; back.custom_minimum_size.x = 46; back.add_theme_font_size_override("font_size", 13); back.pressed.connect(_retreat); top_row.add_child(back)
	var contract_name := Label.new(); contract_name.name = "Contract"; contract_name.add_theme_font_size_override("font_size", 13); contract_name.size_flags_horizontal = Control.SIZE_EXPAND_FILL; top_row.add_child(contract_name)
	var turn := Label.new(); turn.name = "Turn"; turn.add_theme_font_size_override("font_size", 13); turn.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; top_row.add_child(turn)

	var enemy_panel := PanelContainer.new()
	_place(enemy_panel, TOP_H, ENEMY_H)
	enemy_panel.add_theme_stylebox_override("panel", UIFactory.card_style(Color("090d10aa"), Color("403226")))
	board.add_child(enemy_panel)
	enemy_zone = GridContainer.new(); enemy_zone.columns = 2; enemy_zone.add_theme_constant_override("h_separation", 6); enemy_zone.add_theme_constant_override("v_separation", 6); enemy_panel.add_child(enemy_zone)

	hero_zone = PanelContainer.new()
	_place(hero_zone, TOP_H + ENEMY_H, HERO_H)
	board.add_child(hero_zone)

	chronicle = Button.new()
	_place(chronicle, TOP_H + ENEMY_H + HERO_H, LOG_H)
	chronicle.alignment = HORIZONTAL_ALIGNMENT_LEFT
	chronicle.add_theme_font_size_override("font_size", 10)
	chronicle.add_theme_stylebox_override("normal", UIFactory.card_style(Color("080c0ecc"), Color("315f5d")))
	chronicle.pressed.connect(_show_history)
	board.add_child(chronicle)

	hand_zone = Control.new()
	_place(hand_zone, TOP_H + ENEMY_H + HERO_H + LOG_H, HAND_H)
	board.add_child(hand_zone)

	var foot_panel := PanelContainer.new()
	_place(foot_panel, TOP_H + ENEMY_H + HERO_H + LOG_H + HAND_H, FOOT_H)
	foot_panel.add_theme_stylebox_override("panel", UIFactory.card_style(Color("0b1013ee"), Color("73552f")))
	board.add_child(foot_panel)
	footer = HBoxContainer.new(); footer.add_theme_constant_override("separation", 6); foot_panel.add_child(footer)


func _place(node: Control, y: float, height: float) -> void:
	node.position = Vector2(0, y)
	node.size = Vector2(W, height)
	node.custom_minimum_size = Vector2(W, height)


func _on_log(kind: String, text: String) -> void:
	history.append(text)
	if history.size() > 100: history.pop_front()
	if battle != null:
		_feedback_from_state(kind, text)


func _feedback_from_state(kind: String, text: String) -> void:
	for i in battle.foes.size():
		var hp := int(battle.foes[i]["hp"])
		var before := int(last_enemy_hp.get(i, hp))
		if hp < before and enemy_cards.has(i):
			_float_feedback(enemy_cards[i], str(before - hp), "crítico" in text)
			_shake(enemy_cards[i])
		last_enemy_hp[i] = hp
	if hero.hp < last_hero_hp:
		_float_feedback(hero_zone, str(last_hero_hp - hero.hp), "crítico" in text)
		_shake(hero_zone)
	last_hero_hp = hero.hp
	if kind == "miss" and enemy_cards.has(battle.target):
		_float_feedback(enemy_cards[battle.target], "esquiva", false, true)


func _refresh() -> void:
	_ensure_target()
	var top := board.get_child(0) as PanelContainer
	var row := top.get_child(0)
	row.get_node("Contract").text = String(battle.contract.get("n", "Contrato"))
	row.get_node("Turn").text = "Turno %d" % battle.turn
	_render_enemies()
	_render_hero()
	_render_chronicle()
	_render_hand()
	_render_footer()


func _render_enemies() -> void:
	for child in enemy_zone.get_children(): child.queue_free()
	enemy_cards.clear()
	var count := battle.foes.size()
	enemy_zone.columns = 1 if count == 1 else 2
	for index in count:
		var foe: Dictionary = battle.foes[index]
		if int(foe["hp"]) <= 0 and defeated_shown.has(index):
			continue
		var card := Button.new()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.size_flags_vertical = Control.SIZE_EXPAND_FILL
		card.custom_minimum_size = Vector2(522 if count == 1 else 255, 286 if count <= 2 else 140)
		card.disabled = int(foe["hp"]) <= 0
		card.pressed.connect(_select_target.bind(index))
		var selected := battle.target == index and not card.disabled
		var mini := String(foe.get("mini", "")) != ""
		var cast: Dictionary = foe.get("cast", {})
		var preparing := not cast.is_empty()
		var border := Color("e4473f") if selected else (Color("c49a42") if mini else Color("466d70"))
		var fill := Color("090b0ddd") if not card.disabled else Color("070707ee")
		card.add_theme_stylebox_override("normal", _style(fill, border, 5 if selected or mini else 2))
		card.add_theme_stylebox_override("hover", _style(Color("182325ee"), Color("72d1c8"), 3))
		var box := VBoxContainer.new(); box.mouse_filter = Control.MOUSE_FILTER_IGNORE; box.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 7); card.add_child(box)
		var prefix := "⚑ " if mini else ""
		var family := String(FAMILY_NAMES.get(String(foe["fam"]), String(foe["fam"]).capitalize()))
		_add_label(box, "%s%s · Nv.%d · %s" % [prefix, foe["name"], foe["lvl"], family], 11, Color("e7d7b1"))
		var health := ProgressBar.new(); health.max_value = int(foe["maxHp"]); health.value = maxi(0, int(foe["hp"])); health.show_percentage = false; health.custom_minimum_size.y = 18; box.add_child(health)
		var ratio := float(maxi(0, int(foe["hp"]))) / maxf(1.0, float(foe["maxHp"]))
		health.add_theme_stylebox_override("fill", _bar(Color("7e2927").lerp(Color("b85b50"), ratio)))
		_add_label(box, "%d / %d" % [maxi(0, int(foe["hp"])), int(foe["maxHp"])], 9, Color("dedede"), HORIZONTAL_ALIGNMENT_CENTER)
		var pips := _foe_pips(foe)
		if pips != "": _add_label(box, pips, 9, Color("72d1c8"))
		if preparing:
			var left := int(cast.get("left", 0)); var total := maxi(1, int(cast.get("total", left)))
			var tele := Label.new(); tele.text = "⚠ PREPARANDO: %s — %d turno%s" % [cast.get("name", "Ataque"), left, "s" if left != 1 else ""]; tele.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; tele.add_theme_font_size_override("font_size", 9); tele.add_theme_stylebox_override("normal", _style(Color("6b461eea"), Color("d99b43"), 2)); box.add_child(tele)
			var progress := ProgressBar.new(); progress.max_value = total; progress.value = total - left; progress.show_percentage = false; progress.custom_minimum_size.y = 8; box.add_child(progress)
			_pulse(tele, Color("ffd27a"))
		if selected:
			_add_label(box, "▲  ALVO", 10, Color("ff665e"), HORIZONTAL_ALIGNMENT_CENTER)
			_pulse(card, Color("ffb0aa"))
		enemy_zone.add_child(card)
		enemy_cards[index] = card
		if card.disabled:
			defeated_shown[index] = true
			card.modulate = Color("555555")
			var exit := create_tween().set_parallel()
			exit.tween_property(card, "modulate:a", 0.0, 0.65)
			exit.tween_property(card, "scale", Vector2(0.88, 0.88), 0.65)
			exit.chain().tween_callback(card.queue_free)


func _render_hero() -> void:
	for child in hero_zone.get_children(): child.queue_free()
	hero_zone.add_theme_stylebox_override("panel", _style(Color("10171bdc"), Color("c49a42"), 4))
	var d := hero.derived(); var box := VBoxContainer.new(); hero_zone.add_child(box)
	var title := "%s · %s · Nv.%d" % [hero.name, hero.class_data().get("name", hero.cls), hero.level]
	_add_label(box, title, 12, Color("f1d991"), HORIZONTAL_ALIGNMENT_CENTER)
	var bars := HBoxContainer.new(); box.add_child(bars)
	_add_stat_bar(bars, "Vida %d/%d" % [hero.hp, d["hp"]], hero.hp, d["hp"], Color("a9433f"), battle.shield)
	var resource_name := String(hero.class_data().get("res", "Recurso"))
	_add_stat_bar(bars, "%s %d/%d" % [resource_name, hero.res, d["res"]], hero.res, maxi(1, d["res"]), Color("2f9996"))
	var states: Array[String] = []
	for mark in battle.marks: states.append("%s %dt" % [mark.get("id", "efeito"), mark.get("turns", 0)])
	if hero.cls == "samurai": states.append("Concentração  %s" % _concentration_pips())
	if not states.is_empty(): _add_label(box, "  ·  ".join(states), 11, Color("9fe0d7"), HORIZONTAL_ALIGNMENT_CENTER)
	if not battle.cast.is_empty():
		var cast := battle.cast
		var tele := Label.new(); tele.text = "⚠ PREPARANDO: %s — %d turno(s)" % [cast["name"], cast["left"]]; tele.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; tele.add_theme_stylebox_override("normal", _style(Color("6b461eea"), Color("d99b43"), 2)); box.add_child(tele); _pulse(tele, Color("ffd27a"))


func _render_chronicle() -> void:
	var last := history.slice(maxi(0, history.size() - 2))
	chronicle.text = ("\n".join(last) if not last.is_empty() else "A batalha começou.") + "\nToque para abrir a crônica"


func _render_hand() -> void:
	for child in hand_zone.get_children(): child.queue_free()
	var d := hero.derived()
	if not battle.cast.is_empty():
		var actions := VBoxContainer.new(); actions.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 12); hand_zone.add_child(actions)
		var keep := UIFactory.button("MANTER — falta%s %d turno%s" % ["m" if int(battle.cast["left"]) != 1 else "", battle.cast["left"], "s" if int(battle.cast["left"]) != 1 else ""]); keep.size_flags_vertical = Control.SIZE_EXPAND_FILL; keep.pressed.connect(_wait); actions.add_child(keep)
		var cancel := UIFactory.button("CANCELAR — devolve metade do recurso"); cancel.size_flags_vertical = Control.SIZE_EXPAND_FILL; cancel.pressed.connect(_cancel); actions.add_child(cancel)
		return
	var grid := GridContainer.new(); grid.columns = 2; grid.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 5); grid.add_theme_constant_override("h_separation", 6); grid.add_theme_constant_override("v_separation", 6); hand_zone.add_child(grid)
	for i in hero.class_data()["skills"].size():
		var skill := battle.skill_of(i); var state := battle.skill_state(i); var dtype := String(battle.weapon_damage_type(skill)); var cost := battle.skill_cost(skill); var rank := Combat.skill_rank(hero.level)
		var reason := ""
		if not state["ok"]:
			reason = String(state.get("why", "Indisponível")).replace("Recarga ", "Recarregando: ")
			if reason.begins_with("Recarregando:"): reason += " turno(s)"
			if reason == "Sem recurso": reason = "Sem " + String(hero.class_data().get("res", "recurso"))
		var icons := "◆ %d    ◷ %d    ↻ %d" % [cost, skill.get("cast", 0), skill.get("cd", 0)]
		var text := "%s                                      R%d\n%s\n%s" % [skill["k"], rank, icons, reason if reason != "" else skill.get("desc", "")]
		var button := Button.new(); button.text = text; button.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; button.add_theme_font_size_override("font_size", 12); button.custom_minimum_size = Vector2(262, 142); button.disabled = not state["ok"]; button.pressed.connect(_use_skill.bind(i))
		var border: Color = DAMAGE_COLORS.get(dtype, DAMAGE_COLORS["fisico"]); var ultimate := bool(skill.get("ultimate", false)); var width := 5 if ultimate else 3
		button.add_theme_stylebox_override("normal", _style(Color("171719ed"), border, width)); button.add_theme_stylebox_override("hover", _style(Color("25302fee"), border.lightened(0.25), width)); button.add_theme_stylebox_override("disabled", _style(Color("171717e8"), Color("4b4b4b"), width))
		if ultimate and hero.res >= int(d["res"]): _pulse(button, Color("ffe29a"))
		grid.add_child(button)


func _render_footer() -> void:
	for child in footer.get_children(): child.queue_free()
	var grouped := {}
	for item in hero.bag:
		if item.get("kind", "") != "consumivel": continue
		var id := String(item.get("id", item.get("name", "consumivel")))
		if not grouped.has(id): grouped[id] = {"item": item, "count": 0}
		grouped[id]["count"] += 1
	if grouped.is_empty():
		var empty := Label.new(); empty.text = "Sem consumíveis"; empty.add_theme_font_size_override("font_size", 11); empty.size_flags_horizontal = Control.SIZE_EXPAND_FILL; footer.add_child(empty)
	else:
		for id in grouped:
			var entry: Dictionary = grouped[id]; var potion := Button.new(); potion.text = "%s ×%d" % [entry["item"].get("name", "Poção"), entry["count"]]; potion.add_theme_font_size_override("font_size", 11); potion.size_flags_horizontal = Control.SIZE_EXPAND_FILL; potion.disabled = battle.over; potion.pressed.connect(_use_potion.bind(entry["item"])); footer.add_child(potion)
	var retreat := Button.new(); retreat.text = "Recuar"; retreat.add_theme_font_size_override("font_size", 11); retreat.custom_minimum_size.x = 92; retreat.pressed.connect(_retreat); footer.add_child(retreat)


func _foe_pips(foe: Dictionary) -> String:
	var out: Array[String] = []
	for mark in foe.get("marks", []): out.append("● %s %dt" % [mark.get("id", "efeito"), mark.get("turns", 0)])
	if float(foe.get("curse", 0.0)) > 0: out.append("● amaldiçoado")
	return "  ".join(out)


func _concentration_pips() -> String:
	var out := ""
	for i in 3: out += "●" if i < battle.concentration else "○"
	return out


func _add_stat_bar(parent: Container, label_text: String, value: int, maximum: int, color: Color, overlay: int = 0) -> void:
	var box := VBoxContainer.new(); box.size_flags_horizontal = Control.SIZE_EXPAND_FILL; parent.add_child(box)
	_add_label(box, label_text + ("  +%d escudo" % overlay if overlay > 0 else ""), 11, Color.WHITE)
	var holder := Control.new(); holder.custom_minimum_size.y = 17; box.add_child(holder)
	var bar := ProgressBar.new(); bar.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); bar.max_value = maxi(1, maximum); bar.value = clampi(value, 0, maximum); bar.show_percentage = false; bar.add_theme_stylebox_override("fill", _bar(color)); holder.add_child(bar)
	if overlay > 0:
		var shield_bar := ProgressBar.new(); shield_bar.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); shield_bar.max_value = maxi(1, maximum); shield_bar.value = mini(overlay, maximum); shield_bar.show_percentage = false; shield_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE; shield_bar.add_theme_stylebox_override("background", _bar(Color("00000000"))); shield_bar.add_theme_stylebox_override("fill", _bar(Color("e8ecefcc"))); holder.add_child(shield_bar)


func _add_label(parent: Container, text: String, size: int, color: Color, align := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var label := Label.new(); label.text = text; label.add_theme_font_size_override("font_size", size); label.modulate = color; label.horizontal_alignment = align; label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; parent.add_child(label); return label


func _style(fill: Color, border: Color, width: int) -> StyleBoxFlat:
	var style := UIFactory.card_style(fill, border); style.set_border_width_all(width); style.content_margin_left = 8; style.content_margin_right = 8; style.content_margin_top = 5; style.content_margin_bottom = 5; return style


func _bar(color: Color) -> StyleBoxFlat:
	var style := StyleBoxFlat.new(); style.bg_color = color; style.set_corner_radius_all(5); return style


func _pulse(node: CanvasItem, color: Color) -> void:
	var tween := create_tween().set_loops(); tween.tween_property(node, "modulate", color, 0.45); tween.tween_property(node, "modulate", Color.WHITE, 0.45)


func _shake(node: Control) -> void:
	var origin := node.position; var tween := create_tween(); tween.tween_property(node, "position", origin + Vector2(5, 0), 0.04); tween.tween_property(node, "position", origin - Vector2(5, 0), 0.04); tween.tween_property(node, "position", origin, 0.04)


func _float_feedback(card: Control, text: String, critical := false, miss := false) -> void:
	var board_origin := board.get_global_transform_with_canvas().origin
	var card_origin := card.get_global_transform_with_canvas().origin
	var label := Label.new(); label.text = text; label.z_index = 30; label.mouse_filter = Control.MOUSE_FILTER_IGNORE; label.add_theme_font_size_override("font_size", 25 if critical else 17); label.modulate = Color("e9c46a") if critical else (Color("9ba8b4") if miss else Color("ff756d")); label.position = (card_origin - board_origin) / board.scale + card.size * 0.5; board.add_child(label)
	var tween := create_tween(); tween.set_parallel(); tween.tween_property(label, "position:y", label.position.y - 45, 0.7); tween.tween_property(label, "modulate:a", 0.0, 0.7); tween.chain().tween_callback(label.queue_free)


func _show_history() -> void:
	var dialog := AcceptDialog.new(); dialog.title = "Crônica da batalha"; dialog.dialog_text = "\n".join(history) if not history.is_empty() else "A batalha começou."; dialog.ok_button_text = "Fechar"; dialog.add_theme_font_size_override("font_size", 25); add_child(dialog); dialog.popup_centered(Vector2i(900, 1400))


func _use_skill(index: int) -> void:
	battle.use_skill(index); Roster.save_character(GameState.selected_slot, hero); _refresh()


func _select_target(index: int) -> void:
	if index < 0 or index >= battle.foes.size() or int(battle.foes[index]["hp"]) <= 0: return
	battle.target = index; _refresh()


func _ensure_target() -> void:
	if battle.target < battle.foes.size() and int(battle.foes[battle.target]["hp"]) > 0: return
	for index in battle.foes.size():
		if int(battle.foes[index]["hp"]) > 0: battle.target = index; return


func _wait() -> void:
	battle.wait_turn(); Roster.save_character(GameState.selected_slot, hero); _refresh()


func _cancel() -> void:
	battle.cancel_cast(); _refresh()


func _use_potion(item: Dictionary) -> void:
	var result := battle.use_consumable(item)
	if result.get("ok", false): Roster.save_character(GameState.selected_slot, hero); _refresh()


func _retreat() -> void:
	Roster.save_character(GameState.selected_slot, hero)
	GameState.open_main(GameState.selected_slot)


func _on_end(victory: bool, result: Dictionary) -> void:
	Roster.save_character(GameState.selected_slot, hero); _refresh()
	var dialog := AcceptDialog.new(); dialog.title = "Vitória" if victory else "Derrota"
	if victory:
		var loot_lines: Array[String] = []
		for item in result.get("loot", []): loot_lines.append("• %s [%s]" % [item.get("name", "Item"), item.get("rarity", "Comum")])
		dialog.dialog_text = "Vitória!\nXP: %d · Ouro: %d\n\n%s" % [result.get("xp", 0), result.get("gold", 0), "\n".join(loot_lines)]
	else: dialog.dialog_text = "Você foi derrotado.\nOuro perdido: %d" % result.get("lost", 0)
	dialog.ok_button_text = "Voltar"; dialog.add_theme_font_size_override("font_size", 26); dialog.confirmed.connect(func(): GameState.open_main(GameState.selected_slot)); add_child(dialog); dialog.popup_centered(Vector2i(850, 650))
