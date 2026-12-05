class_name AutoChessBoard
extends Control

signal enemy_selected(index: int)

const DIE_RADIUS := 0.50
const ALLY_BLUE := Color("247fbd")
const ENEMY_RED := Color("b43b3b")

var ally_units: Array[Dictionary] = []
var enemy_units: Array[Dictionary] = []
var selected_enemy := 0
var world: Node3D
var die_body: RigidBody3D
var action_label: Label
var result_label: Label
var units_by_id: Dictionary = {}
var unit_origins: Dictionary = {}

func configure(allies: Array[Dictionary], enemies: Array[Dictionary], selected: int) -> void:
	ally_units = allies.duplicate(true)
	enemy_units = enemies.duplicate(true)
	selected_enemy = selected

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_PASS
	_build_viewport()
	_build_units()

func _build_viewport() -> void:
	var viewport_box := SubViewportContainer.new()
	viewport_box.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	viewport_box.stretch = true
	add_child(viewport_box)
	var viewport := SubViewport.new()
	viewport.size = Vector2i(1100, 600)
	viewport.transparent_bg = true
	viewport.own_world_3d = true
	viewport.physics_object_picking = true
	viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	viewport_box.add_child(viewport)
	world = Node3D.new()
	viewport.add_child(world)
	var camera := Camera3D.new()
	camera.position = Vector3(0, 5.8, 7.2)
	camera.look_at_from_position(camera.position, Vector3(0, 0.25, 0), Vector3.UP)
	camera.fov = 45.0
	camera.current = true
	world.add_child(camera)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -28, 0)
	sun.light_color = Color("ffd69b")
	sun.light_energy = 1.7
	sun.shadow_enabled = true
	world.add_child(sun)
	var fill := OmniLight3D.new()
	fill.position = Vector3(0, 4, 3)
	fill.light_color = Color("76aee8")
	fill.omni_range = 13.0
	fill.light_energy = 3.2
	world.add_child(fill)
	_build_physics_table()
	_build_die()
	_build_labels()

func _build_grid() -> void:
	var mesh := ImmediateMesh.new()
	mesh.surface_begin(Mesh.PRIMITIVE_LINES)
	for x in [-4.5, -1.5, 1.5, 4.5]:
		mesh.surface_add_vertex(Vector3(x, 0.025, -3.0))
		mesh.surface_add_vertex(Vector3(x, 0.025, 3.0))
	for z in [-3.0, -1.0, 1.0, 3.0]:
		mesh.surface_add_vertex(Vector3(-4.5, 0.025, z))
		mesh.surface_add_vertex(Vector3(4.5, 0.025, z))
	mesh.surface_end()
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.albedo_color = Color("d1aa5cab")
	mesh.surface_set_material(0, material)
	var grid := MeshInstance3D.new()
	grid.mesh = mesh
	world.add_child(grid)

func _build_physics_table() -> void:
	_add_static_box(Vector3(0, -0.13, 0), Vector3(9.2, 0.2, 6.2))
	_add_static_box(Vector3(-4.7, 0.65, 0), Vector3(0.2, 1.5, 6.4))
	_add_static_box(Vector3(4.7, 0.65, 0), Vector3(0.2, 1.5, 6.4))
	_add_static_box(Vector3(0, 0.65, -3.2), Vector3(9.4, 1.5, 0.2))
	_add_static_box(Vector3(0, 0.65, 3.2), Vector3(9.4, 1.5, 0.2))

func _add_static_box(position: Vector3, size: Vector3) -> void:
	var body := StaticBody3D.new()
	body.position = position
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	collision.shape = shape
	body.add_child(collision)
	world.add_child(body)

func _build_units() -> void:
	units_by_id.clear()
	unit_origins.clear()
	var rows := [-2.25, 0.0, 2.25]
	for index in 3:
		if index < ally_units.size() and not ally_units[index].is_empty():
			_add_unit(ally_units[index], Vector3(-3.4, 0, rows[index]), true, index)
		if index < enemy_units.size() and not enemy_units[index].is_empty():
			_add_unit(enemy_units[index], Vector3(3.4, 0, rows[index]), false, index)

