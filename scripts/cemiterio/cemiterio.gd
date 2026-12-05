extends Node3D
## Cemitério de terror: monta o mapa de data/cemiterio/mapa.json com as peças do kit,
## acende as luzes sugeridas, abre as covas e solta os esqueletos em ondas ("noites").

const KIT_PATH := "res://assets/cemiterio/CemiterioKit.glb"
const MAPA_PATH := "res://data/cemiterio/mapa.json"
const KIT_INFO_PATH := "res://data/cemiterio/CemiterioKit.json"
const Heroi := preload("res://scripts/cemiterio/heroi.gd")
const Esqueleto := preload("res://scripts/cemiterio/esqueleto.gd")
const VFX := preload("res://scripts/cemiterio/vfx.gd")

const CEU := Color("0e121c")
const EMISSIVOS := {"M_FantasmaVerde": 2.2, "M_Chama": 3.0, "M_Lanterna": 2.6, "M_Ritual": 2.4}

var mapa: Dictionary
var kit_info: Dictionary
var kit_root: Node3D
var kit_anim: AnimationPlayer
var pecas := {}                       # nome -> nó modelo do kit
var circulos: Array = []              # [x, z, raio]
var caixas: Array = []                # {x0,x1,z0,z1,cova?}
var limite := Vector2(14.3, 12.3)
var covas: Array = []                 # {id, no, anim, luzes, estado, t, x, z, r}
var luzes_piscando: Array = []        # [OmniLight3D, energia, fase]

var heroi: Node3D
var esqueletos: Array = []
var projeteis: Array = []
var camera: Camera3D
var alvo_cam := Vector3.ZERO
var dist_cam := 13.0
var mira := Vector3.ZERO
var tremor := 0.0
var env: Environment

var noite := 0
var faltam_nascer := 0
var t_nascer := 0.0
var t_proxima_noite := 3.0
var mortos := 0
var acabou := false

# habilidades 3 e 4
var fator_tempo := 1.0              # < 1 durante o Olho morto (só os mortos ficam lentos)
var olho_morto_t := 0.0
var dinamites: Array = []           # {no, de, para, t, voo, pavio, dano, raio}
var meteoros: Array = []            # {no, aviso, alvo, t, queda, dano}
var ceu_t := 0.0                    # tempo restante do céu vermelho
var marcas: Array = []              # marcadores do Olho morto
var filtro_tempo: ColorRect
var flash_dano: TextureRect          # vinheta vermelha quando o herói apanha
var barra_hab: HBoxContainer
var slots_hab: Array = []           # [{painel, nome, tecla, sombra, tempo}]

# HUD
var hud: CanvasLayer
var lbl_nome: Label
var barra_vida: ProgressBar
var lbl_vida: Label
var lbl_extra: Label
var lbl_noite: Label
var lbl_aviso: Label
var painel_fim: PanelContainer
var lbl_fim: Label
var t_aviso := 0.0


func _ready() -> void:
	mapa = _ler_json(MAPA_PATH)
	kit_info = _ler_json(KIT_INFO_PATH)
	var lim: Dictionary = mapa.get("limites", {})
	limite = Vector2(lim.get("x", 14.3), lim.get("z", 12.3))
	_ambiente()
	_carregar_kit()
	_montar_mapa()
	_montar_covas()
	_colisao()
	_criar_heroi(_heroi_inicial())
	_criar_hud()
	_aviso("Noite 1 começa em instantes…  WASD anda · mouse mira · clique/1 · Espaço/2 · Q/3 · F/4 suprema · H troca de herói")


func _ler_json(path: String) -> Dictionary:
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null: return {}
	var d = JSON.parse_string(f.get_as_text())
	return d if d is Dictionary else {}


# ------------------------------------------------------------------ ambiente
func _ambiente() -> void:
	env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = CEU
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("5d6ea2")
	env.ambient_light_energy = 0.18
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_light_color = CEU
	env.fog_depth_begin = 16.0
	env.fog_depth_end = 40.0
	env.glow_enabled = true
	env.glow_intensity = 0.9
	env.glow_bloom = 0.08
	env.glow_hdr_threshold = 0.9
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)

	var lua := DirectionalLight3D.new()
	lua.light_color = Color("9fb4ff")
	lua.light_energy = 0.3
	lua.shadow_enabled = true
	lua.directional_shadow_max_distance = 40.0
	lua.rotation = Vector3(deg_to_rad(-55), deg_to_rad(-130), 0)
	add_child(lua)

	var chao := MeshInstance3D.new()
	var plano := PlaneMesh.new()
	plano.size = Vector2(160, 160)
	chao.mesh = plano
	var mc := StandardMaterial3D.new()
	mc.albedo_color = Color("2b3426")
	chao.material_override = mc
	chao.position.y = -0.03
	add_child(chao)

	camera = Camera3D.new()
	camera.fov = 42
	camera.far = 120
	add_child(camera)


# ------------------------------------------------------------------ kit
func _carregar_kit() -> void:
	kit_root = (load(KIT_PATH) as PackedScene).instantiate()
	for c in kit_root.get_children():
		if c is AnimationPlayer: kit_anim = c
		else: pecas[String(c.name)] = c
	_ajustar_materiais(kit_root)


func _ajustar_materiais(n: Node) -> void:
	if n is MeshInstance3D and n.mesh:
		for i in n.mesh.get_surface_count():
			var m := n.mesh.surface_get_material(i) as BaseMaterial3D
			if m == null: continue
			# paleta 256x256: filtro "ponto" para as cores não vazarem
			m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
			if EMISSIVOS.has(m.resource_name) or m.emission_enabled:
				m.emission_enabled = true
				m.emission_energy_multiplier = EMISSIVOS.get(m.resource_name, 2.0)
	for c in n.get_children(): _ajustar_materiais(c)


