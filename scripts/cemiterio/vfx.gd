extends RefCounted
## VFX do Rupterya, feitos do zero no estilo low-poly do jogo:
## partículas são malhas facetadas (cristais, faíscas alongadas, cubos de detrito, bolhas de fumaça),
## cores saturadas com brilho aditivo, ondas de choque em anel e marcas no chão.
## Tudo usa CPUParticles3D (funciona no renderer de compatibilidade).

static var _malhas := {}
static var _mats := {}


# ------------------------------------------------------------------ peças básicas
static func malha(tipo: String) -> Mesh:
	if _malhas.has(tipo): return _malhas[tipo]
	var m: Mesh
	match tipo:
		"cristal":                       # chama / brasa facetada
			var s := SphereMesh.new()
			s.radial_segments = 5
			s.rings = 2
			s.radius = 0.5
			s.height = 1.0
			m = s
		"faisca":                        # alongada em Y (alinha com a velocidade)
			var b := BoxMesh.new()
			b.size = Vector3(0.06, 0.5, 0.06)
			m = b
		"cubo":                          # detrito, terra, ossinhos
			var b := BoxMesh.new()
			b.size = Vector3.ONE * 0.5
			m = b
		"estilhaco":                     # gelo / lasca
			var p := PrismMesh.new()
			p.size = Vector3(0.35, 1.0, 0.35)
			m = p
		"fumaca":
			var s := SphereMesh.new()
			s.radial_segments = 7
			s.rings = 4
			s.radius = 0.5
			s.height = 1.0
			m = s
	_malhas[tipo] = m
	return m


## "brilho" = aditivo sem luz (fogo, faíscas, magia) · "fumaca" = transparente · "solido" = detrito com luz
static func material(tipo: String) -> StandardMaterial3D:
	if _mats.has(tipo): return _mats[tipo]
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	match tipo:
		"brilho":
			m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
			m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			m.no_depth_test = false
		"fumaca":
			m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		"solido":
			m.roughness = 0.9
	_mats[tipo] = m
	return m


static func gradiente(cores: Array) -> Gradient:
	var offs := PackedFloat32Array()
	var cols := PackedColorArray()
	for i in cores.size():
		offs.append(float(i) / maxf(cores.size() - 1, 1))
		cols.append(cores[i])
	var g := Gradient.new()
	g.offsets = offs
	g.colors = cols
	return g


static func curva(pontos: Array) -> Curve:
	var c := Curve.new()
	for p in pontos: c.add_point(p)
	return c


## Emissor genérico. Chaves: qtd, vida, malha, mat, dir, espalhar, vel (Vector2 min/max), grav, amortecer,
## tam (Vector2), curva, cores, raio, alinhar, girar, explosao, one_shot
static func rajada(pai: Node, pos: Vector3, o: Dictionary) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	var unico: bool = o.get("one_shot", true)
	p.one_shot = unico
	p.amount = o.get("qtd", 16)
	p.lifetime = o.get("vida", 0.6)
	p.explosiveness = o.get("explosao", 1.0 if unico else 0.0)
	p.lifetime_randomness = o.get("var_vida", 0.4)
	p.mesh = malha(o.get("malha", "cristal"))
	p.material_override = material(o.get("mat", "brilho"))
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	p.direction = o.get("dir", Vector3.UP)
	p.spread = o.get("espalhar", 180.0)
	var vel: Vector2 = o.get("vel", Vector2(2, 5))
	p.initial_velocity_min = vel.x
	p.initial_velocity_max = vel.y
	p.gravity = o.get("grav", Vector3(0, -9.8, 0))
	var am: float = o.get("amortecer", 0.0)
	p.damping_min = am
	p.damping_max = am
	var tam: Vector2 = o.get("tam", Vector2(0.15, 0.3))
	p.scale_amount_min = tam.x
	p.scale_amount_max = tam.y
	p.scale_amount_curve = o.get("curva", curva([Vector2(0, 1), Vector2(1, 0)]))
	p.color_ramp = gradiente(o.get("cores", [Color(1, 0.8, 0.4), Color(1, 0.3, 0.05, 0)]))
	var raio: float = o.get("raio", 0.05)
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	p.emission_sphere_radius = raio
	if o.get("alinhar", false): p.particle_flag_align_y = true
	if o.get("girar", true) and not o.get("alinhar", false):
		p.particle_flag_rotate_y = true
		p.angular_velocity_min = -360
		p.angular_velocity_max = 360
		p.angle_min = 0
		p.angle_max = 360
	p.local_coords = false
	pai.add_child(p)
	p.position = pos
	p.emitting = true
	if unico and pai.is_inside_tree():
		pai.get_tree().create_timer(p.lifetime * 1.5 + 0.3).timeout.connect(p.queue_free)
	return p