func _add_unit(data: Dictionary, position: Vector3, ally: bool, index: int) -> void:
	var unit := Node3D.new()
	unit.position = position
	world.add_child(unit)
	var fallback_id := ("ally_" if ally else "enemy_") + str(index)
	var unit_id := String(data.get("id", fallback_id))
	units_by_id[unit_id] = unit
	unit_origins[unit_id] = position
	_add_contact_shadow(unit, String(data.get("kind", "")) == "pet")
	var sprite := Sprite3D.new()
	sprite.texture = load(String(data.get("art", "")))
	sprite.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.pixel_size = 0.00145 if String(data.get("kind", "")) != "pet" else 0.00125
	sprite.position.y = 1.18 if String(data.get("kind", "")) != "pet" else 0.9
	sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	unit.add_child(sprite)
	unit.set_meta("sprite", sprite)
	if not ally:
		var area := Area3D.new()
		area.input_ray_pickable = true
		var collision := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(1.5, 2.5, 1.0)
		collision.shape = shape
		collision.position.y = 1.15
		area.add_child(collision)
		area.input_event.connect(_on_enemy_input.bind(index))
		unit.add_child(area)

func _add_contact_shadow(unit: Node3D, pet: bool) -> void:
	var gradient := Gradient.new()
	gradient.offsets = PackedFloat32Array([0.0, 0.58, 1.0])
	gradient.colors = PackedColorArray([Color("00000070"), Color("00000038"), Color("00000000")])
	var texture := GradientTexture2D.new()
	texture.width = 128
	texture.height = 128
	texture.fill = GradientTexture2D.FILL_RADIAL
	texture.fill_from = Vector2(0.5, 0.5)
	texture.fill_to = Vector2(1.0, 0.5)
	texture.gradient = gradient
	var shadow := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = Vector2(1.2, 0.72) if not pet else Vector2(1.45, 0.82)
	shadow.mesh = quad
	shadow.rotation_degrees.x = -90.0
	shadow.position.y = 0.018
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.albedo_texture = texture
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	shadow.material_override = material
	unit.add_child(shadow)

func _on_enemy_input(_camera: Node, event: InputEvent, _event_position: Vector3, _normal: Vector3, _shape_idx: int, index: int) -> void:
	if event is InputEventMouseButton and event.pressed:
		enemy_selected.emit(index)

func _build_die() -> void:
	die_body = RigidBody3D.new()
	die_body.mass = 0.38
	die_body.gravity_scale = 1.36
	die_body.linear_damp = 0.62
	die_body.angular_damp = 0.92
	die_body.continuous_cd = true
	die_body.freeze = true
	die_body.visible = false
	var physics := PhysicsMaterial.new()
	physics.bounce = 0.46
	physics.friction = 0.72
	die_body.physics_material_override = physics
	world.add_child(die_body)
	var mesh_instance := MeshInstance3D.new()
	mesh_instance.mesh = _d20_mesh()
	die_body.add_child(mesh_instance)
	var wire := MeshInstance3D.new()
	wire.mesh = _d20_wire_mesh()
	die_body.add_child(wire)
	var collision := CollisionShape3D.new()
	var shape := ConvexPolygonShape3D.new()
	var scaled_points := PackedVector3Array()
	for point in _points():
		scaled_points.append(point.normalized() * DIE_RADIUS)
	shape.points = scaled_points
	collision.shape = shape
	die_body.add_child(collision)
	_add_die_numbers()

func _build_labels() -> void:
	action_label = Label.new()
	action_label.set_anchors_preset(Control.PRESET_TOP_WIDE)
	action_label.offset_top = 18
	action_label.offset_bottom = 52
	action_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	action_label.add_theme_font_size_override("font_size", 19)
	action_label.add_theme_color_override("font_shadow_color", Color.BLACK)
	action_label.add_theme_constant_override("shadow_offset_x", 3)
	action_label.add_theme_constant_override("shadow_offset_y", 3)
	action_label.visible = false
	add_child(action_label)
	result_label = Label.new()
	result_label.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	result_label.offset_top = -62
	result_label.offset_bottom = -20
	result_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	result_label.add_theme_font_size_override("font_size", 30)
	result_label.add_theme_color_override("font_shadow_color", Color.BLACK)
	result_label.add_theme_constant_override("shadow_offset_x", 3)
	result_label.add_theme_constant_override("shadow_offset_y", 3)
	result_label.visible = false
	add_child(result_label)