func _colocar(nome: String, e: Dictionary, pai: Node3D = self) -> Node3D:
	var modelo: Node3D = pecas.get(nome)
	if modelo == null:
		push_warning("peça ausente: " + nome)
		return null
	var holder := Node3D.new()
	holder.name = nome
	holder.position = Vector3(e.get("x", 0.0), e.get("y", 0.0), e.get("z", 0.0))
	holder.rotation.y = e.get("r", 0.0)
	holder.scale = Vector3.ONE * float(e.get("s", 1.0))
	var copia := modelo.duplicate()
	holder.add_child(copia)
	if not (nome.contains("Ground") or nome.contains("Path")):
		_sombra(copia, true)
	else:
		_sombra(copia, false)
	pai.add_child(holder)
	return holder


func _sombra(n: Node, liga: bool) -> void:
	if n is GeometryInstance3D:
		n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if liga else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for c in n.get_children(): _sombra(c, liga)


func _luzes_da_peca(nome: String, holder: Node3D) -> Array:
	var criadas: Array = []
	var info: Dictionary = kit_info.get("pieces", {}).get(nome, {})
	for L in info.get("lights", []):
		var luz := OmniLight3D.new()
		var p: Array = L["pos"]
		# Blender (x, y, z com z para cima) -> Godot (x, z, -y)
		luz.position = Vector3(p[0], p[2], -p[1])
		luz.light_color = Color(L["color"])
		luz.omni_range = float(L["range"]) * 1.6
		var energia := 1.6
		if L["color"] == "#ffb24a": energia = 1.3
		elif L["color"] == "#ffd27a": energia = 1.8
		luz.light_energy = energia
		luz.omni_attenuation = 1.4
		holder.add_child(luz)
		if L["color"] != "#7dffa8":
			luzes_piscando.append([luz, energia, randf() * 9.0])
		criadas.append([luz, energia, float(L.get("from_s", -1.0))])
	return criadas


func _montar_mapa() -> void:
	var raiz := Node3D.new()
	raiz.name = "Mapa"
	add_child(raiz)
	for t in mapa.get("tiles", []):
		if String(t["p"]).contains("Rise"): continue
		var h := _colocar(t["p"], t, raiz)
		if h: _luzes_da_peca(t["p"], h)
	for it in mapa.get("itens", []):
		var h := _colocar(it["p"], it, raiz)
		if h: _luzes_da_peca(it["p"], h)


func _montar_covas() -> void:
	for c in mapa.get("covas", []):
		var h := _colocar(c["p"], c)
		if h == null: continue
		var ap := AnimationPlayer.new()
		var lib := AnimationLibrary.new()
		var nome_clip := String(c["p"]) + "_Open"
		var clip: Animation = kit_anim.get_animation(nome_clip)
		clip.loop_mode = Animation.LOOP_NONE
		lib.add_animation("Open", clip)
		ap.add_animation_library("", lib)
		h.add_child(ap)
		ap.root_node = ap.get_path_to(h)
		ap.play("Open")
		ap.seek(0.0, true)
		ap.pause()
		var luzes := _luzes_da_peca(c["p"], h)
		for l in luzes: l[0].visible = false
		covas.append({"id": int(c["id"]), "no": h, "anim": ap, "luzes": luzes, "estado": "fechada", "t": 0.0,
			"x": float(c["x"]), "z": float(c["z"]), "r": float(c.get("r", 0.0))})


func _colisao() -> void:
	var col: Dictionary = mapa.get("colisao", {})
	circulos = col.get("circulos", [])
	caixas = col.get("caixas", [])


## Empurra um ponto (x, z) para fora dos obstáculos do mapa e o mantém dentro dos muros.
func resolver(p: Vector3, raio: float) -> Vector3:
	for c in circulos:
		var d := Vector2(p.x - c[0], p.z - c[1])
		var minimo: float = c[2] + raio
		if d.length_squared() < minimo * minimo:
			if d.length_squared() < 0.0001: d = Vector2(1, 0)
			var n := d.normalized() * minimo
			p.x = c[0] + n.x
			p.z = c[1] + n.y
	for b in caixas:
		var x0: float = b["x0"] - raio
		var x1: float = b["x1"] + raio
		var z0: float = b["z0"] - raio
		var z1: float = b["z1"] + raio
		if p.x > x0 and p.x < x1 and p.z > z0 and p.z < z1:
			var opcoes := [[p.x - x0, Vector3(x0, p.y, p.z)], [x1 - p.x, Vector3(x1, p.y, p.z)],
				[p.z - z0, Vector3(p.x, p.y, z0)], [z1 - p.z, Vector3(p.x, p.y, z1)]]
			opcoes.sort_custom(func(a, b2): return a[0] < b2[0])
			p = opcoes[0][1]
	p.x = clampf(p.x, -limite.x + raio, limite.x - raio)
	p.z = clampf(p.z, -limite.y + raio, limite.y - raio)
	return p


# ------------------------------------------------------------------ heróis
func _heroi_inicial() -> String:
	var hero = Roster.load_character(GameState.selected_slot)
	if hero != null:
		var cls := String(hero.cls).to_lower()
		for k in ["arque", "balest", "cacador", "pistol", "escopet", "ladino"]:
			if cls.contains(k): return "Cowboy"
	return "Mago"