## Solta um rastro que estava preso num projétil: para de emitir e some quando as partículas acabam.
static func soltar(rastro: CPUParticles3D, mundo: Node) -> void:
	if rastro == null or not is_instance_valid(rastro): return
	var gt := rastro.global_transform
	rastro.get_parent().remove_child(rastro)
	mundo.add_child(rastro)
	rastro.global_transform = gt
	rastro.emitting = false
	mundo.get_tree().create_timer(rastro.lifetime + 0.3).timeout.connect(rastro.queue_free)


static func _mat_flat(cor: Color, aditivo := true) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	if aditivo: m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.albedo_color = cor
	return m


## Onda de choque: anel achatado que abre e some.
static func anel(pai: Node, pos: Vector3, raio: float, cor: Color, dur := 0.45, espessura := 0.12) -> void:
	var a := MeshInstance3D.new()
	var t := TorusMesh.new()
	t.inner_radius = 1.0 - espessura
	t.outer_radius = 1.0
	t.rings = 24
	t.ring_segments = 4
	a.mesh = t
	var mat := _mat_flat(cor)
	a.material_override = mat
	a.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(a)
	a.position = pos
	a.scale = Vector3(0.15, 0.4, 0.15)
	var tw := a.create_tween().set_parallel()
	tw.tween_property(a, "scale", Vector3(raio, 0.4, raio), dur).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_EXPO)
	tw.tween_property(mat, "albedo_color:a", 0.0, dur * 1.2).set_ease(Tween.EASE_IN)
	tw.chain().tween_callback(a.queue_free)


## Clarão: bola facetada que cresce rápido e apaga (o "pop" do impacto).
static func clarao(pai: Node, pos: Vector3, raio: float, cor: Color, dur := 0.22) -> void:
	var m := MeshInstance3D.new()
	m.mesh = malha("cristal")
	var mat := _mat_flat(cor)
	m.material_override = mat
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	m.position = pos
	m.scale = Vector3.ONE * raio * 0.3
	m.rotation = Vector3(randf() * TAU, randf() * TAU, 0)
	var tw := m.create_tween().set_parallel()
	tw.tween_property(m, "scale", Vector3.ONE * raio * 2.0, dur).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	tw.tween_property(mat, "albedo_color:a", 0.0, dur).set_ease(Tween.EASE_IN)
	tw.chain().tween_callback(m.queue_free)


## Marca no chão (queimado, gelo) que some devagar.
static func marca_chao(pai: Node, pos: Vector3, raio: float, cor: Color, dur := 6.0) -> void:
	var m := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = raio
	c.bottom_radius = raio
	c.height = 0.01
	c.radial_segments = 9          # borda poligonal, no estilo do kit
	c.rings = 1
	m.mesh = c
	var mat := _mat_flat(cor, false)
	m.material_override = mat
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	m.position = Vector3(pos.x, 0.045 + randf() * 0.01, pos.z)
	m.rotation.y = randf() * TAU
	var tw := m.create_tween()
	tw.tween_interval(dur * 0.6)
	tw.tween_property(mat, "albedo_color:a", 0.0, dur * 0.4)
	tw.tween_callback(m.queue_free)


static func luz(pai: Node, pos: Vector3, cor: Color, energia: float, alcance: float, dur: float) -> void:
	var l := OmniLight3D.new()
	l.light_color = cor
	l.light_energy = energia
	l.omni_range = alcance
	pai.add_child(l)
	l.position = pos
	var tw := l.create_tween()
	tw.tween_property(l, "light_energy", 0.0, dur)
	tw.tween_callback(l.queue_free)