func roll_d20(event: Dictionary) -> void:
	var roll := clampi(int(event.get("roll", 1)), 1, 20)
	var enemy := String(event.get("side", "ally")) == "enemy"
	var color := Color("f08b82") if enemy else Color("84d1ff")
	action_label.text = "%s  •  %s" % [String(event.get("actor", "Aventureiro")).to_upper(), String(event.get("action", "Ação")).to_upper()]
	action_label.add_theme_color_override("font_color", color)
	result_label.text = "D20 ROLANDO..."
	result_label.add_theme_color_override("font_color", Color("f08b82") if enemy else Color("f2c960"))
	action_label.visible = true
	result_label.visible = true
	die_body.freeze = true
	die_body.position = Vector3(2.45 if enemy else -2.45, 1.45, randf_range(-0.65, 0.65))
	die_body.rotation_degrees = Vector3(randf_range(-180, 180), randf_range(-180, 180), randf_range(-180, 180))
	die_body.linear_velocity = Vector3.ZERO
	die_body.angular_velocity = Vector3.ZERO
	die_body.visible = true
	die_body.freeze = false
	die_body.sleeping = false
	var direction := -1.0 if enemy else 1.0
	die_body.apply_central_impulse(Vector3(direction * randf_range(0.95, 1.25), randf_range(0.78, 1.05), randf_range(-0.32, 0.32)))
	die_body.apply_torque_impulse(Vector3(randf_range(1.0, 1.8), randf_range(1.25, 2.20), randf_range(1.0, 1.9)))
	await get_tree().create_timer(1.38).timeout
	die_body.freeze = true
	var settle := create_tween()
	settle.set_parallel(true)
	settle.set_trans(Tween.TRANS_BACK)
	settle.set_ease(Tween.EASE_OUT)
	settle.tween_property(die_body, "quaternion", _result_orientation(roll), 0.24)
	settle.tween_property(die_body, "position:y", DIE_RADIUS + 0.02, 0.24)
	await settle.finished
	result_label.text = "D20  •  %d%s" % [roll, "  CRÍTICO!" if bool(event.get("critical", false)) else ""]
	await get_tree().create_timer(0.34).timeout
	die_body.visible = false
	await _animate_event(event)
	await get_tree().create_timer(0.16).timeout
	action_label.visible = false
	result_label.visible = false

func _animate_event(event: Dictionary) -> void:
	var hit_count := maxi(1, int(event.get("hit_count", 1)))
	var animation := String(event.get("animation", "melee" if String(event.get("kind", "support")) == "attack" else "support"))
	if hit_count > 1 and not animation.begins_with("area_"):
		var hit_damages: Array = event.get("hit_damages", [])
		for hit_index in hit_count:
			if hit_index + 1 == int(event.get("extra_roll_hit", 0)):
				await _roll_bonus_d20(event, hit_index + 1)
			var hit_event := event.duplicate(true)
			hit_event["damage"] = int(hit_damages[hit_index]) if hit_index < hit_damages.size() else int(event.get("damage", 0))
			hit_event["critical"] = bool(event.get("bonus_critical", false)) if hit_index + 1 == int(event.get("extra_roll_hit", 0)) else bool(event.get("primary_critical", event.get("critical", false)))
			await _animate_single_event(hit_event, animation)
		return
	await _animate_single_event(event, animation)

func _animate_single_event(event: Dictionary, animation: String) -> void:
	match animation:
		"ranged": await _animate_ranged(event, false)
		"area_ranged": await _animate_area_ranged(event)
		"area_melee": await _animate_area_melee(event)
		"defense": await _animate_defense(event)
		"interrupt": await _animate_interrupt(event)
		"melee": await _animate_attack(event)
		_: await _animate_support(event)

