extends Control

const RPG = preload("res://scripts/systems/rpg_progression.gd")
var hero: Character
var content: VBoxContainer
var shell: Control
var ui_mode := ""

func _ready() -> void:
	UIFactory.add_fantasy_background(self)
	hero = Roster.load_character(GameState.selected_slot)
	if hero == null:
		GameState.open_slots()
		return
	if not hero.starter_kit_claimed and hero.level <= 2 and hero.equipment.is_empty():
		hero.grant_starter_loadout()
		Roster.save_character(GameState.selected_slot, hero)
	_build_shell()
	get_viewport().size_changed.connect(_fit_viewport)

func _build_shell() -> void:
	if shell != null: shell.queue_free()
	ui_mode = "desktop" if _screen_width() >= 900.0 else "mobile"
	shell = MarginContainer.new()
	shell.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var outer_margin := 22 if ui_mode == "desktop" else 8
	for side in ["margin_left", "margin_right", "margin_top", "margin_bottom"]: shell.add_theme_constant_override(side, outer_margin)
	add_child(shell)
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 10)
	shell.add_child(root)
	root.add_child(_brand())
	if ui_mode == "desktop":
		var body := HBoxContainer.new()
		body.size_flags_vertical = Control.SIZE_EXPAND_FILL
		body.add_theme_constant_override("separation", 12)
		body.add_child(_tabs(true))
		body.add_child(_content_scroll())
		root.add_child(body)
	else:
		root.add_child(_content_scroll())
		root.add_child(_tabs(false))
	_render_tab()

func _content_scroll() -> ScrollContainer:
	var scroll := ScrollContainer.new()
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	var margin := MarginContainer.new()
	margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	margin.add_theme_constant_override("margin_left", 4)
	margin.add_theme_constant_override("margin_right", 12)
	margin.add_theme_constant_override("margin_bottom", 16)
	scroll.add_child(margin)
	content = VBoxContainer.new()
	content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	content.add_theme_constant_override("separation", 12)
	margin.add_child(content)
	return scroll

func _brand() -> Control:
	var panel := PanelContainer.new()
	panel.custom_minimum_size.y = 76
	panel.add_theme_stylebox_override("panel", UIFactory.card_style(Color("0b1015ee"), Color("57452e")))
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)
	var title := Label.new()
	title.text = "RUPTERYA"
	title.add_theme_font_size_override("font_size", 30 if ui_mode == "desktop" else 24)
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(title)
	if ui_mode == "desktop":
		var journey := Label.new()
		journey.text = "%s  •  %s" % [RPG.clock_text(hero), "NOITE" if RPG.is_night(hero) else "DIA"]
		journey.modulate = Color("aeb8be")
		row.add_child(journey)
	if ui_mode == "desktop":
		var section := Label.new()
		section.text = GameState.current_tab.to_upper()
		section.modulate = Color("d8b76b")
		row.add_child(section)
	var locale_button := Button.new()
	locale_button.text = "PT / EN" if ui_mode == "desktop" else "🌐"
	locale_button.tooltip_text = "Português / English"
	locale_button.pressed.connect(_toggle_locale)
	row.add_child(locale_button)
	panel.add_child(row)
	return panel

func _tabs(vertical: bool) -> Control:
	var tabs := [["mundo", "⌂", "Mundo" if hero.locale == "pt" else "World"], ["cidade", "♜", "Cidade" if hero.locale == "pt" else "City"], ["guilda", "⚑", "Guilda" if hero.locale == "pt" else "Guild"], ["rank", "♛", "Rank"], ["bolsa", "▣", "Bolsa" if hero.locale == "pt" else "Bag"], ["bau", "▤", "Baú" if hero.locale == "pt" else "Chest"], ["equip", "⚔", "Equip."], ["ficha", "✦", "Ficha" if hero.locale == "pt" else "Sheet"]]
	var container: BoxContainer
	var wrapper: Control
	if vertical:
		var panel := PanelContainer.new()
		panel.custom_minimum_size.x = 190
		panel.add_theme_stylebox_override("panel", UIFactory.card_style(Color("0b1015ee"), Color("57452e")))
		container = VBoxContainer.new()
		container.add_theme_constant_override("separation", 5)
		panel.add_child(container)
		wrapper = panel
	else:
		var scroll := ScrollContainer.new()
		scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		scroll.custom_minimum_size.y = 68
		container = HBoxContainer.new()
		container.add_theme_constant_override("separation", 4)
		scroll.add_child(container)
		wrapper = scroll
	for tab in tabs:
		var button := Button.new()
		button.text = "%s  %s" % [tab[1], tab[2]]
		button.alignment = HORIZONTAL_ALIGNMENT_LEFT if vertical else HORIZONTAL_ALIGNMENT_CENTER
		button.custom_minimum_size = Vector2(0 if vertical else 122, 58)
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var active: bool = GameState.current_tab == tab[0]
		button.add_theme_stylebox_override("normal", UIFactory.card_style(Color("2b2118ee") if active else Color("11171cdd"), Color("d2a44f") if active else Color("3d4650")))
		button.add_theme_color_override("font_color", Color("f0cc76") if active else Color("d7dde0"))
		if not active: button.pressed.connect(GameState.open_tab.bind(tab[0]))
		container.add_child(button)
	return wrapper

func _fit_viewport() -> void:
	var next_mode := "desktop" if _screen_width() >= 900.0 else "mobile"
	if next_mode != ui_mode: _build_shell()

func _screen_width() -> float:
	var window_width := float(get_window().size.x)
	return window_width if window_width > 0.0 else get_viewport_rect().size.x