func _criar_heroi(tipo: String, pos := Vector3(0, 0, 9.0), vida := -1.0) -> void:
	if heroi:
		pos = heroi.position
		vida = heroi.vida
		heroi.queue_free()
	heroi = Heroi.new()
	heroi.tipo = tipo
	heroi.mundo = self
	heroi.position = pos
	add_child(heroi)
	if vida > 0: heroi.vida = vida
	alvo_cam = pos
	if lbl_nome: _atualizar_nome()


# ------------------------------------------------------------------ noites e esqueletos
func _process(delta: float) -> void:
	_camera(delta)
	_piscar(delta)
	_projeteis(delta)
	_dinamites(delta)
	_meteoros(delta)
	_tempo_e_ceu(delta)
	_covas(delta)
	if not acabou: _ondas(delta)
	_hud(delta)


func _ondas(delta: float) -> void:
	var vivos := esqueletos.filter(func(e): return is_instance_valid(e) and not e.morto).size()
	if faltam_nascer <= 0 and vivos == 0:
		t_proxima_noite -= delta
		if t_proxima_noite <= 0.0:
			noite += 1
			faltam_nascer = 2 + noite * 2
			t_nascer = 0.5
			t_proxima_noite = 4.0
			_aviso("Noite %d — os mortos sobem das covas" % noite)
		return
	if faltam_nascer > 0:
		t_nascer -= delta
		if t_nascer <= 0.0 and vivos < 4 + noite:
			if _erguer():
				faltam_nascer -= 1
				t_nascer = maxf(0.6, 2.2 - noite * 0.2)
			else:
				t_nascer = 0.4


## Abre uma cova fechada e faz um esqueleto subir dela. Também usado pelo teste.
func _erguer(id := -1) -> bool:
	var livres := covas.filter(func(c): return c["estado"] == "fechada" and (id >= 0 or Vector2(c["x"] - heroi.position.x, c["z"] - heroi.position.z).length() > 3.0))
	if id >= 0: livres = livres.filter(func(c): return c["id"] == id)
	if livres.is_empty(): return false
	var cova: Dictionary = livres.pick_random()
	cova["estado"] = "abrindo"
	cova["t"] = 0.0
	cova["anim"].play("Open")
	var e := Esqueleto.new()
	e.mundo = self
	e.position = Vector3(cova["x"], 0, cova["z"])
	e.rotation.y = cova["r"]
	e.vida_max = 50.0 + noite * 8.0
	e.cova = cova
	add_child(e)
	esqueletos.append(e)
	tremor = 0.25
	return true


func _covas(delta: float) -> void:
	for c in covas:
		if c["estado"] == "fechada": continue
		c["t"] += delta
		for l in c["luzes"]:
			if c["t"] >= l[2] and not l[0].visible:
				l[0].visible = true
		if c["estado"] == "abrindo" and c["t"] > 3.5:
			c["estado"] = "aberta"
		# fecha de novo quando o herói está longe e já passou um tempo
		if c["estado"] == "aberta" and c["t"] > 14.0 and Vector2(c["x"] - heroi.position.x, c["z"] - heroi.position.z).length() > 9.0:
			c["estado"] = "fechada"
			c["anim"].play("Open")
			c["anim"].seek(0.0, true)
			c["anim"].pause()
			for l in c["luzes"]: l[0].visible = false


func esqueleto_morreu(_e) -> void:
	mortos += 1


func esqueletos_vivos() -> Array:
	return esqueletos.filter(func(e): return is_instance_valid(e) and not e.morto and e.ativo)


func heroi_caiu() -> void:
	acabou = true
	lbl_fim.text = "Você caiu na Noite %d\n%d mortos devolvidos à terra" % [max(noite, 1), mortos]
	painel_fim.visible = true


func _recomecar() -> void:
	get_tree().reload_current_scene()


func _voltar() -> void:
	if Roster.load_character(GameState.selected_slot) != null:
		GameState.open_tab("mundo")
	else:
		GameState.open_titulo()


# ------------------------------------------------------------------ projéteis e golpes
func bola_de_fogo(origem: Vector3, dir: Vector3, dano: float) -> void:
	var no := Node3D.new()
	# núcleo facetado amarelo + casca laranja aditiva, girando
	var nucleo := MeshInstance3D.new()
	nucleo.mesh = VFX.malha("cristal")
	nucleo.scale = Vector3.ONE * 0.3
	nucleo.material_override = _mat_brilho(Color("fff0a0"), Color("ffb347"), 4.0)
	no.add_child(nucleo)
	var casca := MeshInstance3D.new()
	casca.mesh = VFX.malha("cristal")
	casca.scale = Vector3.ONE * 0.52
	casca.material_override = VFX._mat_flat(Color(1.0, 0.45, 0.1, 0.55))
	no.add_child(casca)
	var gira := no.create_tween().set_loops()
	gira.tween_property(casca, "rotation", Vector3(TAU, TAU, 0), 0.5).from(Vector3.ZERO)
	var luz := OmniLight3D.new()
	luz.light_color = Color("ff7a1a")
	luz.light_energy = 2.0
	luz.omni_range = 4.5
	no.add_child(luz)
	add_child(no)
	no.position = origem
	var rastro := VFX.rastro_fogo(no)
	VFX.clarao(self, origem, 0.35, Color(1.0, 0.7, 0.3, 0.9), 0.12)
	projeteis.append({"no": no, "dir": dir.normalized(), "dano": dano, "vida": 1.6, "rastro": rastro})