func _roll_bonus_d20(event: Dictionary, hit_number: int) -> void:
	var roll := clampi(int(event.get("bonus_roll", 1)), 1, 20)
	var enemy := String(event.get("side", "ally")) == "enemy"
	action_label.text = "%s  •  ROLAGEM EXTRA NO %dº ACERTO" % [String(event.get("actor", "Aventureiro")).to_upper(), hit_number]
	result_label.text = "SEGUNDO D20 ROLANDO..."
	die_body.freeze = true
	die_body.position = Vector3(2.15 if enemy else -2.15, 1.32, randf_range(-0.5, 0.5))
	die_body.rotation_degrees = Vector3(randf_range(-180, 180), randf_range(-180, 180), randf_range(-180, 180))
	die_body.linear_velocity = Vector3.ZERO
	die_body.angular_velocity = Vector3.ZERO
	die_body.visible = true
	die_body.freeze = false
	die_body.sleeping = false
	var direction := -1.0 if enemy else 1.0
	die_body.apply_central_impulse(Vector3(direction * randf_range(0.92, 1.18), randf_range(0.74, 0.98), randf_range(-0.28, 0.28)))
	die_body.apply_torque_impulse(Vector3(randf_range(1.0, 1.7), randf_range(1.2, 2.0), randf_range(1.0, 1.8)))
	await get_tree().create_timer(1.18).timeout
	die_body.freeze = true
	var settle := create_tween()
	settle.set_parallel(true)
	settle.set_trans(Tween.TRANS_BACK)
	settle.set_ease(Tween.EASE_OUT)
	settle.tween_property(die_body, "quaternion", _result_orientation(roll), 0.22)
	settle.tween_property(die_body, "position:y", DIE_RADIUS + 0.02, 0.22)
	await settle.finished
	result_label.text = "D20  •  %d + %d = %d" % [int(event.get("roll", 1)), roll, int(event.get("combined_roll", int(event.get("roll", 1)) + roll))]
	await get_tree().create_timer(0.34).timeout
	die_body.visible = false

func _animate_attack(event: Dictionary) -> void:
	var actor_id := String(event.get("actor_id", ""))
	var target_id := String(event.get("target_id", ""))
	if not units_by_id.has(actor_id) or not units_by_id.has(target_id):
		return
	var actor: Node3D = units_by_id[actor_id]
	var target: Node3D = units_by_id[target_id]
	if not is_instance_valid(actor) or not is_instance_valid(target):
		return
	var origin: Vector3 = unit_origins[actor_id]
	var target_origin: Vector3 = unit_origins[target_id]
	var direction := (target_origin - origin).normalized()
	var contact := target_origin - direction * 1.15
	contact.y = origin.y
	var approach := create_tween()
	approach.set_parallel(true)
	approach.set_trans(Tween.TRANS_QUAD)
	approach.set_ease(Tween.EASE_IN_OUT)
	approach.tween_property(actor, "position", contact, 0.38)
	approach.tween_property(actor, "scale", Vector3(1.07, 1.07, 1.07), 0.38)
	await approach.finished
	await _play_impact(target, target_origin, int(event.get("damage", 0)), bool(event.get("critical", false)))
	var retreat := create_tween()
	retreat.set_parallel(true)
	retreat.set_trans(Tween.TRANS_QUAD)
	retreat.set_ease(Tween.EASE_IN_OUT)
	retreat.tween_property(actor, "position", origin, 0.36)
	retreat.tween_property(actor, "scale", Vector3.ONE, 0.36)
	await retreat.finished

func _animate_ranged(event: Dictionary, area: bool) -> void:
	var actor_id := String(event.get("actor_id", ""))
	var target_id := String(event.get("target_id", ""))
	if not units_by_id.has(actor_id) or not units_by_id.has(target_id):
		return
	var actor: Node3D = units_by_id[actor_id]
	var target: Node3D = units_by_id[target_id]
	if not is_instance_valid(actor) or not is_instance_valid(target):
		return
	var origin: Vector3 = unit_origins[actor_id]
	var target_origin: Vector3 = unit_origins[target_id]
	var side := -1.0 if origin.x < target_origin.x else 1.0
	var draw := create_tween()
	draw.set_parallel(true)
	draw.tween_property(actor, "position:x", origin.x + side * 0.18, 0.22)
	draw.tween_property(actor, "scale", Vector3(1.05, 1.05, 1.05), 0.22)
	await draw.finished
	var projectile := _make_projectile(String(event.get("damage_type", "fisico")), area)
	var start := origin + Vector3(-side * 0.42, 1.38, 0)
	var destination := target_origin + Vector3(0, 1.20, 0)
	if area:
		start = target_origin + Vector3(-side * 0.62, 4.15, -0.38)
	projectile.position = start
	world.add_child(projectile)
	var flight := create_tween()
	flight.set_trans(Tween.TRANS_QUAD)
	flight.set_ease(Tween.EASE_IN)
	flight.tween_property(projectile, "position", destination, 0.46 if area else 0.38)
	await flight.finished
	projectile.queue_free()
	await _play_impact(target, target_origin, int(event.get("damage", 0)), bool(event.get("critical", false)))
	var recover := create_tween()
	recover.set_parallel(true)
	recover.tween_property(actor, "position", origin, 0.22)
	recover.tween_property(actor, "scale", Vector3.ONE, 0.22)
	await recover.finished