func _render_tab() -> void:
	match GameState.current_tab:
		"cidade": _city()
		"guilda": _guild()
		"rank": _rank()
		"bolsa": _bag()
		"bau": _global_chest()
		"equip": _equipment()
		"ficha": _sheet()
		_: _world()

func _hero_card() -> void:
	var d := hero.derived()
	var race: Dictionary = DB.races.get(hero.race, {})
	var cls: Dictionary = DB.classes.get(hero.cls, {})
	var box := _card("")
	var identity: BoxContainer = HBoxContainer.new() if ui_mode == "desktop" else VBoxContainer.new()
	identity.add_theme_constant_override("separation", 10)
	var name_label := Label.new()
	name_label.text = "%s  •  Nv.%d" % [hero.name, hero.level]
	name_label.add_theme_font_size_override("font_size", 27)
	name_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	identity.add_child(name_label)
	var gold := Label.new(); gold.text = "◆ %d ouro" % hero.gold; gold.modulate = Color("e9c46a"); identity.add_child(gold)
	box.add_child(identity)
	_add_text(box, "%s  •  %s  •  %s" % [race.get("name", hero.race), cls.get("name", hero.cls), _kingdom(hero.kingdom).get("name", hero.kingdom)], Color("b9c5cb"))
	var meters := GridContainer.new()
	meters.columns = 3 if ui_mode == "desktop" else 1
	meters.add_theme_constant_override("h_separation", 10)
	meters.add_theme_constant_override("v_separation", 7)
	meters.add_child(_meter("VIDA", hero.hp, int(d["hp"]), Color("a43d43")))
	meters.add_child(_meter(String(cls.get("res", "RECURSO")).to_upper(), hero.res, int(d["res"]), Color("3e72a8")))
	meters.add_child(_meter("EXPERIÊNCIA", hero.xp, hero.xp_need(hero.level), Color("9a7b38")))
	box.add_child(meters)
	_add_text(box, "⚔ Dano %d–%d    ◈ Defesa %d    ✦ Crítico %.1f%%    ♥ Moral %d%%" % [d["min"], d["max"], d["def"], d["crit"], hero.morale], Color("e9c46a"))

func _meter(label_text: String, value: int, maximum: int, color: Color) -> Control:
	var box := VBoxContainer.new()
	box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var label := Label.new(); label.text = "%s  %d/%d" % [label_text, value, maximum]; label.add_theme_font_size_override("font_size", 13); box.add_child(label)
	var bar := ProgressBar.new(); bar.min_value = 0; bar.max_value = maxi(1, maximum); bar.value = value; bar.show_percentage = false; bar.custom_minimum_size.y = 10
	bar.add_theme_stylebox_override("background", _flat_style(Color("1b2024"), Color("39434a"), 1, 5))
	bar.add_theme_stylebox_override("fill", _flat_style(color, color.lightened(0.18), 0, 5))
	box.add_child(bar)
	return box

func _world() -> void:
	_hero_card()
	if bool(hero.world_flags.get("royal_blood_awakened", false)) and not bool(hero.world_flags.get("royal_blood_resolved", false)):
		var prologue := _card("Um chamado no sangue")
		_add_text(prologue, "Malachor, Rei de Toda Sangria, respondeu ao Sangue Real. A escolha altera sua linhagem, mas preserva sua raça original.", Color("d98282"))
		var accept := UIFactory.button("Aceitar a Linhagem Vampiro")
		accept.pressed.connect(_resolve_vampire_prologue.bind(true)); prologue.add_child(accept)
		var refuse := UIFactory.button("Recusar o chamado")
		refuse.pressed.connect(_resolve_vampire_prologue.bind(false)); prologue.add_child(refuse)
	if bool(hero.world_flags.get("midnight", false)) and not bool(hero.world_flags.get("midnight_seen", false)):
		var midnight := _card("Prólogo oculto: Meia-noite")
		_add_text(midnight, "A Medalha Midnight está quente. Alguma coisa acordou em Fioravelle.", Color("a98cff"))
		var continue_button := UIFactory.button("Guardar a revelação")
		continue_button.pressed.connect(_acknowledge_midnight); midnight.add_child(continue_button)
	var recommended := _recommended_contract()
	if not recommended.is_empty():
		var next := _card("Próxima jornada")
		_add_text(next, "%s  •  %s  •  Nv.%d–%d" % [recommended.get("n", "Contrato"), recommended.get("zone", ""), recommended.get("a", 1), recommended.get("b", 1)], Color("e9c46a"))
		_add_text(next, "O contrato informa o local e o risco. A ameaça exata só será revelada quando o combate começar.", Color("b9c5cb"))
		var begin := UIFactory.button("⚔  INICIAR CAÇADA RECOMENDADA")
		begin.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		begin.add_theme_font_size_override("font_size", 17 if ui_mode == "mobile" else 22)
		begin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		begin.add_theme_stylebox_override("normal", UIFactory.card_style(Color("29351fee"), Color("8eb25f")))
		begin.pressed.connect(GameState.open_combat.bind(String(recommended.get("id", ""))))
		next.add_child(begin)
	var cemetery := _card("Cemitério de Terror")
	_add_text(cemetery, "Os mortos sobem das covas a cada noite. Lute como Mago ou Cowboy (H troca) e sobreviva o quanto puder.", Color("9dffbf"))
	var enter := UIFactory.button("☠  ENTRAR NO CEMITÉRIO")
	enter.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	enter.add_theme_stylebox_override("normal", UIFactory.card_style(Color("16261eee"), Color("5fb27e")))
	enter.add_theme_stylebox_override("hover", UIFactory.card_style(Color("1d3327f5"), Color("8fe0a8")))
	enter.pressed.connect(GameState.open_cemiterio)
	cemetery.add_child(enter)
	var box := _card("Mapa de Rupterya")
	_add_text(box, "Escolha um reino. Cada território possui identidade, fauna e perigos próprios; os inimigos continuam ocultos até o encontro.", Color("b9c5cb"))
	var regions := GridContainer.new()
	regions.columns = 2 if ui_mode == "desktop" else 1
	regions.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	regions.add_theme_constant_override("h_separation", 10)
	regions.add_theme_constant_override("v_separation", 10)
	box.add_child(regions)
	for kingdom in DB.kingdoms:
		var total := 0
		var completed := 0
		for contract in DB.contracts:
			if contract["kid"] == kingdom["id"]:
				total += 1
				if hero.done.has(contract["id"]): completed += 1
		var button := UIFactory.button("%s  •  %s\n%s\n%s\nContratos %d/%d" % [kingdom["name"], kingdom.get("city", ""), kingdom.get("desc", ""), kingdom.get("ident", ""), completed, total])
		button.alignment = HORIZONTAL_ALIGNMENT_LEFT
		button.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		button.custom_minimum_size.y = 145
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		button.add_theme_font_size_override("font_size", 15)
		button.add_theme_stylebox_override("normal", UIFactory.card_style(Color("171b1eee"), Color("665137")))
		button.add_theme_stylebox_override("hover", UIFactory.card_style(Color("252118f5"), Color("c09244")))
		button.pressed.connect(GameState.open_hunts.bind(kingdom["id"]))
		regions.add_child(button)