func _projeteis(delta: float) -> void:
	for p in projeteis.duplicate():
		var no: Node3D = p["no"]
		no.position += p["dir"] * 15.0 * delta
		p["vida"] -= delta
		var acertou := false
		for e in esqueletos_vivos():
			var d := Vector2(e.position.x - no.position.x, e.position.z - no.position.z)
			if d.length() < 0.7:
				e.levar_dano(p["dano"], p["dir"])
				acertou = true
				break
		if acertou or p["vida"] <= 0.0:
			VFX.soltar(p["rastro"], self)
			VFX.impacto_fogo(self, no.position, 1.4 if p["dano"] > 40.0 else 1.0)
			no.queue_free()
			projeteis.erase(p)


## Primeiro esqueleto na linha do tiro (até 18 m, 0,6 m de folga lateral).
func alvo_na_linha(origem: Vector3, dir: Vector3) -> Node3D:
	var melhor: Node3D = null
	var melhor_t := 18.0
	var d2 := Vector2(dir.x, dir.z).normalized()
	for e in esqueletos_vivos():
		var v := Vector2(e.position.x - origem.x, e.position.z - origem.z)
		var t := v.dot(d2)
		if t < 0.0 or t > melhor_t: continue
		if (v - d2 * t).length() < 0.6:
			melhor = e
			melhor_t = t
	return melhor


func anel_de_gelo(centro: Vector3, raio: float, dano: float) -> void:
	for e in esqueletos_vivos():
		var d := Vector2(e.position.x - centro.x, e.position.z - centro.z)
		if d.length() < raio:
			e.levar_dano(dano, Vector3(d.x, 0, d.y).normalized())
			e.lento = 4.0
	var anel := MeshInstance3D.new()
	var t := TorusMesh.new()
	t.inner_radius = 0.2
	t.outer_radius = 0.45
	anel.mesh = t
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = Color(0.6, 0.9, 1.0, 0.85)
	mat.emission_enabled = true
	mat.emission = Color("8fe0ff")
	mat.emission_energy_multiplier = 3.0
	anel.material_override = mat
	anel.position = centro + Vector3(0, 0.15, 0)
	add_child(anel)
	var tw := create_tween().set_parallel()
	tw.tween_property(anel, "scale", Vector3(raio, 1, raio) / 0.45, 0.45)
	tw.tween_property(mat, "albedo_color:a", 0.0, 0.6)
	tw.chain().tween_callback(anel.queue_free)
	VFX.gelo(self, centro, raio)
	tremor = 0.2


func _mat_brilho(cor: Color, emissao: Color, energia: float, alfa := false) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if alfa: mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = cor
	mat.emission_enabled = true
	mat.emission = emissao
	mat.emission_energy_multiplier = energia
	return mat


## Bola que cresce e some: usada nas explosões e impactos.
func _explosao(pos: Vector3, raio: float, cor: Color) -> void:
	var m := MeshInstance3D.new()
	var s := SphereMesh.new()
	s.radius = 0.5
	s.height = 1.0
	m.mesh = s
	var mat := _mat_brilho(Color(cor, 0.9), cor, 4.0, true)
	m.material_override = mat
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m.position = pos
	m.scale = Vector3.ONE * 0.3
	add_child(m)
	var tw := create_tween().set_parallel()
	tw.tween_property(m, "scale", Vector3(raio * 2.0, raio * 1.2, raio * 2.0), 0.35).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	tw.tween_property(mat, "albedo_color:a", 0.0, 0.45)
	tw.chain().tween_callback(m.queue_free)
	var luz := OmniLight3D.new()
	luz.light_color = cor
	luz.light_energy = 6.0
	luz.omni_range = raio * 3.0
	luz.position = pos + Vector3(0, 1.0, 0)
	add_child(luz)
	var tl := create_tween()
	tl.tween_property(luz, "light_energy", 0.0, 0.5)
	tl.tween_callback(luz.queue_free)


func _dano_em_area(centro: Vector3, raio: float, dano: float, decai := false) -> int:
	var n := 0
	for e in esqueletos_vivos():
		var d := Vector2(e.position.x - centro.x, e.position.z - centro.z)
		if d.length() < raio:
			var k := 1.0 - (d.length() / raio) * 0.6 if decai else 1.0
			e.levar_dano(dano * k, Vector3(d.x, 0, d.y).normalized())
			n += 1
	return n


# --- Mago 4: Chuva de meteoros
func canalizar_suprema(centro: Vector3, dur: float) -> void:
	ceu_t = maxf(ceu_t, dur + 3.5)
	# runas acendem no chão em volta do mago
	var runas := Node3D.new()
	runas.position = Vector3(centro.x, 0.06, centro.z)
	add_child(runas)
	var mat := _mat_brilho(Color(1.0, 0.25, 0.15, 0.0), Color("ff3a1a"), 3.5, true)
	for r in [1.4, 3.2, 5.0]:
		var anel := MeshInstance3D.new()
		var t := TorusMesh.new()
		t.inner_radius = r - 0.06
		t.outer_radius = r + 0.06
		t.rings = 48
		anel.mesh = t
		anel.scale.y = 0.15
		anel.material_override = mat
		runas.add_child(anel)
	for i in 8:
		var marca := MeshInstance3D.new()
		var b := BoxMesh.new()
		b.size = Vector3(0.35, 0.02, 0.7)
		marca.mesh = b
		marca.material_override = mat
		var a := i * TAU / 8.0
		marca.position = Vector3(cos(a) * 4.1, 0, sin(a) * 4.1)
		marca.rotation.y = -a
		runas.add_child(marca)
	var tw := create_tween()
	tw.tween_property(mat, "albedo_color:a", 0.9, 0.3)
	tw.parallel().tween_property(runas, "rotation:y", 1.2, dur + 1.6)
	tw.tween_property(mat, "albedo_color:a", 0.0, 1.3)
	tw.tween_callback(runas.queue_free)
	_clarao(centro + Vector3(0, 1.0, 0), Color("ff3a1a"), 8.0)
	VFX.brasas_coluna(self, centro, dur + 0.6)
	VFX.anel(self, Vector3(centro.x, 0.15, centro.z), 5.0, Color(1.0, 0.25, 0.1, 0.9), 0.6, 0.06)


