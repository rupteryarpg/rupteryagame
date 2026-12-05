extends Control

var page: VBoxContainer

func _ready() -> void:
	UIFactory.add_fantasy_background(self)
	var hero := Roster.load_character(GameState.selected_slot)
	if hero == null:
		GameState.open_slots()
		return
	var scroll := ScrollContainer.new()
	scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(scroll)
	var kingdom_name := "Todos os reinos"
	for kingdom in DB.kingdoms:
		if kingdom["id"] == GameState.selected_kingdom: kingdom_name = kingdom["name"]
	page = UIFactory.page("Caçadas — %s" % kingdom_name, "Escolha um contrato. Os inimigos escalam dentro da faixa indicada.")
	page.custom_minimum_size.x = maxf(340.0, get_viewport_rect().size.x - 28.0)
	scroll.add_child(page)
	for contract in DB.contracts:
		if GameState.selected_kingdom != "" and contract["kid"] != GameState.selected_kingdom: continue
		var level_locked := hero.level < int(contract["a"])
		var hunter_locked := int(contract.get("hunter", 1)) > hero.hunt + 1
		var trivial := hero.level > int(contract["b"])
		var state := "Disponível"
		if level_locked: state = "Bloqueado: requer nível %d" % int(contract["a"])
		elif hunter_locked: state = "Bloqueado: requer posto de caça superior"
		elif trivial: state = "Trivial: recompensa reduzida"
		var button := UIFactory.button("%s\n%s • Nv. %d–%d • %s" % [contract["n"], contract["zone"], contract["a"], contract["b"], state])
		button.disabled = level_locked or hunter_locked
		button.add_theme_stylebox_override("normal", UIFactory.card_style(Color("2a211b"), Color("aa7536")))
		button.add_theme_stylebox_override("hover", UIFactory.card_style(Color("3b2c1d"), Color("e0b45c")))
		button.pressed.connect(GameState.open_combat.bind(contract["id"]))
		page.add_child(button)
	var back := Button.new()
	back.text = "Voltar à ficha"
	back.custom_minimum_size.y = 64
	back.pressed.connect(func(): GameState.open_tab("mundo"))
	page.add_child(back)
	get_viewport().size_changed.connect(_fit_hunts)

func _fit_hunts() -> void:
	if page != null: page.custom_minimum_size.x = maxf(340.0, get_viewport_rect().size.x - 28.0)