## Número de dano que sobe e some.
static func numero(pai: Node, pos: Vector3, valor: float, cor := Color("ffffff"), grande := false) -> void:
	var l := Label3D.new()
	l.text = str(int(round(valor)))
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test = true
	l.fixed_size = false
	l.pixel_size = 0.009 if grande else 0.006
	l.font_size = 64
	l.outline_size = 18
	l.modulate = cor
	l.outline_modulate = Color(0.05, 0.02, 0.02, 1)
	l.render_priority = 10
	l.outline_render_priority = 9
	pai.add_child(l)
	l.position = pos + Vector3(randf_range(-0.3, 0.3), 0, randf_range(-0.2, 0.2))
	l.scale = Vector3.ONE * 0.4
	var tw := l.create_tween().set_parallel()
	tw.tween_property(l, "scale", Vector3.ONE * (1.25 if grande else 1.0), 0.12).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_property(l, "position:y", l.position.y + 1.1, 0.8).set_ease(Tween.EASE_OUT)
	tw.tween_property(l, "modulate:a", 0.0, 0.35).set_delay(0.5)
	tw.tween_property(l, "outline_modulate:a", 0.0, 0.35).set_delay(0.5)
	tw.chain().tween_callback(l.queue_free)


# ------------------------------------------------------------------ efeitos compostos
const FOGO := [Color(1.0, 0.95, 0.6, 1.0), Color(1.0, 0.6, 0.15, 0.95), Color(0.9, 0.2, 0.05, 0.7), Color(0.25, 0.05, 0.02, 0.0)]
const FUMACA := [Color(0.25, 0.23, 0.22, 0.0), Color(0.22, 0.2, 0.2, 0.55), Color(0.15, 0.14, 0.14, 0.0)]
const FAISCAS := [Color(1.0, 0.95, 0.7, 1.0), Color(1.0, 0.55, 0.1, 0.0)]
const GELO := [Color(0.9, 1.0, 1.0, 1.0), Color(0.45, 0.85, 1.0, 0.9), Color(0.2, 0.5, 1.0, 0.0)]
const OSSO := [Color("e8dfc8"), Color("cfc3a6")]


## Rastro da bola de fogo (preso no projétil).
static func rastro_fogo(no: Node3D, escala := 1.0) -> CPUParticles3D:
	var r := rajada(no, Vector3.ZERO, {"one_shot": false, "qtd": int(28 * escala), "vida": 0.45, "malha": "cristal",
		"vel": Vector2(0.2, 0.8), "grav": Vector3(0, 2.2, 0), "tam": Vector2(0.22, 0.38) * escala, "raio": 0.12 * escala,
		"cores": FOGO})
	# brasas que ficam para trás
	rajada(r, Vector3.ZERO, {"one_shot": false, "qtd": int(10 * escala), "vida": 0.7, "malha": "faisca", "alinhar": true,
		"vel": Vector2(0.5, 1.6), "grav": Vector3(0, -2.0, 0), "tam": Vector2(0.25, 0.45), "raio": 0.15 * escala, "cores": FAISCAS})
	return r


static func impacto_fogo(pai: Node, pos: Vector3, escala := 1.0) -> void:
	clarao(pai, pos, 0.7 * escala, Color(1.0, 0.75, 0.35, 0.9))
	rajada(pai, pos, {"qtd": int(18 * escala), "vida": 0.5, "vel": Vector2(1.5, 4.0) * escala, "grav": Vector3(0, 1.5, 0),
		"amortecer": 4.0, "tam": Vector2(0.2, 0.4) * escala, "cores": FOGO})
	rajada(pai, pos, {"qtd": int(14 * escala), "vida": 0.55, "malha": "faisca", "alinhar": true, "vel": Vector2(4, 8) * escala,
		"grav": Vector3(0, -9.8, 0), "tam": Vector2(0.3, 0.5), "cores": FAISCAS})
	rajada(pai, pos + Vector3(0, 0.2, 0), {"qtd": 6, "vida": 1.2, "malha": "fumaca", "mat": "fumaca", "vel": Vector2(0.3, 1.0),
		"grav": Vector3(0, 1.2, 0), "tam": Vector2(0.4, 0.7) * escala, "curva": curva([Vector2(0, 0.4), Vector2(1, 1.2)]),
		"cores": FUMACA})
	anel(pai, Vector3(pos.x, 0.12, pos.z), 1.4 * escala, Color(1.0, 0.5, 0.15, 0.8))
	luz(pai, pos, Color("ff7a1a"), 3.5, 4.0 * escala, 0.3)