func _animate_area_ranged(event: Dictionary) -> void:
	var actor_id := String(event.get("actor_id", ""))
	if not units_by_id.has(actor_id):
		return
	var actor: Node3D = units_by_id[actor_id]
	if not is_instance_valid(actor):
		return
	var origin: Vector3 = unit_origins[actor_id]
	var target_ids: Array = event.get("target_ids", [event.get("target_id", "")])
	var damages: Array = event.get("damages", [event.get("damage", 0)])
	var valid_targets: Array[Node3D] = []
	var target_origins: Array[Vector3] = []
	var draw := create_tween()
	draw.set_parallel(true)
	draw.tween_property(actor, "position:x", origin.x - 0.18 if origin.x < 0.0 else origin.x + 0.18, 0.22)
	draw.tween_property(actor, "scale", Vector3(1.06, 1.06, 1.06), 0.22)
	await draw.finished
	var last_flight: Tween
	for target_id_value in target_ids:
		var target_id := String(target_id_value)
		if not units_by_id.has(target_id): continue
		var target: Node3D = units_by_id[target_id]
		if not is_instance_valid(target): continue
		var target_origin: Vector3 = unit_origins[target_id]
		valid_targets.append(target)
		target_origins.append(target_origin)
		var projectile := _make_projectile(String(event.get("damage_type", "fisico")), true)
		projectile.position = target_origin + Vector3(randf_range(-0.55, 0.55), 4.15, randf_range(-0.35, 0.35))
		world.add_child(projectile)
		var flight := create_tween()
		flight.set_trans(Tween.TRANS_QUAD)
		flight.set_ease(Tween.EASE_IN)
		flight.tween_property(projectile, "position", target_origin + Vector3(0, 1.15, 0), 0.48)
		flight.finished.connect(projectile.queue_free)
		last_flight = flight
	if last_flight != null:
		await last_flight.finished
	for target_index in valid_targets.size():
		var damage := int(damages[target_index]) if target_index < damages.size() else int(event.get("damage", 0))
		await _play_impact(valid_targets[target_index], target_origins[target_index], damage, bool(event.get("critical", false)))
	var recover := create_tween()
	recover.set_parallel(true)
	recover.tween_property(actor, "position", origin, 0.22)
	recover.tween_property(actor, "scale", Vector3.ONE, 0.22)
	await recover.finished

func _make_projectile(damage_type: String, area: bool) -> MeshInstance3D:
	var projectile := MeshInstance3D.new()
	if damage_type == "fisico":
		var arrow := CylinderMesh.new()
		arrow.top_radius = 0.026
		arrow.bottom_radius = 0.026
		arrow.height = 0.88 if area else 0.72
		arrow.radial_segments = 8
		projectile.mesh = arrow
		projectile.rotation_degrees = Vector3(0, 0, 14 if area else 90)
	else:
		var orb := SphereMesh.new()
		orb.radius = 0.14
		orb.height = 0.28
		projectile.mesh = orb
	var colors := {"fisico":Color("e4bd67"), "arcano":Color("69a9ff"), "fogo":Color("ff6a31"), "gelo":Color("72dcff"), "sagrado":Color("fff0a0"), "necro":Color("bd72ed"), "natureza":Color("71d56b"), "raio":Color("72f1ff")}
	var color: Color = colors.get(damage_type, Color("e4bd67"))
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.emission_enabled = true
	material.emission = color
	material.emission_energy_multiplier = 0.85 if damage_type == "fisico" else 1.55
	projectile.material_override = material
	return projectile