func _recommended_contract() -> Dictionary:
	var fallback: Dictionary = {}
	for contract in DB.contracts:
		if String(contract.get("kid", "")) != hero.kingdom: continue
		var unlocked := hero.level >= int(contract.get("a", 1)) and int(contract.get("hunter", 1)) <= hero.hunt + 1
		if not unlocked: continue
		if fallback.is_empty(): fallback = contract
		if hero.level <= int(contract.get("b", 10)) and not hero.done.has(String(contract.get("id", ""))): return contract
	return fallback

func _city() -> void:
	_hero_card()
	var rest := _card("Estalagem")
	var cost := 12 + hero.level * 4
	_add_text(rest, "Cama, caldo e oito horas sem vigília. Restaura Vida, recurso e Moral.")
	var free_available := hero.free_inn_day != hero.world_day
	var free_button := UIFactory.button("Descanso diário gratuito" if free_available else "Descanso gratuito já usado hoje")
	free_button.disabled = not free_available
	free_button.pressed.connect(_rest_at_inn.bind(false))
	rest.add_child(free_button)
	var rest_button := UIFactory.button("Quarto reservado — %d ouro" % cost)
	rest_button.disabled = hero.gold < cost
	rest_button.pressed.connect(_rest_at_inn.bind(true))
	rest.add_child(rest_button)
	var stable := _card("Estábulo e carga do cavalo")
	_add_text(stable, "O cavalo guarda %d/%d itens. A carga fica inacessível enquanto a luta estiver ativa." % [hero.horse_bag.size(), hero.horse_capacity], Color("e9c46a"))
	if hero.horse_bag.is_empty():
		_add_text(stable, "O cavalo não está carregando itens.")
	for item in hero.horse_bag:
		var take := UIFactory.button("Retirar: %s" % String(item.get("name", "Item")))
		take.disabled = hero.bag.size() >= hero.bag_capacity
		take.pressed.connect(_horse_to_bag.bind(item))
		stable.add_child(take)
	var shop := _card("Boticário")
	_add_text(shop, "Toda compra vai para a mochila. Nenhum consumível é usado automaticamente.", Color("72d1c8"))
	_add_text(shop, "Espaço disponível: %d/%d" % [hero.bag.size(), hero.bag_capacity], Color("e9c46a"))
	for potion in DB.potions:
		var button := UIFactory.button("Comprar para mochila: %s — %d ouro\n%s" % [potion["name"], potion["price"], potion["desc"]])
		button.disabled = hero.gold < int(potion["price"]) or hero.bag.size() >= hero.bag_capacity
		button.pressed.connect(_buy_potion.bind(potion))
		shop.add_child(button)
	var market := _card("Market Global")
	_add_text(market, "Escrow • taxa de anúncio 2% (mín. 1) • taxa de venda 5% • duração 48 horas.")
	_add_text(market, "A negociação global exige persistência online. Nenhum ouro é criado por esta tela; a integração será feita sem alterar essas taxas.", Color("9ba8b4"))

func _guild() -> void:
	_hero_card()
	var box := _card("Guilda")
	if hero.guild.is_empty():
		_add_text(box, "Fundar uma guilda custa %d ouro. Cargos usam nove permissões independentes." % int(DB.guild["cost"]))
		var name := LineEdit.new(); name.placeholder_text = "Nome da guilda"; name.name = "GuildName"; box.add_child(name)
		var tag := LineEdit.new(); tag.placeholder_text = "Tag (2–4 letras)"; tag.max_length = 4; tag.name = "GuildTag"; box.add_child(tag)
		var create := UIFactory.button("Fundar guilda — %d ouro" % int(DB.guild["cost"]))
		create.disabled = hero.gold < int(DB.guild["cost"])
		create.pressed.connect(_create_guild.bind(name, tag))
		box.add_child(create)
	else:
		_add_text(box, "%s [%s] • Nível %d" % [hero.guild.get("name", ""), hero.guild.get("tag", ""), hero.guild.get("level", 1)], Color("e9c46a"))
		_add_text(box, "Tesouro: %d ouro • Cargo: Líder" % hero.guild.get("treasury", 0))
		var deposit := UIFactory.button("Depositar 10 ouro")
		deposit.disabled = hero.gold < 10
		deposit.pressed.connect(_deposit_guild)
		box.add_child(deposit)
		_add_text(box, "Permissões: convidar, remover, promover, gerenciar guilda, gerenciar cargos, criar grupo, depositar, sacar e iniciar missão.")

