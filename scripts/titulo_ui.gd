extends Control
## Tela de título do Rupterya MMORPG: mapa do cemitério ao fundo, logo e menu.

const OURO := Color("f0cc76")


func _ready() -> void:
	var fundo := TextureRect.new()
	fundo.texture = load("res://assets/ui/titulo_mapa.png")
	fundo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	fundo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	fundo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	fundo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(fundo)
	# leve movimento de câmera no fundo
	fundo.pivot_offset = get_viewport_rect().size / 2.0
	var tw := create_tween().set_loops()
	tw.tween_property(fundo, "scale", Vector2.ONE * 1.06, 14.0).set_trans(Tween.TRANS_SINE)
	tw.tween_property(fundo, "scale", Vector2.ONE, 14.0).set_trans(Tween.TRANS_SINE)

	var veu := ColorRect.new()
	veu.color = Color(0.02, 0.025, 0.04, 0.55)
	veu.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	veu.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(veu)

	var centro := CenterContainer.new()
	centro.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(centro)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 14)
	col.custom_minimum_size.x = 520
	centro.add_child(col)

	var logo := _rotulo("RUPTERYA", 132, OURO, 14)
	col.add_child(logo)
	col.add_child(_rotulo("M M O R P G", 40, Color("d8e6e0"), 8))
	col.add_child(_rotulo("Crônicas do Cemitério de Terror", 24, Color("9dffbf"), 6))
	var espaco := Control.new()
	espaco.custom_minimum_size.y = 30
	col.add_child(espaco)

	var jogar := _botao("☠  JOGAR")
	jogar.pressed.connect(GameState.open_cemiterio)
	col.add_child(jogar)
	var pers := _botao("PERSONAGENS")
	pers.pressed.connect(GameState.open_slots)
	col.add_child(pers)
	var sair := _botao("SAIR")
	sair.pressed.connect(func(): get_tree().quit())
	col.add_child(sair)
	jogar.grab_focus()

	var dica := _rotulo("WASD anda · mouse mira · 1-4 / clique · Q · Espaço · F habilidades · H troca de herói", 18, Color("b9c4c0"), 4)
	dica.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	dica.grow_horizontal = Control.GROW_DIRECTION_BOTH
	dica.position.y -= 48
	add_child(dica)

	logo.modulate.a = 0.0
	create_tween().tween_property(logo, "modulate:a", 1.0, 1.2)


func _rotulo(texto: String, tam: int, cor: Color, contorno: int) -> Label:
	var l := Label.new()
	l.text = texto
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", tam)
	l.add_theme_color_override("font_color", cor)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9))
	l.add_theme_constant_override("outline_size", contorno)
	return l


func _botao(texto: String) -> Button:
	var b := UIFactory.button(texto)
	b.add_theme_font_size_override("font_size", 28)
	b.add_theme_stylebox_override("normal", UIFactory.card_style(Color("0b1015e6"), Color("57452e")))
	b.add_theme_stylebox_override("hover", UIFactory.card_style(Color("1a1712f0"), Color("b8843d")))
	b.add_theme_stylebox_override("focus", UIFactory.card_style(Color("1a1712f0"), Color("b8843d")))
	b.add_theme_stylebox_override("pressed", UIFactory.card_style(Color("2a1f14f0"), Color("f0cc76")))
	b.add_theme_color_override("font_color", Color("e9dcc0"))
	b.add_theme_color_override("font_hover_color", OURO)
	return b