func chuva_de_meteoros(centro: Vector3, raio: float, qtd: int, dano: float) -> void:
	tremor = 0.4
	for i in qtd:
		var ang := randf() * TAU
		var dist := sqrt(randf()) * raio
		var alvo := Vector3(centro.x + cos(ang) * dist, 0, centro.z + sin(ang) * dist)
		alvo = resolver(alvo, 0.0)
		# círculo de aviso no chão
		var aviso := MeshInstance3D.new()
		var cil := CylinderMesh.new()
		cil.top_radius = 1.3
		cil.bottom_radius = 1.3
		cil.height = 0.02
		aviso.mesh = cil
		aviso.material_override = _mat_brilho(Color(1, 0.3, 0.1, 0.35), Color("ff4a1a"), 1.5, true)
		aviso.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		aviso.position = alvo + Vector3(0, 0.05, 0)
		aviso.scale = Vector3(0.2, 1, 0.2)
		add_child(aviso)
		var no := Node3D.new()
		var m := MeshInstance3D.new()
		var s := SphereMesh.new()
		s.radius = 0.35
		s.height = 0.7
		m.mesh = s
		m.material_override = _mat_brilho(Color("ffb347"), Color("ff5a1a"), 5.0)
		no.add_child(m)
		var luz := OmniLight3D.new()
		luz.light_color = Color("ff6a1a")
		luz.light_energy = 2.5
		luz.omni_range = 5.0
		no.add_child(luz)
		no.visible = false
		add_child(no)
		m.mesh = VFX.malha("cristal")
		m.scale = Vector3.ONE * 0.75
		meteoros.append({"no": no, "aviso": aviso, "alvo": alvo, "t": -i * 0.13 - randf() * 0.1, "queda": 0.55, "dano": dano, "rastro": null})


func _meteoros(delta: float) -> void:
	for mt in meteoros.duplicate():
		mt["t"] += delta
		var t: float = mt["t"]
		var aviso: MeshInstance3D = mt["aviso"]
		var alvo: Vector3 = mt["alvo"]
		# o aviso cresce até o tamanho do impacto
		var k := clampf((t + 0.9) / 1.4, 0.2, 1.0)
		aviso.scale = Vector3(k, 1, k)
		if t < 0.0: continue
		var no: Node3D = mt["no"]
		var q := clampf(t / mt["queda"], 0.0, 1.0)
		no.position = alvo + Vector3(-3.0, 14.0, 2.0) * (1.0 - q)
		if not no.visible:
			no.visible = true
			mt["rastro"] = VFX.rastro_fogo(no, 1.8)
		no.rotation += Vector3(7.0, 5.0, 0) * delta
		if q >= 1.0:
			VFX.soltar(mt["rastro"], self)
			VFX.explosao(self, alvo, 1.9)
			_dano_em_area(alvo, 1.6, mt["dano"])
			tremor = maxf(tremor, 0.25)
			no.queue_free()
			aviso.queue_free()
			meteoros.erase(mt)


# --- Cowboy 3: Dinamite
func dinamite(de: Vector3, para: Vector3, pavio: float, dano: float, raio: float) -> void:
	var no := Node3D.new()
	var modelo: Node3D = pecas.get("SM_Prop_Dynamite_01")
	if modelo:
		var c := modelo.duplicate()
		c.position = Vector3.ZERO
		c.scale = Vector3.ONE * 1.6
		no.add_child(c)
	else:
		var m := MeshInstance3D.new()
		var b := CylinderMesh.new()
		b.top_radius = 0.06; b.bottom_radius = 0.06; b.height = 0.3
		m.mesh = b
		m.material_override = _mat_brilho(Color("b02a1a"), Color("400000"), 0.5)
		no.add_child(m)
	var faisca := OmniLight3D.new()
	faisca.light_color = Color("ffcf6a")
	faisca.light_energy = 1.5
	faisca.omni_range = 2.5
	faisca.position.y = 0.3
	no.add_child(faisca)
	add_child(no)
	no.position = de
	VFX.faiscas_pavio(no)
	var voo := clampf(de.distance_to(para) / 12.0, 0.35, 0.75)
	dinamites.append({"no": no, "faisca": faisca, "de": de, "para": para + Vector3(0, 0.1, 0), "t": 0.0, "voo": voo,
		"pavio": pavio, "dano": dano, "raio": raio, "pousou": false})


func _dinamites(delta: float) -> void:
	for dm in dinamites.duplicate():
		dm["t"] += delta
		var no: Node3D = dm["no"]
		var t: float = dm["t"]
		if t < dm["voo"]:
			var k: float = t / dm["voo"]
			no.position = dm["de"].lerp(dm["para"], k) + Vector3(0, 4.0 * 1.6 * k * (1.0 - k), 0)
			no.rotation.x += delta * 14.0
		else:
			no.position = dm["para"]
			no.rotation.x = PI / 2.0
			if not dm["pousou"]:
				dm["pousou"] = true
				VFX.poeira(self, dm["para"], 4, 0.2)
		dm["faisca"].light_energy = 1.0 + randf() * 1.5
		if t >= dm["pavio"]:
			var c: Vector3 = dm["para"]
			VFX.explosao(self, c, dm["raio"])
			_dano_em_area(c, dm["raio"], dm["dano"], true)
			tremor = 0.55
			no.queue_free()
			dinamites.erase(dm)