## Explosão grande (dinamite, meteoro): clarão, bola de fogo, fumaça, terra, faíscas, onda e marca queimada.
static func explosao(pai: Node, pos: Vector3, raio: float) -> void:
	var c := Vector3(pos.x, 0.3, pos.z)
	clarao(pai, c + Vector3(0, 0.5, 0), raio * 0.32, Color(1.0, 0.85, 0.5, 0.85), 0.16)
	clarao(pai, c + Vector3(0, 0.6, 0), raio * 0.3, Color(1.0, 0.45, 0.08, 0.75), 0.45)
	rajada(pai, c + Vector3(0, 0.4, 0), {"qtd": 34, "vida": 0.8, "vel": Vector2(2.0, 5.5) * raio / 3.0, "dir": Vector3.UP,
		"espalhar": 75.0, "grav": Vector3(0, 2.0, 0), "amortecer": 3.5, "tam": Vector2(0.4, 0.8) * raio / 3.0,
		"raio": 0.4, "cores": FOGO})
	rajada(pai, c + Vector3(0, 0.6, 0), {"qtd": 14, "vida": 2.2, "malha": "fumaca", "mat": "fumaca", "vel": Vector2(0.6, 1.8),
		"espalhar": 60.0, "grav": Vector3(0, 0.9, 0), "amortecer": 0.8, "tam": Vector2(0.8, 1.4) * raio / 3.0,
		"raio": raio * 0.3, "curva": curva([Vector2(0, 0.3), Vector2(0.3, 1.0), Vector2(1, 1.3)]), "cores": FUMACA})
	rajada(pai, c, {"qtd": 18, "vida": 1.1, "malha": "cubo", "mat": "solido", "vel": Vector2(4, 8), "dir": Vector3.UP,
		"espalhar": 55.0, "grav": Vector3(0, -14.0, 0), "tam": Vector2(0.12, 0.26),
		"curva": curva([Vector2(0, 1), Vector2(0.8, 1), Vector2(1, 0)]),
		"cores": [Color("4a3a2a"), Color("3a2e22")]})
	rajada(pai, c, {"qtd": 26, "vida": 0.7, "malha": "faisca", "alinhar": true, "vel": Vector2(7, 13), "espalhar": 85.0,
		"dir": Vector3.UP, "grav": Vector3(0, -12.0, 0), "tam": Vector2(0.35, 0.6), "cores": FAISCAS})
	anel(pai, Vector3(pos.x, 0.12, pos.z), raio * 1.1, Color(1.0, 0.7, 0.35, 0.9), 0.4, 0.08)
	anel(pai, Vector3(pos.x, 0.1, pos.z), raio * 0.8, Color(0.9, 0.85, 0.8, 0.5), 0.7, 0.2)
	marca_chao(pai, pos, raio * 0.32, Color(0.08, 0.05, 0.03, 0.45), 5.0)
	luz(pai, c + Vector3(0, 1.2, 0), Color("ff8a2a"), 7.0, raio * 3.2, 0.6)


## Pavio aceso (preso na dinamite).
static func faiscas_pavio(no: Node3D) -> CPUParticles3D:
	return rajada(no, Vector3(0, 0.25, 0), {"one_shot": false, "qtd": 18, "vida": 0.35, "malha": "faisca", "alinhar": true,
		"vel": Vector2(1.0, 2.8), "grav": Vector3(0, -4.0, 0), "tam": Vector2(0.15, 0.3), "cores": FAISCAS})


## Boca do revólver: clarão em estrela, faíscas para a frente e fumacinha.
static func tiro_boca(pai: Node, pos: Vector3, dir: Vector3, forte := false) -> void:
	var k := 1.6 if forte else 1.0
	clarao(pai, pos, 0.22 * k, Color(1.0, 0.9, 0.55, 1.0), 0.08)
	rajada(pai, pos, {"qtd": int(10 * k), "vida": 0.14, "malha": "faisca", "alinhar": true, "dir": dir, "espalhar": 14.0,
		"vel": Vector2(9, 16), "grav": Vector3.ZERO, "tam": Vector2(0.35, 0.7) * k, "cores": FAISCAS})
	rajada(pai, pos, {"qtd": 5, "vida": 0.8, "malha": "fumaca", "mat": "fumaca", "dir": dir + Vector3.UP * 0.4, "espalhar": 25.0,
		"vel": Vector2(0.6, 1.4), "grav": Vector3(0, 0.6, 0), "amortecer": 2.0, "tam": Vector2(0.15, 0.28) * k,
		"curva": curva([Vector2(0, 0.4), Vector2(1, 1.3)]), "cores": [Color(0.8, 0.78, 0.72, 0.0), Color(0.7, 0.68, 0.64, 0.45), Color(0.6, 0.6, 0.6, 0.0)]})
	luz(pai, pos, Color("ffd27a"), 3.0, 4.5, 0.08)


