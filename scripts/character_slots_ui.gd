extends Control

func _ready() -> void:
	Roster.roster_changed.connect(_rebuild)
	_rebuild()

func _rebuild() -> void:
	for child in get_children(): child.queue_free()
	UIFactory.add_fantasy_background(self)
	var scroll := ScrollContainer.new()
	scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(scroll)
	var page := UIFactory.page("RUPTERYA", "Crônicas — escolha um personagem")
	page.custom_minimum_size.x = maxf(340.0, get_viewport_rect().size.x - 28.0)
	scroll.add_child(page)
	var slots := Roster.all_slots()
	for index in range(Roster.MAX_SLOTS):
		var slot := index + 1
		var data: Dictionary = slots[index]
		var card := VBoxContainer.new()
		card.add_theme_constant_override("separation", 8)
		page.add_child(card)
		var title := Label.new()
		if data.is_empty():
			title.text = "Vaga %d — vazia" % slot
			card.add_child(title)
			var create := UIFactory.button("Criar personagem")
			create.pressed.connect(func(): GameState.open_creation(slot))
			card.add_child(create)
		else:
			var cls: Dictionary = DB.classes.get(String(data.get("cls", "")), {})
			title.text = "%s  •  Nv. %d  •  %s" % [data.get("name", ""), data.get("level", 1), cls.get("name", data.get("cls", ""))]
			card.add_child(title)
			var enter := UIFactory.button("Entrar no jogo")
			enter.pressed.connect(func(): GameState.open_main(slot))
			card.add_child(enter)
			var remove := Button.new()
			remove.text = "Excluir %s" % data.get("name", "")
			remove.pressed.connect(_confirm_delete.bind(slot, data))
			card.add_child(remove)
	var titulo := Button.new()
	titulo.text = "← Voltar ao título"
	titulo.pressed.connect(GameState.open_titulo)
	page.add_child(titulo)

func _confirm_delete(slot: int, data: Dictionary) -> void:
	var dialog := ConfirmationDialog.new()
	var cls: Dictionary = DB.classes.get(String(data.get("cls", "")), {})
	dialog.title = "Excluir personagem"
	dialog.dialog_text = "Excluir %s, %s nível %d?\nA vaga será liberada." % [data.get("name", ""), cls.get("name", ""), data.get("level", 1)]
	dialog.ok_button_text = "Excluir %s" % data.get("name", "")
	dialog.confirmed.connect(func(): Roster.delete_character(slot))
	add_child(dialog)
	dialog.popup_centered()