# --- Cowboy 4: Olho morto
func olho_morto(dur: float, alvos: Array) -> void:
	fator_tempo = 0.08
	olho_morto_t = dur
	if filtro_tempo:
		filtro_tempo.visible = true
		filtro_tempo.modulate.a = 1.0
	for m in marcas:
		if is_instance_valid(m): m.queue_free()
	marcas.clear()
	for e in alvos:
		marcas.append(VFX.marca_alvo(e))
	if heroi:
		VFX.anel(self, Vector3(heroi.position.x, 0.15, heroi.position.z), 9.0, Color(1.0, 0.75, 0.35, 0.7), 0.5, 0.04)


## Tela pisca vermelha quando o herói apanha.
func dano_tela(forca := 1.0) -> void:
	if flash_dano == null: return
	flash_dano.modulate.a = clampf(0.6 * forca, 0.2, 0.8)
	var tw := create_tween()
	tw.tween_property(flash_dano, "modulate:a", 0.0, 0.45)


func rastro_bala(de: Vector3, para: Vector3) -> void:
	var m := MeshInstance3D.new()
	var b := BoxMesh.new()
	var comp := de.distance_to(para)
	b.size = Vector3(0.04, 0.04, comp)
	m.mesh = b
	var mat := _mat_brilho(Color(1, 0.85, 0.5, 0.9), Color("ffd27a"), 4.0, true)
	m.material_override = mat
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(m)
	m.global_position = (de + para) / 2.0
	m.look_at(para, Vector3.UP)
	var tw := create_tween()
	tw.tween_property(mat, "albedo_color:a", 0.0, 0.25)
	tw.tween_callback(m.queue_free)


func _tempo_e_ceu(delta: float) -> void:
	if olho_morto_t > 0.0:
		olho_morto_t -= delta
		if olho_morto_t <= 0.0:
			fator_tempo = 1.0
			for m in marcas:
				if is_instance_valid(m): m.queue_free()
			marcas.clear()
			if filtro_tempo:
				var tw := create_tween()
				tw.tween_property(filtro_tempo, "modulate:a", 0.0, 0.3)
				tw.tween_callback(func(): filtro_tempo.visible = false)
	# céu vermelho durante a chuva de meteoros
	ceu_t = maxf(0.0, ceu_t - delta)
	var alvo_ceu := 1.0 if ceu_t > 0.0 else 0.0
	var k := 1.0 - exp(-3.0 * delta)
	var atual: float = env.get_meta("vermelho", 0.0)
	atual = lerpf(atual, alvo_ceu, k)
	env.set_meta("vermelho", atual)
	var vermelho := Color("4a0c08")
	env.background_color = CEU.lerp(vermelho, atual)
	env.fog_light_color = CEU.lerp(vermelho, atual)
	env.ambient_light_color = Color("5d6ea2").lerp(Color("ff4a2a"), atual)
	env.ambient_light_energy = 0.18 + atual * 0.25


func _clarao(pos: Vector3, cor: Color, alcance: float) -> void:
	var luz := OmniLight3D.new()
	luz.light_color = cor
	luz.light_energy = 3.0
	luz.omni_range = alcance
	luz.position = pos
	add_child(luz)
	var tw := create_tween()
	tw.tween_property(luz, "light_energy", 0.0, 0.25)
	tw.tween_callback(luz.queue_free)


# ------------------------------------------------------------------ câmera e entrada
func _camera(delta: float) -> void:
	if heroi:
		alvo_cam = alvo_cam.lerp(heroi.position, 1.0 - exp(-6.0 * delta))
	alvo_cam.x = clampf(alvo_cam.x, -11.0, 11.0)
	alvo_cam.z = clampf(alvo_cam.z, -11.5, 11.0)
	var s := Vector3.ZERO
	if tremor > 0.0:
		tremor = maxf(0.0, tremor - delta)
		s = Vector3(randf() - 0.5, 0, randf() - 0.5) * tremor * 0.5
	camera.position = alvo_cam + s + Vector3(0, dist_cam * 0.8, dist_cam * 0.6)
	camera.look_at(alvo_cam + s + Vector3(0, 0.8, 0))
	env.fog_depth_begin = dist_cam + 5.0
	env.fog_depth_end = dist_cam + 26.0
	# ponto do mouse no chão
	var mp := get_viewport().get_mouse_position()
	var o := camera.project_ray_origin(mp)
	var d := camera.project_ray_normal(mp)
	if absf(d.y) > 0.001:
		var t := -o.y / d.y
		if t > 0.0: mira = o + d * t


func _unhandled_input(ev: InputEvent) -> void:
	if ev is InputEventMouseButton and ev.pressed:
		if ev.button_index == MOUSE_BUTTON_WHEEL_UP: dist_cam = maxf(8.0, dist_cam - 0.8)
		elif ev.button_index == MOUSE_BUTTON_WHEEL_DOWN: dist_cam = minf(22.0, dist_cam + 0.8)
		elif not acabou and ev.button_index == MOUSE_BUTTON_LEFT: heroi.habilidade(1)
		elif not acabou and ev.button_index == MOUSE_BUTTON_RIGHT: heroi.habilidade(2)
	elif ev is InputEventKey and ev.pressed and not ev.echo and not acabou:
		match ev.physical_keycode:
			KEY_1: heroi.habilidade(1)
			KEY_2, KEY_SPACE: heroi.habilidade(2)
			KEY_3, KEY_Q: heroi.habilidade(3)
			KEY_4, KEY_F: heroi.habilidade(4)
			KEY_R: heroi.recarregar()
			KEY_H: _criar_heroi("Cowboy" if heroi.tipo == "Mago" else "Mago")
			KEY_ESCAPE: _voltar()