func _rank() -> void:
	_hero_card()
	var p := _power()
	var elo := _elo(p)
	var box := _card("Ranking e Elos")
	_add_text(box, "%s — %s" % [elo.get("n", "Elo F"), elo.get("d", "Registrado")], Color("e9c46a"))
	_add_text(box, "Poder Global: %d" % p)
	_add_text(box, "Mesa dos Dez: os dez maiores poderes do continente. Temporada de 30 dias.")
	_add_text(box, "O ranking online será separado por classe quando houver personagens persistidos no servidor.", Color("9ba8b4"))

func _bag() -> void:
	_hero_card()
	var logistics := _card("Mochila e cavalo")
	_add_text(logistics, "Mochila %d/%d  •  Cavalo %d/%d" % [hero.bag.size(), hero.bag_capacity, hero.horse_bag.size(), hero.horse_capacity], Color("e9c46a"))
	_add_text(logistics, "Fora de combate você pode organizar a carga. Durante a luta, somente equipamento e cinto rápido ficam disponíveis.")
	for item in hero.bag:
		var store := UIFactory.button("Enviar ao cavalo: %s" % String(item.get("name", "Item")))
		store.disabled = hero.horse_bag.size() >= hero.horse_capacity
		store.pressed.connect(_bag_to_horse.bind(item))
		logistics.add_child(store)
	if hero.bag.is_empty(): _add_text(logistics, "A mochila está vazia.")
	if not hero.horse_bag.is_empty(): _add_text(logistics, "ITENS NO CAVALO", Color("72d1c8"))
	for item in hero.horse_bag:
		var retrieve := UIFactory.button("Retirar do cavalo para a mochila: %s" % String(item.get("name", "Item")))
		retrieve.disabled = hero.bag.size() >= hero.bag_capacity
		retrieve.pressed.connect(_horse_to_bag.bind(item))
		logistics.add_child(retrieve)
	var belt := _card("Cinto rápido de batalha")
	_add_text(belt, "%d/%d espaços preparados. Somente estes consumíveis ficam acessíveis durante a luta." % [hero.quick_belt.size(), hero.quick_belt_capacity], Color("e9c46a"))
	if hero.quick_belt.is_empty(): _add_text(belt, "Cinto vazio. Prepare consumíveis guardados na mochila.")
	for index in hero.quick_belt.size():
		var item: Dictionary = hero.quick_belt[index]
		var button := UIFactory.button("Retornar à mochila: %s\n%s" % [item.get("name", "Consumível"), item.get("desc", "")])
		button.disabled = hero.bag.size() >= hero.bag_capacity
		button.pressed.connect(_return_quick_item.bind(index))
		belt.add_child(button)
	var consumables := _card("Consumíveis na mochila")
	var has_consumable := false
	for item in hero.bag:
		if item.get("kind", "") != "consumivel": continue
		has_consumable = true
		var button := UIFactory.button("Preparar no cinto: %s\n%s" % [item.get("name", "Consumível"), item.get("desc", "")])
		button.disabled = hero.quick_belt.size() >= hero.quick_belt_capacity
		button.pressed.connect(_prepare_quick_item.bind(item))
		consumables.add_child(button)
	if not has_consumable: _add_text(consumables, "Nenhum consumível na mochila. O Boticário fica na Cidade.")
	var equipment := _card("Equipamentos na mochila")
	var has_equipment := false
	for item in hero.bag:
		if item.get("kind", "") == "consumivel": continue
		has_equipment = true
		var check := hero.can_equip(item)
		var lines := ", ".join(ItemGen.item_lines(item))
		var action_text := "NÃO EQUIPÁVEL — %s" % check.get("why", "Bloqueado")
		if check["ok"]:
			action_text = "%s\nToque para equipar" % _item_comparison(item)
		var button := UIFactory.button("%s • %s • Nv.%d\n%s\n%s" % [item.get("name", "Item"), item.get("rarity", "Comum"), item.get("requiredLevel", 1), lines, action_text])
		button.custom_minimum_size.y = 140
		button.disabled = not check["ok"]
		button.pressed.connect(_equip_item.bind(item))
		equipment.add_child(button)
	if not has_equipment: _add_text(equipment, "Mochila vazia. Espólio vem dos contratos.")

func _global_chest() -> void:
	_hero_card()
	var chest: Array = Roster.global_chest()
	var summary := _card("Baú global da conta")
	_add_text(summary, "%d itens guardados • compartilhado entre todas as vagas de personagem • sem limite de espaço" % chest.size(), Color("e9c46a"))
	_add_text(summary, "O baú só pode ser acessado fora de combate. Itens equipados precisam ser retirados antes de serem guardados.", Color("b9c5cb"))
	var deposit := _card("Guardar neste baú")
	_add_text(deposit, "MOCHILA  %d/%d" % [hero.bag.size(), hero.bag_capacity], Color("72d1c8"))
	if hero.bag.is_empty(): _add_text(deposit, "Nenhum item disponível na mochila.")
	for index in hero.bag.size():
		var item: Dictionary = hero.bag[index]
		var button := UIFactory.button("▾  Guardar da mochila: %s" % String(item.get("name", "Item")))
		button.alignment = HORIZONTAL_ALIGNMENT_LEFT
		button.pressed.connect(_deposit_global.bind("bag", index))
		deposit.add_child(button)
	_add_text(deposit, "CAVALO  %d/%d" % [hero.horse_bag.size(), hero.horse_capacity], Color("72d1c8"))
	if hero.horse_bag.is_empty(): _add_text(deposit, "Nenhum item disponível na carga do cavalo.")
	for index in hero.horse_bag.size():
		var item: Dictionary = hero.horse_bag[index]
		var button := UIFactory.button("▾  Guardar do cavalo: %s" % String(item.get("name", "Item")))
		button.alignment = HORIZONTAL_ALIGNMENT_LEFT
		button.pressed.connect(_deposit_global.bind("horse_bag", index))
		deposit.add_child(button)
	var stored := _card("Conteúdo compartilhado")
	if chest.is_empty():
		_add_text(stored, "O baú está vazio. Guarde um item com qualquer personagem para vê-lo aqui.")
	for index in chest.size():
		var item: Dictionary = chest[index]
		stored.add_child(_global_chest_item(item, index))