## Bala acertando: lascas de osso, poeira e faíscas; na cabeça é maior e vermelho-ouro.
static func impacto_bala(pai: Node, pos: Vector3, dir: Vector3, cabeca := false) -> void:
	var k := 1.7 if cabeca else 1.0
	clarao(pai, pos, 0.25 * k, Color(1.0, 0.85, 0.5, 0.9), 0.1)
	rajada(pai, pos, {"qtd": int(8 * k), "vida": 0.6, "malha": "cubo", "mat": "solido", "dir": dir + Vector3.UP * 0.5,
		"espalhar": 40.0, "vel": Vector2(2.5, 5.0), "grav": Vector3(0, -12.0, 0), "tam": Vector2(0.06, 0.13),
		"curva": curva([Vector2(0, 1), Vector2(0.8, 1), Vector2(1, 0)]), "cores": OSSO})
	rajada(pai, pos, {"qtd": int(8 * k), "vida": 0.25, "malha": "faisca", "alinhar": true, "dir": dir, "espalhar": 50.0,
		"vel": Vector2(4, 8), "grav": Vector3.ZERO, "tam": Vector2(0.2, 0.4),
		"cores": [Color(1.0, 0.95, 0.7), Color(1.0, 0.3, 0.1, 0.0)] if cabeca else FAISCAS})
	if cabeca:
		anel(pai, pos, 0.7, Color(1.0, 0.25, 0.15, 0.9), 0.25, 0.15)


## Poeira no chão (esquiva, aterrissagem, esqueleto caindo).
static func poeira(pai: Node, pos: Vector3, qtd := 10, raio := 0.5) -> void:
	rajada(pai, Vector3(pos.x, 0.15, pos.z), {"qtd": qtd, "vida": 0.9, "malha": "fumaca", "mat": "fumaca", "dir": Vector3.UP,
		"espalhar": 80.0, "vel": Vector2(0.8, 2.2), "grav": Vector3(0, 0.3, 0), "amortecer": 3.0, "raio": raio,
		"tam": Vector2(0.25, 0.5), "curva": curva([Vector2(0, 0.5), Vector2(1, 1.2)]),
		"cores": [Color(0.55, 0.5, 0.42, 0.0), Color(0.5, 0.45, 0.38, 0.5), Color(0.45, 0.42, 0.36, 0.0)]})


## Anel de gelo: lascas de cristal saltando em volta, névoa fria e marca de geada.
static func gelo(pai: Node, centro: Vector3, raio: float) -> void:
	var p := rajada(pai, Vector3(centro.x, 0.2, centro.z), {"qtd": 40, "vida": 0.9, "malha": "estilhaco", "mat": "brilho",
		"dir": Vector3.UP, "espalhar": 25.0, "vel": Vector2(3, 6), "grav": Vector3(0, -12.0, 0), "tam": Vector2(0.25, 0.55),
		"curva": curva([Vector2(0, 1), Vector2(0.7, 1), Vector2(1, 0)]), "cores": GELO})
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_RING
	p.emission_ring_axis = Vector3.UP
	p.emission_ring_radius = raio * 0.85
	p.emission_ring_inner_radius = raio * 0.3
	p.emission_ring_height = 0.1
	rajada(pai, Vector3(centro.x, 0.3, centro.z), {"qtd": 14, "vida": 1.4, "malha": "fumaca", "mat": "fumaca",
		"vel": Vector2(1.5, 3.5), "dir": Vector3.UP, "espalhar": 85.0, "grav": Vector3(0, 0.2, 0), "amortecer": 2.5,
		"raio": 0.8, "tam": Vector2(0.6, 1.0), "curva": curva([Vector2(0, 0.4), Vector2(1, 1.3)]),
		"cores": [Color(0.75, 0.92, 1.0, 0.0), Color(0.7, 0.9, 1.0, 0.45), Color(0.6, 0.85, 1.0, 0.0)]})
	anel(pai, Vector3(centro.x, 0.15, centro.z), raio, Color(0.35, 0.75, 1.0, 0.55), 0.4, 0.08)
	marca_chao(pai, centro, raio * 0.9, Color(0.7, 0.9, 1.0, 0.16), 3.5)
	luz(pai, centro + Vector3(0, 1.0, 0), Color("8fe0ff"), 4.0, raio * 2.0, 0.6)