func _animate_area_melee(event: Dictionary) -> void:
	var target_id := String(event.get("target_id", ""))
	if units_by_id.has(target_id):
		_show_combat_word(unit_origins[target_id] + Vector3(0, 2.65, 0), "ÁREA", Color("ffb33c"))
	await _animate_attack(event)
	var target_ids: Array = event.get("target_ids", [])
	var damages: Array = event.get("damages", [])
	for target_index in range(1, target_ids.size()):
		var other_id := String(target_ids[target_index])
		if not units_by_id.has(other_id): continue
		var other: Node3D = units_by_id[other_id]
		if not is_instance_valid(other): continue
		var damage := int(damages[target_index]) if target_index < damages.size() else int(event.get("damage", 0))
		await _play_impact(other, unit_origins[other_id], damage, bool(event.get("critical", false)))

func _animate_interrupt(event: Dictionary) -> void:
	var target_id := String(event.get("target_id", ""))
	if units_by_id.has(target_id):
		_show_combat_word(unit_origins[target_id] + Vector3(0, 2.65, 0), "INTERRUPÇÃO", Color("ff9b38"))
	await _animate_attack(event)

func _animate_defense(event: Dictionary) -> void:
	var actor_id := String(event.get("actor_id", ""))
	if not units_by_id.has(actor_id):
		return
	var actor: Node3D = units_by_id[actor_id]
	if not is_instance_valid(actor):
		return
	var origin: Vector3 = unit_origins[actor_id]
	var shield := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = 0.92
	mesh.height = 1.84
	shield.mesh = mesh
	shield.position = origin + Vector3(0, 1.05, 0)
	shield.scale = Vector3(0.15, 0.15, 0.15)
	var material := StandardMaterial3D.new()
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.albedo_color = Color("55b9ff58")
	material.emission_enabled = true
	material.emission = Color("3d9be8")
	material.emission_energy_multiplier = 1.25
	shield.material_override = material
	world.add_child(shield)
	_show_combat_word(origin + Vector3(0, 2.55, 0), "DEFESA", Color("75c8ff"))
	var guard := create_tween()
	guard.tween_property(shield, "scale", Vector3.ONE, 0.24).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	guard.tween_interval(0.28)
	guard.tween_property(shield, "scale", Vector3(0.08, 0.08, 0.08), 0.22)
	await guard.finished
	shield.queue_free()

func _show_combat_word(position: Vector3, word: String, color: Color) -> void:
	var label := Label3D.new()
	label.text = word
	label.font_size = 46
	label.pixel_size = 0.0055
	label.outline_size = 7
	label.modulate = color
	label.outline_modulate = Color("100805")
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.position = position
	world.add_child(label)
	var tween := create_tween()
	tween.set_parallel(true)
	tween.tween_property(label, "position:y", position.y + 0.45, 0.58)
	tween.tween_property(label, "modulate:a", 0.0, 0.58).set_delay(0.18)
	tween.finished.connect(label.queue_free)

func _play_impact(target: Node3D, origin: Vector3, damage: int, critical: bool) -> void:
	var sprite: Sprite3D = target.get_meta("sprite") as Sprite3D
	if sprite != null:
		sprite.modulate = Color("ff8b7f") if not critical else Color("fff09a")
	var hit_direction := -1.0 if origin.x > 0.0 else 1.0
	var shake := create_tween()
	shake.tween_property(target, "position:x", origin.x + hit_direction * 0.22, 0.07)
	shake.tween_property(target, "position:x", origin.x - hit_direction * 0.12, 0.07)
	shake.tween_property(target, "position:x", origin.x, 0.08)
	_show_floating_damage(origin, damage, critical)
	await shake.finished
	if sprite != null:
		sprite.modulate = Color.WHITE
	await get_tree().create_timer(0.26).timeout