func _global_chest_item(item: Dictionary, index: int) -> Control:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UIFactory.card_style(Color("141a1fee"), _rarity_color(String(item.get("rarity", "Comum")))))
	var row: BoxContainer = HBoxContainer.new() if ui_mode == "desktop" else VBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	panel.add_child(row)
	var information := VBoxContainer.new(); information.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(information)
	var name_label := Label.new(); name_label.text = "%s  •  %s" % [item.get("name", "Item"), item.get("rarity", "Comum")]; name_label.add_theme_font_size_override("font_size", 20); name_label.add_theme_color_override("font_color", _rarity_color(String(item.get("rarity", "Comum")))); information.add_child(name_label)
	_add_text(information, _global_item_description(item), Color("b9c5cb"))
	var equip_check: Dictionary = hero.can_equip(item)
	var equip_reason := String(equip_check.get("why", ""))
	if equip_check.get("ok", false):
		var target := hero.target_slot(item)
		if hero.equipment.has(target) and hero.bag.size() >= hero.bag_capacity:
			equip_check = {"ok":false}; equip_reason = "Mochila cheia: falta espaço para o item substituído."
	_add_text(information, "✓ COMPATÍVEL COM ESTE PERSONAGEM" if equip_check.get("ok", false) else "Não equipável: " + equip_reason, Color("72c77a") if equip_check.get("ok", false) else Color("d98282"))
	var actions := VBoxContainer.new(); actions.custom_minimum_size.x = 230 if ui_mode == "desktop" else 0; row.add_child(actions)
	var equip_now := Button.new(); equip_now.text = "Equipar agora" if equip_check.get("ok", false) else "Equipamento incompatível"; equip_now.disabled = not equip_check.get("ok", false); equip_now.tooltip_text = equip_reason; equip_now.pressed.connect(_equip_global.bind(index)); actions.add_child(equip_now)
	var backpack := Button.new(); backpack.text = "Retirar para mochila"; backpack.disabled = hero.bag.size() >= hero.bag_capacity; backpack.pressed.connect(_withdraw_global.bind(index, "bag")); actions.add_child(backpack)
	var horse := Button.new(); horse.text = "Enviar ao cavalo"; horse.disabled = hero.horse_bag.size() >= hero.horse_capacity; horse.pressed.connect(_withdraw_global.bind(index, "horse_bag")); actions.add_child(horse)
	return panel

func _global_item_description(item: Dictionary) -> String:
	if item.get("kind", "") == "consumivel": return String(item.get("desc", "Consumível"))
	var lines := ItemGen.item_lines(item)
	return " • ".join(lines) if not lines.is_empty() else "Item de aventura preservado no baú da conta."

func _rarity_color(rarity: String) -> Color:
	return {"Comum":Color("b9c5cb"), "Incomum":Color("72c77a"), "Raro":Color("68a7e8"), "Épico":Color("b07ae6"), "Lendário":Color("e9a84d"), "Exótico":Color("d85c69")}.get(rarity, Color("b9c5cb"))

func _equipment() -> void:
	_hero_card()
	var box := _card("Conjunto equipado")
	var slots := ["amuleto", "cabeca", "manto", "anel1", "arma", "peito", "escudo", "anel2", "maos", "coxas", "pernas", "municao"]
	var equipped_count := 0
	for slot in slots:
		if not Dictionary(hero.equipment.get(slot, {})).is_empty(): equipped_count += 1
	_add_text(box, "%d/%d espaços ocupados  •  Mochila %d/%d" % [equipped_count, slots.size(), hero.bag.size(), hero.bag_capacity], Color("e9c46a"))
	_add_text(box, "Ícones provisórios identificam cada parte do conjunto. A cor acompanha a raridade do item; espaços vazios permanecem cinza.", Color("b9c5cb"))
	var grid := GridContainer.new()
	grid.columns = 4 if ui_mode == "desktop" else 2
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)
	box.add_child(grid)
	for slot in slots: grid.add_child(_equipment_slot_card(slot))
	var d := hero.derived()
	var totals := _card("Totais do conjunto")
	_add_text(totals, "Vida %d  •  Recurso %d  •  Defesa %d  •  ATQ Físico %d  •  ATQ Mágico %d  •  Crítico %.1f%%  •  Esquiva %.1f%%" % [d["hp"], d["res"], d["def"], d["atkFis"], d["atkMag"], d["crit"], d["dodge"]], Color("e9c46a"))
	_add_text(totals, "Runas ficam vinculadas ao item. O número de espaços não muda depois que o equipamento é encontrado.", Color("72d1c8"))

