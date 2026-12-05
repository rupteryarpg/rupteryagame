extends Node

const DESKTOP_REFERENCE := Vector2i(1920, 1080)
const MOBILE_REFERENCE := Vector2i(430, 800)

var portrait := false

func _ready() -> void:
	get_tree().root.size_changed.connect(_apply)
	_apply()

func _apply() -> void:
	var window := get_window()
	if window == null: return
	var physical := window.size
	if physical.x <= 0 or physical.y <= 0: return
	var next_portrait := physical.y > physical.x
	var reference := MOBILE_REFERENCE if next_portrait else DESKTOP_REFERENCE
	portrait = next_portrait
	if window.content_scale_size != reference:
		window.content_scale_size = reference

func is_portrait() -> bool:
	return portrait