func _piscar(delta: float) -> void:
	var t := Time.get_ticks_msec() / 1000.0
	for l in luzes_piscando:
		var luz: OmniLight3D = l[0]
		luz.light_energy = l[1] * (0.85 + 0.15 * sin(t * 7.0 + l[2]) * sin(t * 3.1 + l[2] * 2.0))


# ------------------------------------------------------------------ HUD (estilo Rupterya)
func _criar_hud() -> void:
	hud = CanvasLayer.new()
	add_child(hud)
	var raiz := Control.new()
	raiz.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(raiz)

	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UIFactory.card_style(Color("0b1015e6"), Color("57452e")))
	card.position = Vector2(22, 22)
	card.custom_minimum_size = Vector2(380, 0)
	raiz.add_child(card)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 6)
	card.add_child(col)
	lbl_nome = Label.new()
	lbl_nome.add_theme_font_size_override("font_size", 26)
	lbl_nome.add_theme_color_override("font_color", Color("f0cc76"))
	col.add_child(lbl_nome)
	barra_vida = ProgressBar.new()
	barra_vida.show_percentage = false
	barra_vida.custom_minimum_size.y = 12
	var fundo := StyleBoxFlat.new(); fundo.bg_color = Color("1b2024"); fundo.set_corner_radius_all(5)
	var cheio := StyleBoxFlat.new(); cheio.bg_color = Color("a43d43"); cheio.set_corner_radius_all(5)
	barra_vida.add_theme_stylebox_override("background", fundo)
	barra_vida.add_theme_stylebox_override("fill", cheio)
	col.add_child(barra_vida)
	var linha := HBoxContainer.new()
	col.add_child(linha)
	lbl_vida = Label.new(); lbl_vida.add_theme_font_size_override("font_size", 16); lbl_vida.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	linha.add_child(lbl_vida)
	lbl_extra = Label.new(); lbl_extra.add_theme_font_size_override("font_size", 16); lbl_extra.add_theme_color_override("font_color", Color("e9c46a"))
	linha.add_child(lbl_extra)
	var botoes := HBoxContainer.new()
	botoes.add_theme_constant_override("separation", 6)
	col.add_child(botoes)
	for par in [["Mago", "Mago"], ["Cowboy", "Cowboy"]]:
		var b := Button.new()
		b.text = par[0]
		b.focus_mode = Control.FOCUS_NONE
		b.add_theme_font_size_override("font_size", 16)
		b.pressed.connect(func(): if not acabou and heroi.tipo != par[1]: _criar_heroi(par[1]))
		botoes.add_child(b)
	var voltar := Button.new()
	voltar.text = "Voltar"
	voltar.focus_mode = Control.FOCUS_NONE
	voltar.add_theme_font_size_override("font_size", 16)
	voltar.pressed.connect(_voltar)
	botoes.add_child(voltar)

	var card_noite := PanelContainer.new()
	card_noite.add_theme_stylebox_override("panel", UIFactory.card_style(Color("0b1015e6"), Color("57452e")))
	card_noite.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	card_noite.position = Vector2(-262, 22)
	card_noite.custom_minimum_size = Vector2(240, 0)
	card_noite.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	raiz.add_child(card_noite)
	lbl_noite = Label.new()
	lbl_noite.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_noite.add_theme_color_override("font_color", Color("9dffbf"))
	card_noite.add_child(lbl_noite)

	lbl_aviso = Label.new()
	lbl_aviso.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	lbl_aviso.position.y -= 150
	lbl_aviso.grow_horizontal = Control.GROW_DIRECTION_BOTH
	lbl_aviso.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_aviso.add_theme_font_size_override("font_size", 22)
	lbl_aviso.add_theme_color_override("font_color", Color("d8e6e0"))
	lbl_aviso.add_theme_color_override("font_outline_color", Color.BLACK)
	lbl_aviso.add_theme_constant_override("outline_size", 6)
	raiz.add_child(lbl_aviso)

	# filtro sépia do Olho morto (fica atrás do resto do HUD)
	filtro_tempo = ColorRect.new()
	filtro_tempo.color = Color(0.55, 0.32, 0.12, 0.28)
	filtro_tempo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	filtro_tempo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	filtro_tempo.visible = false
	raiz.add_child(filtro_tempo)
	raiz.move_child(filtro_tempo, 0)

	# vinheta vermelha de dano: centro limpo, bordas vermelhas
	var g := Gradient.new()
	g.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	g.colors = PackedColorArray([Color(0.7, 0, 0, 0), Color(0.7, 0.02, 0.02, 0.15), Color(0.75, 0.02, 0.02, 0.85)])
	var tex := GradientTexture2D.new()
	tex.gradient = g
	tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5)
	tex.fill_to = Vector2(1.05, 0.5)
	tex.width = 256
	tex.height = 256
	flash_dano = TextureRect.new()
	flash_dano.texture = tex
	flash_dano.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	flash_dano.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	flash_dano.stretch_mode = TextureRect.STRETCH_SCALE
	flash_dano.mouse_filter = Control.MOUSE_FILTER_IGNORE
	flash_dano.modulate.a = 0.0
	raiz.add_child(flash_dano)
	raiz.move_child(flash_dano, 1)

	# barra das 4 habilidades
	barra_hab = HBoxContainer.new()
	barra_hab.add_theme_constant_override("separation", 10)
	barra_hab.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	barra_hab.grow_horizontal = Control.GROW_DIRECTION_BOTH
	barra_hab.grow_vertical = Control.GROW_DIRECTION_BEGIN
	barra_hab.position.y -= 18
	barra_hab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	raiz.add_child(barra_hab)
	for i in 4:
		var slot := Control.new()
		slot.custom_minimum_size = Vector2(170, 86)
		slot.mouse_filter = Control.MOUSE_FILTER_IGNORE
		barra_hab.add_child(slot)
		var painel := PanelContainer.new()
		painel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		painel.add_theme_stylebox_override("panel", UIFactory.card_style(Color("0b1015e6"), Color("f0cc76") if i == 3 else Color("57452e")))
		painel.mouse_filter = Control.MOUSE_FILTER_IGNORE
		slot.add_child(painel)
		var caixa := VBoxContainer.new()
		caixa.add_theme_constant_override("separation", 2)
		painel.add_child(caixa)
		var tecla := Label.new()
		tecla.add_theme_font_size_override("font_size", 14)
		tecla.add_theme_color_override("font_color", Color("e9c46a"))
		caixa.add_child(tecla)
		var nome := Label.new()
		nome.add_theme_font_size_override("font_size", 16)
		caixa.add_child(nome)
		var tempo := Label.new()
		tempo.add_theme_font_size_override("font_size", 15)
		tempo.add_theme_color_override("font_color", Color("9dffbf"))
		caixa.add_child(tempo)
		var sombra := ColorRect.new()
		sombra.color = Color(0, 0, 0, 0.55)
		sombra.mouse_filter = Control.MOUSE_FILTER_IGNORE
		slot.add_child(sombra)
		slots_hab.append({"painel": slot, "nome": nome, "tecla": tecla, "tempo": tempo, "sombra": sombra})

	painel_fim = PanelContainer.new()
	painel_fim.add_theme_stylebox_override("panel", UIFactory.card_style(Color("140c0ef2"), Color("a43d43")))
	painel_fim.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	painel_fim.grow_horizontal = Control.GROW_DIRECTION_BOTH
	painel_fim.grow_vertical = Control.GROW_DIRECTION_BOTH
	painel_fim.custom_minimum_size = Vector2(460, 0)
	painel_fim.visible = false
	raiz.add_child(painel_fim)
	var fim_col := VBoxContainer.new()
	fim_col.add_theme_constant_override("separation", 14)
	painel_fim.add_child(fim_col)
	lbl_fim = Label.new()
	lbl_fim.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_fim.add_theme_font_size_override("font_size", 26)
	fim_col.add_child(lbl_fim)
	var b1 := UIFactory.button("Recomeçar")
	b1.pressed.connect(_recomecar)
	fim_col.add_child(b1)
	var b2 := UIFactory.button("Voltar à ficha")
	b2.pressed.connect(_voltar)
	fim_col.add_child(b2)
	_atualizar_nome()