## Coluna de brasas subindo enquanto o mago canaliza a suprema.
static func brasas_coluna(pai: Node, pos: Vector3, dur: float) -> void:
	var p := rajada(pai, Vector3(pos.x, 0.1, pos.z), {"one_shot": false, "qtd": 60, "vida": 1.2, "malha": "cristal",
		"dir": Vector3.UP, "espalhar": 8.0, "vel": Vector2(2, 5), "grav": Vector3(0, 1.5, 0), "raio": 2.2,
		"tam": Vector2(0.08, 0.18), "cores": [Color(1.0, 0.6, 0.3, 0.0), Color(1.0, 0.35, 0.15, 1.0), Color(0.8, 0.1, 0.05, 0.0)]})
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_RING
	p.emission_ring_axis = Vector3.UP
	p.emission_ring_radius = 5.0
	p.emission_ring_inner_radius = 0.8
	p.emission_ring_height = 0.1
	pai.get_tree().create_timer(dur).timeout.connect(func():
		if is_instance_valid(p):
			p.emitting = false
			pai.get_tree().create_timer(1.6).timeout.connect(p.queue_free))


## Esqueleto se desfazendo: ossinhos, poeira e uma fumacinha verde de alma.
static func ossos(pai: Node, pos: Vector3) -> void:
	rajada(pai, pos + Vector3(0, 0.9, 0), {"qtd": 16, "vida": 1.0, "malha": "cubo", "mat": "solido", "dir": Vector3.UP,
		"espalhar": 70.0, "vel": Vector2(2, 4.5), "grav": Vector3(0, -12.0, 0), "raio": 0.3, "tam": Vector2(0.07, 0.16),
		"curva": curva([Vector2(0, 1), Vector2(0.85, 1), Vector2(1, 0)]), "cores": OSSO})
	poeira(pai, pos, 8, 0.4)
	rajada(pai, pos + Vector3(0, 1.0, 0), {"qtd": 10, "vida": 1.4, "malha": "cristal", "dir": Vector3.UP, "espalhar": 20.0,
		"vel": Vector2(0.6, 1.4), "grav": Vector3(0, 0.8, 0), "raio": 0.25, "tam": Vector2(0.1, 0.2),
		"cores": [Color(0.5, 1.0, 0.65, 0.0), Color(0.45, 1.0, 0.6, 0.8), Color(0.3, 0.9, 0.5, 0.0)]})


## Marca do Olho morto acima da cabeça: losango vermelho girando.
static func marca_alvo(alvo: Node3D) -> Node3D:
	var m := MeshInstance3D.new()
	var s := SphereMesh.new()
	s.radius = 0.16
	s.height = 0.4
	s.radial_segments = 4
	s.rings = 2
	m.mesh = s
	m.material_override = _mat_flat(Color(1.0, 0.15, 0.1, 1.0))
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	alvo.add_child(m)
	m.position = Vector3(0, 2.25, 0)
	var tw := m.create_tween().set_loops()
	tw.tween_property(m, "rotation:y", TAU, 0.6).from(0.0)
	m.scale = Vector3.ONE * 2.0
	m.create_tween().tween_property(m, "scale", Vector3.ONE, 0.15).set_trans(Tween.TRANS_BACK)
	return m


## Overlay de cor por cima de todas as malhas de um modelo (piscar de dano, gelo).
static func criar_overlay(modelo: Node) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = Color(1, 1, 1, 0)
	_aplicar_overlay(modelo, mat)
	return mat


static func _aplicar_overlay(n: Node, mat: Material) -> void:
	if n is MeshInstance3D: n.material_overlay = mat
	for c in n.get_children(): _aplicar_overlay(c, mat)