func _equipment_slot_card(slot: String) -> Control:
	var item: Dictionary = hero.equipment.get(slot, {})
	var rarity := String(item.get("rarity", "Comum"))
	var color := _rarity_color(rarity) if not item.is_empty() else Color("59636b")
	var panel := PanelContainer.new()
	panel.custom_minimum_size.y = 205 if ui_mode == "desktop" else 185
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.add_theme_stylebox_override("panel", UIFactory.card_style(Color("12181dee"), color))
	var body := VBoxContainer.new(); body.alignment = BoxContainer.ALIGNMENT_CENTER; body.add_theme_constant_override("separation", 5); panel.add_child(body)
	var icon := TextureRect.new(); icon.custom_minimum_size = Vector2(76, 76); icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; icon.texture = load(_equipment_icon(slot)); icon.modulate = color; icon.mouse_filter = Control.MOUSE_FILTER_IGNORE; body.add_child(icon)
	var slot_label := Label.new(); slot_label.text = String(DB.strings["SLOT_NAME"].get(slot, slot.capitalize())).to_upper(); slot_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; slot_label.add_theme_font_size_override("font_size", 13); slot_label.add_theme_color_override("font_color", Color("aeb8be")); body.add_child(slot_label)
	var item_label := Label.new(); item_label.text = String(item.get("name", "Vazio")); item_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; item_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; item_label.add_theme_font_size_override("font_size", 17); item_label.add_theme_color_override("font_color", color); body.add_child(item_label)
	if item.is_empty():
		var empty := Label.new(); empty.text = "Espaço disponível"; empty.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; empty.modulate = Color("7f8a91"); body.add_child(empty)
	else:
		var details := Label.new(); details.text = " • ".join(ItemGen.item_lines(item).slice(0, 3)); details.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; details.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; details.add_theme_font_size_override("font_size", 12); body.add_child(details)
		var runes := Label.new(); runes.text = _socket_visual(item); runes.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; runes.add_theme_font_size_override("font_size", 11); runes.modulate = Color("72d1c8"); body.add_child(runes)
		var remove := Button.new(); remove.text = "Retirar para mochila"; remove.disabled = hero.bag.size() >= hero.bag_capacity; remove.tooltip_text = "Libere espaço na mochila antes de retirar." if remove.disabled else ""; remove.pressed.connect(_unequip.bind(slot)); body.add_child(remove)
		panel.tooltip_text = "%s\n%s" % [item.get("name", "Item"), "\n".join(ItemGen.item_lines(item))]
	return panel

func _equipment_icon(slot: String) -> String:
	var icons := {"amuleto":"amulet", "cabeca":"helmet", "manto":"cloak", "arma":"weapon", "peito":"chest_armor", "escudo":"shield", "maos":"gloves", "coxas":"leg_armor", "municao":"ammo", "anel1":"ring", "anel2":"ring", "pernas":"boots"}
	return "res://assets/ui/equipment/%s.svg" % String(icons.get(slot, "item"))

func _socket_visual(item: Dictionary) -> String:
	var total := int(item.get("sockets", 0))
	if total <= 0:
		return "Runas: sem espaço"
	var runes: Array = item.get("runes", [])
	var marks: Array[String] = []
	for index in total:
		marks.append("◆" if index < runes.size() else "◇")
	return "Espaços de runa: %s  (%d/%d)" % [" ".join(marks), mini(runes.size(), total), total]

