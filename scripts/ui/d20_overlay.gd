class_name D20Overlay
extends Control

var die: MeshInstance3D
var actor_label: Label
var result_label: Label

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	z_index = 1000
	visible = false
	var table_position := CenterContainer.new()
	table_position.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	table_position.offset_top = -65
	table_position.offset_bottom = -65
	add_child(table_position)
	var body := VBoxContainer.new()
	body.custom_minimum_size = Vector2(350, 330)
	body.alignment = BoxContainer.ALIGNMENT_CENTER
	body.add_theme_constant_override("separation", 0)
	table_position.add_child(body)
	actor_label = Label.new()
	actor_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	actor_label.add_theme_font_size_override("font_size", 20)
	actor_label.add_theme_color_override("font_color", Color("ead7aa"))
	actor_label.add_theme_color_override("font_shadow_color", Color("050505"))
	actor_label.add_theme_constant_override("shadow_offset_x", 3)
	actor_label.add_theme_constant_override("shadow_offset_y", 3)
	body.add_child(actor_label)
	var viewport_box := SubViewportContainer.new()
	viewport_box.custom_minimum_size = Vector2(330, 245)
	viewport_box.stretch = true
	viewport_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	body.add_child(viewport_box)
	var viewport := SubViewport.new()
	viewport.size = Vector2i(330, 245)
	viewport.transparent_bg = true
	viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	viewport_box.add_child(viewport)
	var world := Node3D.new()
	viewport.add_child(world)
	die = MeshInstance3D.new()
	die.mesh = _d20_mesh()
	world.add_child(die)
	var wire := MeshInstance3D.new()
	wire.mesh = _d20_wire_mesh()
	die.add_child(wire)
	_add_face_numbers()
	var camera := Camera3D.new()
	camera.position = Vector3(0, 0, 2.75)
	camera.current = true
	world.add_child(camera)
	var key := DirectionalLight3D.new()
	key.rotation_degrees = Vector3(-35, -30, 0)
	key.light_energy = 2.2
	world.add_child(key)
	var fill := OmniLight3D.new()
	fill.position = Vector3(-2, 1, 3)
	fill.light_color = Color("6ca7ff")
	fill.omni_range = 7.0
	fill.light_energy = 4.0
	world.add_child(fill)
	result_label = Label.new()
	result_label.text = "D20"
	result_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	result_label.add_theme_font_size_override("font_size", 34)
	result_label.add_theme_color_override("font_color", Color("f2c960"))
	result_label.add_theme_color_override("font_shadow_color", Color("050505"))
	result_label.add_theme_constant_override("shadow_offset_x", 3)
	result_label.add_theme_constant_override("shadow_offset_y", 3)
	body.add_child(result_label)

func play(event: Dictionary) -> void:
	var actor := String(event.get("actor", "Aventureiro"))
	var action := String(event.get("action", "Ação"))
	var roll := clampi(int(event.get("roll", 1)), 1, 20)
	var enemy := String(event.get("side", "ally")) == "enemy"
	actor_label.text = "%s  •  %s" % [actor.to_upper(), action.to_upper()]
	actor_label.add_theme_color_override("font_color", Color("f08b82") if enemy else Color("84d1ff"))
	result_label.text = "D20 ROLANDO..."
	result_label.add_theme_color_override("font_color", Color("f08b82") if enemy else Color("f2c960"))
	die.rotation_degrees = Vector3(randf_range(-80, 80), randf_range(-80, 80), randf_range(-80, 80))
	visible = true
	var target := die.rotation_degrees + Vector3(randf_range(650, 900), randf_range(760, 1040), randf_range(580, 840))
	var spin := create_tween()
	spin.set_trans(Tween.TRANS_QUINT)
	spin.set_ease(Tween.EASE_OUT)
	spin.tween_property(die, "rotation_degrees", target, 0.62)
	await spin.finished
	var settle := create_tween()
	settle.set_trans(Tween.TRANS_BACK)
	settle.set_ease(Tween.EASE_OUT)
	settle.tween_property(die, "quaternion", _result_orientation(roll), 0.18)
	await settle.finished
	result_label.text = "D20  •  %d%s" % [roll, "  CRÍTICO!" if bool(event.get("critical", false)) else ""]
	await get_tree().create_timer(0.48).timeout
	visible = false

func _points() -> Array[Vector3]:
	var t := (1.0 + sqrt(5.0)) / 2.0
	return [Vector3(-1,t,0),Vector3(1,t,0),Vector3(-1,-t,0),Vector3(1,-t,0),Vector3(0,-1,t),Vector3(0,1,t),Vector3(0,-1,-t),Vector3(0,1,-t),Vector3(t,0,-1),Vector3(t,0,1),Vector3(-t,0,-1),Vector3(-t,0,1)]

func _faces() -> Array[int]:
	return [0,11,5, 0,5,1, 0,1,7, 0,7,10, 0,10,11, 1,5,9, 5,11,4, 11,10,2, 10,7,6, 7,1,8, 3,9,4, 3,4,2, 3,2,6, 3,6,8, 3,8,9, 4,9,5, 2,4,11, 6,2,10, 8,6,7, 9,8,1]

func _face_geometry(face_index: int) -> Dictionary:
	var points := _points()
	var faces := _faces()
	var offset := face_index * 3
	var a: Vector3 = points[faces[offset]].normalized() * 1.42
	var b: Vector3 = points[faces[offset + 1]].normalized() * 1.42
	var c: Vector3 = points[faces[offset + 2]].normalized() * 1.42
	var center := (a + b + c) / 3.0
	var normal := (b - a).cross(c - a).normalized()
	if normal.dot(center) < 0.0:
		normal = -normal
	return {"center":center, "normal":normal}

func _add_face_numbers() -> void:
	for face_index in 20:
		var geometry := _face_geometry(face_index)
		var number := Label3D.new()
		number.text = str(face_index + 1)
		number.font_size = 38
		number.pixel_size = 0.006
		number.outline_size = 4
		number.modulate = Color("2b1607")
		number.outline_modulate = Color("f1d18a")
		number.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		number.position = Vector3(geometry.center) + Vector3(geometry.normal) * 0.025
		die.add_child(number)

func _result_orientation(roll: int) -> Quaternion:
	var geometry := _face_geometry(roll - 1)
	return Quaternion(Vector3(geometry.normal), Vector3.BACK)

func _d20_mesh() -> ArrayMesh:
	var points := _points()
	var faces := _faces()
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	for index in faces:
		surface.add_vertex(points[index].normalized() * 1.42)
	surface.generate_normals()
	var material := StandardMaterial3D.new()
	material.albedo_color = Color("b87b24")
	material.metallic = 0.45
	material.roughness = 0.32
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	surface.set_material(material)
	return surface.commit()

func _d20_wire_mesh() -> ArrayMesh:
	var points := _points()
	var faces := _faces()
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_LINES)
	for face in range(0, faces.size(), 3):
		for edge in 3:
			var a: int = faces[face + edge]
			var b: int = faces[face + ((edge + 1) % 3)]
			surface.add_vertex(points[a].normalized() * 1.425)
			surface.add_vertex(points[b].normalized() * 1.425)
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.albedo_color = Color("4a2609")
	surface.set_material(material)
	return surface.commit()