func _show_floating_damage(origin: Vector3, damage: int, critical: bool) -> void:
	var floating := Label3D.new()
	floating.text = "-%d%s" % [damage, "  CRÍTICO" if critical else ""]
	floating.font_size = 66 if critical else 58
	floating.pixel_size = 0.006
	floating.outline_size = 8
	floating.modulate = Color("ffd05a") if critical else Color("ff6c63")
	floating.outline_modulate = Color("240805")
	floating.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	floating.position = origin + Vector3(0, 2.15, 0)
	world.add_child(floating)
	var rise := create_tween()
	rise.set_parallel(true)
	rise.tween_property(floating, "position:y", floating.position.y + 0.72, 0.62)
	rise.tween_property(floating, "modulate:a", 0.0, 0.62).set_delay(0.20)
	rise.finished.connect(floating.queue_free)

func _animate_support(event: Dictionary) -> void:
	var actor_id := String(event.get("actor_id", ""))
	if not units_by_id.has(actor_id):
		return
	var actor: Node3D = units_by_id[actor_id]
	if not is_instance_valid(actor):
		return
	var pulse := create_tween()
	pulse.tween_property(actor, "scale", Vector3(1.10, 1.10, 1.10), 0.18)
	pulse.tween_property(actor, "scale", Vector3.ONE, 0.24)
	await pulse.finished

func _metal_material(color: Color, metallic: float) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.metallic = metallic
	material.roughness = 0.34
	return material

func _emissive_material(color: Color, energy: float) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.emission_enabled = true
	material.emission = color
	material.emission_energy_multiplier = energy
	return material

func _points() -> Array[Vector3]:
	var t := (1.0 + sqrt(5.0)) / 2.0
	return [Vector3(-1,t,0),Vector3(1,t,0),Vector3(-1,-t,0),Vector3(1,-t,0),Vector3(0,-1,t),Vector3(0,1,t),Vector3(0,-1,-t),Vector3(0,1,-t),Vector3(t,0,-1),Vector3(t,0,1),Vector3(-t,0,-1),Vector3(-t,0,1)]

func _faces() -> Array[int]:
	return [0,11,5, 0,5,1, 0,1,7, 0,7,10, 0,10,11, 1,5,9, 5,11,4, 11,10,2, 10,7,6, 7,1,8, 3,9,4, 3,4,2, 3,2,6, 3,6,8, 3,8,9, 4,9,5, 2,4,11, 6,2,10, 8,6,7, 9,8,1]

func _face_geometry(face_index: int) -> Dictionary:
	var points := _points()
	var faces := _faces()
	var offset := face_index * 3
	var a: Vector3 = points[faces[offset]].normalized() * DIE_RADIUS
	var b: Vector3 = points[faces[offset + 1]].normalized() * DIE_RADIUS
	var c: Vector3 = points[faces[offset + 2]].normalized() * DIE_RADIUS
	var center := (a + b + c) / 3.0
	var normal := (b - a).cross(c - a).normalized()
	if normal.dot(center) < 0.0:
		normal = -normal
	return {"center":center, "normal":normal}

func _add_die_numbers() -> void:
	for face_index in 20:
		var geometry := _face_geometry(face_index)
		var number := Label3D.new()
		number.text = str(face_index + 1)
		number.font_size = 42
		number.pixel_size = 0.004
		number.outline_size = 3
		number.modulate = Color("291405")
		number.outline_modulate = Color("f2d38c")
		number.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		number.position = Vector3(geometry.center) + Vector3(geometry.normal) * 0.012
		die_body.add_child(number)

func _result_orientation(roll: int) -> Quaternion:
	var geometry := _face_geometry(roll - 1)
	return Quaternion(Vector3(geometry.normal), Vector3.UP)

func _d20_mesh() -> ArrayMesh:
	var points := _points()
	var faces := _faces()
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	for index in faces:
		surface.add_vertex(points[index].normalized() * DIE_RADIUS)
	surface.generate_normals()
	var material := _metal_material(Color("d89a32"), 0.28)
	material.emission_enabled = true
	material.emission = Color("a96318")
	material.emission_energy_multiplier = 0.65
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
			surface.add_vertex(points[a].normalized() * (DIE_RADIUS + 0.003))
			surface.add_vertex(points[b].normalized() * (DIE_RADIUS + 0.003))
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.albedo_color = Color("4a2609")
	surface.set_material(material)
	return surface.commit()