func _sheet() -> void:
	_hero_card()
	var attrs := _card("Atributos")
	_add_text(attrs, "Os 6 pontos da criação já fazem parte dos valores abaixo. 'Disponíveis' mostra apenas pontos novos, ganhos ao subir de nível.", Color("72d1c8"))
	var derived := hero.derived()
	for key in DB.attrs():
		var row := HBoxContainer.new()
		var equipment_bonus := int(derived["A"][key]) - int(hero.attr[key])
		var creation_bonus := int(hero.attr[key]) - int(DB.balance["creation"]["baseAttribute"])
		var label := Label.new()
		label.text = "%s  %d   •   2 base + %d criação + %d equipamento" % [key, derived["A"][key], creation_bonus, equipment_bonus]
		label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(label)
		var plus := Button.new(); plus.text = "+"; plus.disabled = hero.points <= 0; plus.pressed.connect(_spend_point.bind(key)); row.add_child(plus)
		attrs.add_child(row)
	_add_text(attrs, "Pontos novos disponíveis: %d" % hero.points, Color("e9c46a"))
	var formulas := _collapsible("O que cada atributo afeta", "Toque para abrir as fórmulas")
	_add_text(formulas, "FOR — %s\n+1,2 no Ataque Físico por ponto." % DB.balance["attrDesc"]["FOR"])
	_add_text(formulas, "DES — %s\n+1 ATQ Físico, +0,5%% crítico e +0,35%% esquiva por ponto." % DB.balance["attrDesc"]["DES"])
	_add_text(formulas, "CON — %s\n+7 de Vida por ponto." % DB.balance["attrDesc"]["CON"])
	_add_text(formulas, "INT — %s\n+1,5 ATQ Mágico e +2%% Poder Mágico por ponto." % DB.balance["attrDesc"]["INT"])
	_add_text(formulas, "SAB — %s\n+5 de Recurso e +2%% Espiritual por ponto." % DB.balance["attrDesc"]["SAB"])
	_add_text(formulas, "PRE — %s" % DB.balance["attrDesc"]["PRE"])
	var race: Dictionary = DB.races[hero.race]
	var race_box := _collapsible("Raça: %s" % race.get("name", hero.race), race.get("passive", "Passiva racial"))
	_add_text(race_box, "%s — %s" % [race.get("passive", "Passiva racial"), race.get("trait", "")], Color("72d1c8"))
	_add_text(race_box, "A raça não concede bônus ocultos de atributo.")
	var cls: Dictionary = hero.class_data()
	var class_box := _collapsible("Classe: %s" % cls.get("name", hero.cls), cls.get("role", ""))
	_add_text(class_box, "%s — %s" % [cls.get("name", hero.cls), cls.get("role", "")], Color("e9c46a"))
	_add_text(class_box, "Recurso: %s\nVida %s • Recurso %s • Defesa %s • Dano %s/%s • Crítico %s%% • Esquiva %s%%" % [cls.get("res", "Recurso"), _signed(cls.get("hp", 0)), _signed(cls.get("r", 0)), _signed(cls.get("def", 0)), _signed(cls.get("min", 0)), _signed(cls.get("max", 0)), _signed(cls.get("crit", 0)), _signed(cls.get("dodge", 0))])
	var weapons: Array[String] = []
	for id in cls.get("weapons", []): weapons.append(DB.strings["WEAPON_TYPES"].get(id, id))
	var armor: Array[String] = []
	for id in cls.get("armor", []): armor.append(DB.strings["ARMOR_TYPES"].get(id, id))
	_add_text(class_box, "Armas permitidas: %s\nArmaduras permitidas: %s" % [", ".join(weapons), ", ".join(armor)])
	if cls.get("classPassive", null) is Dictionary:
		_add_text(class_box, "%s — %s" % [cls["classPassive"].get("name", "Passiva"), cls["classPassive"].get("desc", "")], Color("72d1c8"))
	for skill in cls.get("skills", []):
		_add_text(class_box, "%s: %s" % [skill.get("k", "Habilidade"), skill.get("desc", "")])
	var chronicle := _card("Crônica")
	_add_text(chronicle, "Contratos %d • Abates %d • Quedas %d • Nível de caça %d" % [hero.runs, hero.kills, hero.deaths, hero.hunt])
	_add_text(chronicle, "%s — %s" % [DB.races[hero.race].get("passive", "Passiva racial"), DB.races[hero.race].get("trait", "")])
	_add_text(chronicle, "%s • %s" % [RPG.clock_text(hero), "NOITE" if RPG.is_night(hero) else "DIA"], Color("e9c46a"))
	_add_text(chronicle, "Linhagem: %s • Fome: %d" % ["Vampiro" if hero.lineage == "vampire" else "Nenhuma", hero.hunger])
	_add_text(chronicle, "Reputação — Submundo %d • Coroa %d • Igreja %d" % [hero.reputations.get("submundo", 0), hero.reputations.get("coroa", 0), hero.reputations.get("igreja", 0)])
	var companion_name := "Nenhum"
	if not hero.companions.is_empty(): companion_name = "%s (%d missões)" % [hero.companions[0].get("name", "Companion"), hero.companions[0].get("missions_left", 0)]
	_add_text(chronicle, "Companion: %s • Pet solo: %s" % [companion_name, hero.pet.get("name", "Nenhum")])
	var swords: Dictionary = hero.masteries.get("swords", {"grade":1,"kills":0,"bosses":0})
	_add_text(chronicle, "Maestria em espadas: Grau %d • %d abates • %d chefes" % [swords.get("grade", 1), swords.get("kills", 0), swords.get("bosses", 0)])
	var profession := _card("Profissão")
	if hero.level < 5:
		_add_text(profession, "Bloqueada até o nível 5. A profissão é independente da classe.")
	elif hero.profession != "":
		_add_text(profession, "%s — %s" % [DB.professions[hero.profession]["name"], DB.professions[hero.profession]["makes"]])
	else:
		for id in DB.professions:
			var button := UIFactory.button("%s\n%s" % [DB.professions[id]["name"], DB.professions[id]["makes"]])
			button.pressed.connect(_choose_profession.bind(id))
			profession.add_child(button)
	var chars := _card("Personagens")
	var switch_button := UIFactory.button("Trocar ou criar personagem")
	switch_button.pressed.connect(GameState.open_slots)
	chars.add_child(switch_button)

func _card(title: String) -> VBoxContainer:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UIFactory.card_style(Color("0d1419f2"), Color("57452e")))
	content.add_child(panel)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 10)
	panel.add_child(box)
	if title != "":
		var heading := Label.new(); heading.text = title; heading.add_theme_font_size_override("font_size", 24); heading.add_theme_color_override("font_color", Color("ead7aa")); box.add_child(heading)
	return box

func _flat_style(color: Color, border: Color, width: int, radius: int) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.border_color = border
	style.set_border_width_all(width)
	style.set_corner_radius_all(radius)
	return style

func _collapsible(title: String, summary: String) -> VBoxContainer:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UIFactory.card_style(Color("11181ddd"), Color("73552f")))
	content.add_child(panel)
	var wrapper := VBoxContainer.new()
	panel.add_child(wrapper)
	var toggle := Button.new()
	toggle.text = "%s\n%s" % [title, summary]
	toggle.alignment = HORIZONTAL_ALIGNMENT_LEFT
	toggle.custom_minimum_size.y = 72
	wrapper.add_child(toggle)
	var body := VBoxContainer.new()
	body.visible = false
	body.add_theme_constant_override("separation", 9)
	wrapper.add_child(body)
	toggle.pressed.connect(func():
		body.visible = not body.visible
		toggle.text = "%s  %s\n%s" % [title, "▲" if body.visible else "▼", summary]
	)
	return body

func _add_text(box: Container, text: String, color: Color = Color.WHITE) -> void:
	var label := Label.new(); label.text = text; label.modulate = color; label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; box.add_child(label)

func _signed(value: Variant) -> String:
	var number := float(value)
	return ("+" if number >= 0 else "") + (str(int(number)) if number == int(number) else str(number))