func _atualizar_nome() -> void:
	var nome: String = heroi.tipo
	var hero = Roster.load_character(GameState.selected_slot)
	if hero != null: nome = "%s  •  %s" % [hero.name, heroi.tipo]
	lbl_nome.text = nome


func _aviso(texto: String) -> void:
	if lbl_aviso == null: return
	lbl_aviso.text = texto
	lbl_aviso.modulate.a = 1.0
	t_aviso = 4.5


func _hud(delta: float) -> void:
	if heroi == null: return
	barra_vida.max_value = heroi.vida_max
	barra_vida.value = heroi.vida
	lbl_vida.text = "Vida %d" % ceil(heroi.vida)
	lbl_extra.text = heroi.texto_extra()
	var habs: Array = heroi.habilidades_info()
	for i in mini(habs.size(), slots_hab.size()):
		var h: Dictionary = habs[i]
		var s: Dictionary = slots_hab[i]
		s["tecla"].text = ("[%s]  SUPREMA" % h["tecla"]) if i == 3 else "[%s]" % h["tecla"]
		s["nome"].text = h["nome"]
		var resta: float = h["resta"]
		if h["ativo"]: s["tempo"].text = "ativo"
		elif resta > 0.0: s["tempo"].text = "%.1f s" % resta
		else: s["tempo"].text = "pronta"
		s["tempo"].add_theme_color_override("font_color", Color("9dffbf") if resta <= 0.0 else Color("c9a0a0"))
		# a sombra desce conforme a recarga termina
		var frac := clampf(resta / maxf(h["total"], 0.01), 0.0, 1.0) if h["total"] > 1.0 else 0.0
		var painel: Control = s["painel"]
		var sombra: ColorRect = s["sombra"]
		sombra.size = Vector2(painel.size.x, painel.size.y * frac)
		sombra.position = Vector2(0, painel.size.y * (1.0 - frac))
	var vivos := esqueletos_vivos().size() + faltam_nascer
	lbl_noite.text = ("Noite %d\n%d mortos de pé · %d abatidos" % [maxi(noite, 1), vivos, mortos]) if (noite > 0 or vivos > 0) else "O cemitério está quieto…"
	if t_aviso > 0.0:
		t_aviso -= delta
		lbl_aviso.modulate.a = clampf(t_aviso, 0.0, 1.0)
