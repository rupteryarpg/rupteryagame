class_name UIFactory
extends RefCounted

static func add_fantasy_background(host: Control) -> void:
	var background := TextureRect.new()
	background.texture = load("res://assets/card_game/battle_table.png")
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	background.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	background.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	host.add_child(background)
	var veil := ColorRect.new()
	veil.color = Color(0.015, 0.02, 0.025, 0.56)
	veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	host.add_child(veil)

static func page(title: String, subtitle: String = "") -> VBoxContainer:
	var root := VBoxContainer.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 32)
	root.add_theme_constant_override("separation", 20)
	var heading := Label.new()
	heading.text = title
	heading.add_theme_font_size_override("font_size", 42)
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	root.add_child(heading)
	if subtitle != "":
		var sub := Label.new()
		sub.text = subtitle
		sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		sub.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		root.add_child(sub)
	return root

static func button(text: String) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size.y = 76
	return b

static func card_style(color: Color = Color("261f1a"), border: Color = Color("b8843d")) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.border_color = border
	style.set_border_width_all(3)
	style.set_corner_radius_all(12)
	style.content_margin_left = 16
	style.content_margin_right = 16
	style.content_margin_top = 14
	style.content_margin_bottom = 14
	return style