func _item_comparison(item: Dictionary) -> String:
	var current := hero.derived()
	var preview_equipment := hero.equipment.duplicate(true)
	preview_equipment[hero.target_slot(item)] = item
	var preview := hero.derived("", "", -1, {}, preview_equipment)
	var labels := {"hp": "Vida", "res": "Recurso", "def": "Defesa", "atkFis": "ATQ Físico", "atkMag": "ATQ Mágico", "crit": "Crítico", "dodge": "Esquiva"}
	var changes: Array[String] = []
	for stat in labels:
		var delta := float(preview[stat]) - float(current[stat])
		if is_zero_approx(delta): continue
		var suffix := "%" if stat in ["crit", "dodge"] else ""
		changes.append("%s %s%s" % [labels[stat], _signed(delta), suffix])
	return "Mudará: " + (" • ".join(changes) if not changes.is_empty() else "nenhum atributo principal")

func _save_reload() -> void:
	Roster.save_character(GameState.selected_slot, hero)
	GameState.open_tab(GameState.current_tab)

func _toggle_locale() -> void:
	hero.locale = "en" if hero.locale == "pt" else "pt"
	_save_reload()

func _rest_at_inn(paid: bool) -> void:
	var result: Dictionary = RPG.rest(hero, paid)
	if result.get("ok", false): _save_reload()

func _resolve_vampire_prologue(accept: bool) -> void:
	if accept: RPG.accept_vampire_lineage(hero)
	else: hero.world_flags["royal_blood_refused"] = true
	hero.world_flags["royal_blood_resolved"] = true
	_save_reload()

func _acknowledge_midnight() -> void:
	hero.world_flags["midnight_seen"] = true
	_save_reload()

func _bag_to_horse(item: Dictionary) -> void:
	if hero.horse_bag.size() >= hero.horse_capacity or not hero.bag.has(item): return
	hero.bag.erase(item)
	hero.horse_bag.append(item)
	_save_reload()

func _horse_to_bag(item: Dictionary) -> void:
	if hero.bag.size() >= hero.bag_capacity or not hero.horse_bag.has(item): return
	hero.horse_bag.erase(item)
	hero.bag.append(item)
	_save_reload()

func _deposit_global(source: String, index: int) -> void:
	var result: Dictionary = Roster.deposit_in_global_chest(GameState.selected_slot, source, index)
	if result.get("ok", false): GameState.open_tab("bau")

func _withdraw_global(index: int, destination: String) -> void:
	var result: Dictionary = Roster.withdraw_from_global_chest(GameState.selected_slot, index, destination)
	if result.get("ok", false): GameState.open_tab("bau")

func _equip_global(index: int) -> void:
	var result: Dictionary = Roster.equip_from_global_chest(GameState.selected_slot, index)
	if result.get("ok", false): GameState.open_tab("equip")

func _buy_potion(potion: Dictionary) -> void:
	if hero.buy_consumable(potion): _save_reload()

func _prepare_quick_item(item: Dictionary) -> void:
	if hero.prepare_quick_item(item): _save_reload()

func _return_quick_item(index: int) -> void:
	if hero.return_quick_item_to_bag(index): _save_reload()

func _use_item(item: Dictionary) -> void:
	var d := hero.derived()
	match item.get("eff", ""):
		"hp": hero.hp = mini(d["hp"], hero.hp + int(round(d["hp"] * float(item.get("pct", 0.0)))))
		"res": hero.res = mini(d["res"], hero.res + int(round(d["res"] * float(item.get("pct", 0.0)))))
		"moral": hero.morale = mini(100, hero.morale + int(item.get("val", 0)))
	hero.bag.erase(item); _save_reload()

func _equip_item(item: Dictionary) -> void:
	var result: Dictionary = hero.equip(item)
	if result.get("ok", false):
		Roster.save_character(GameState.selected_slot, hero)
		GameState.open_tab("equip")

func _unequip(slot: String) -> void:
	hero.unequip(slot); _save_reload()

func _spend_point(key: String) -> void:
	if hero.points <= 0: return
	hero.points -= 1; hero.attr[key] += 1
	var d := hero.derived(); hero.hp = mini(hero.hp, d["hp"]); hero.res = mini(hero.res, d["res"])
	_save_reload()

func _choose_profession(id: String) -> void:
	if hero.level < 5 or hero.profession != "": return
	hero.profession = id; _save_reload()

func _create_guild(name: LineEdit, tag: LineEdit) -> void:
	var guild_name := name.text.strip_edges(); var guild_tag := tag.text.strip_edges().to_upper()
	if guild_name.length() < 3 or guild_tag.length() < 2 or hero.gold < int(DB.guild["cost"]): return
	hero.gold -= int(DB.guild["cost"])
	hero.guild = {"name": guild_name, "tag": guild_tag, "level": 1, "xp": 0, "treasury": 0, "role": "Líder"}
	_save_reload()

func _deposit_guild() -> void:
	if hero.gold < 10 or hero.guild.is_empty(): return
	hero.gold -= 10; hero.guild["treasury"] = int(hero.guild.get("treasury", 0)) + 10; _save_reload()

func _power() -> int:
	var d := hero.derived(); var equipment_value := 0.0
	for item in hero.equipment.values(): equipment_value += float(item.get("value", 0))
	var guild_level := int(hero.guild.get("level", 0)) if not hero.guild.is_empty() else 0
	return int(round(hero.level * 42.0 + ((d["min"] + d["max"]) / 2.0) * 6.5 + d["hp"] * 1.15 + d["def"] * 8.0 + d["res"] * 0.8 + d["crit"] * 6.0 + d["dodge"] * 5.0 + equipment_value * 0.35 + hero.hunt * 110.0 + guild_level * 25.0))

func _elo(power: int) -> Dictionary:
	var found: Dictionary = DB.elos["elos"][0]
	for elo in DB.elos["elos"]:
		if power >= int(elo["min"]): found = elo
	return found

func _kingdom(id: String) -> Dictionary:
	for kingdom in DB.kingdoms:
		if kingdom["id"] == id: return kingdom
	return {}
